/**
 * SitFit server — small Node.js (no dependencies) backend.
 *
 * - Serves the static frontend from ./public
 * - POST /api/tryon : proxy to the Clothsy API (server-side only).
 *   The API key is read from env CLOTHSY_API_KEY and NEVER leaves the server.
 * - GET  /api/status : { mode: "live" | "mock" } — no secrets exposed.
 * - GET  /api/catalog : the 12 adaptive garments.
 *
 * Mock mode: when no key is configured, /api/tryon returns a mock success
 * after a short delay so the full UI flow can be tested end-to-end.
 * Mock results are ALWAYS labelled "DEMO — mock result" in the UI and are
 * never presented as real Clothsy output.
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const CLOTHSY_BASE = 'https://api.clothsyai.fabricvton.com/api/v1';
const API_KEY = (process.env.CLOTHSY_API_KEY || '').trim();
const MODE = API_KEY ? 'live' : 'mock';
const MAX_FILE_BYTES = 4 * 1024 * 1024; // Clothsy limit: JPEG/PNG max 4 MB

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

/* ---------- minimal multipart/form-data parser (fields + files, in memory) ---------- */
function parseMultipart(req, maxTotal = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const ct = req.headers['content-type'] || '';
    const m = ct.match(/boundary=(?:"([^"]+)"|([^;]+))/);
    if (!m) return reject(new Error('Not multipart/form-data'));
    const boundary = Buffer.from('--' + (m[1] || m[2]).trim());
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxTotal) {
        req.destroy();
        return reject(new Error('Upload too large (max 10 MB total)'));
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const buf = Buffer.concat(chunks);
        const fields = {};
        const files = {};
        let start = 0;
        while (true) {
          const bIdx = buf.indexOf(boundary, start);
          if (bIdx === -1) break;
          let p = bIdx + boundary.length;
          if (buf[p] === 0x2d && buf[p + 1] === 0x2d) break; // -- end
          if (buf[p] === 0x0d && buf[p + 1] === 0x0a) p += 2;
          const headerEnd = buf.indexOf('\r\n\r\n', p);
          if (headerEnd === -1) break;
          const header = buf.slice(p, headerEnd).toString('utf8');
          const nameMatch = header.match(/name="([^"]+)"/);
          const fileMatch = header.match(/filename="([^"]*)"/);
          const typeMatch = header.match(/Content-Type:\s*([^\r\n]+)/i);
          const dataStart = headerEnd + 4;
          let dataEnd = buf.indexOf(boundary, dataStart);
          if (dataEnd === -1) break;
          dataEnd -= 2; // strip trailing CRLF before boundary
          const data = buf.slice(dataStart, dataEnd);
          if (nameMatch) {
            const name = nameMatch[1];
            if (fileMatch && fileMatch[1]) {
              files[name] = {
                filename: fileMatch[1],
                contentType: (typeMatch && typeMatch[1].trim()) || 'application/octet-stream',
                data,
              };
            } else {
              fields[name] = data.toString('utf8');
            }
          }
          start = dataEnd + 2;
        }
        resolve({ fields, files });
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

/* ---------- Clothsy API client (server-side only) ---------- */
async function clothsyUploadImage(buffer, filename, contentType) {
  const form = new FormData();
  form.append('image', new Blob([buffer], { type: contentType }), filename);
  const res = await fetch(`${CLOTHSY_BASE}/images`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}` },
    body: form,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Clothsy POST /images failed (${res.status}): ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  const id = json.id || json.imageId || (json.data && json.data.id);
  if (!id) throw new Error(`Clothsy /images returned no id: ${text.slice(0, 300)}`);
  return id;
}

async function clothsyCreateTryon(personImageId, garmentImageId, title) {
  const res = await fetch(`${CLOTHSY_BASE}/tryons`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personImageId,
      garmentImageId,
      consent: true,
      title: title || 'SitFit try-on',
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Clothsy POST /tryons failed (${res.status}): ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  const id = json.id || json.tryonId || (json.data && json.data.id);
  if (!id) throw new Error(`Clothsy /tryons returned no id: ${text.slice(0, 300)}`);
  return id;
}

async function clothsyPollTryon(id, { intervalMs = 2500, maxTries = 40 } = {}) {
  for (let i = 0; i < maxTries; i++) {
    const res = await fetch(`${CLOTHSY_BASE}/tryons/${id}`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`Clothsy GET /tryons/${id} failed (${res.status}): ${text.slice(0, 300)}`);
    const json = JSON.parse(text);
    const data = json.data || json;
    const status = (data.status || json.status || '').toLowerCase();
    if (status === 'success' || status === 'completed' || data.resultUrl || data.result_url) {
      return {
        status: 'success',
        resultUrl: data.resultUrl || data.result_url || data.url,
        raw: json,
      };
    }
    if (status === 'failed' || status === 'error') {
      return { status: 'failed', error: data.error || data.message || 'Try-on failed', raw: json };
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return { status: 'timeout', error: 'Try-on timed out while polling (try again)' };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- catalog ---------- */
let catalogCache = null;
function loadCatalog() {
  if (!catalogCache) {
    catalogCache = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'catalog.json'), 'utf8'));
  }
  return catalogCache;
}

/* ---------- request handling ---------- */
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(url.pathname);

    if (req.method === 'GET' && pathname === '/api/status') {
      return sendJson(res, 200, { mode: MODE, catalogCount: loadCatalog().length, hasKey: Boolean(API_KEY) });
    }

    if (req.method === 'GET' && pathname === '/api/catalog') {
      return sendJson(res, 200, loadCatalog());
    }

    if (req.method === 'POST' && pathname === '/api/tryon') {
      const started = Date.now();
      let parsed;
      try {
        parsed = await parseMultipart(req);
      } catch (e) {
        return sendJson(res, 400, { status: 'error', error: e.message });
      }
      const { fields, files } = parsed;

      if (fields.consent !== 'true') {
        return sendJson(res, 400, { status: 'error', error: 'Consent is required (consent=true).' });
      }
      const person = files.person;
      if (!person || !person.data.length) {
        return sendJson(res, 400, { status: 'error', error: 'Person photo is required.' });
      }
      if (person.data.length > MAX_FILE_BYTES) {
        return sendJson(res, 400, { status: 'error', error: 'Person photo must be JPEG/PNG under 4 MB.' });
      }

      // Garment: either an uploaded file, or a catalog garment id (server reads its image).
      let garmentBuf = null;
      let garmentName = 'garment.jpg';
      let garmentType = 'image/jpeg';
      let garmentTitle = fields.garmentTitle || 'SitFit garment';
      let garmentId = fields.garmentId || null;
      if (files.garment && files.garment.data.length) {
        if (files.garment.data.length > MAX_FILE_BYTES) {
          return sendJson(res, 400, { status: 'error', error: 'Garment photo must be JPEG/PNG under 4 MB.' });
        }
        garmentBuf = files.garment.data;
        garmentName = files.garment.filename;
        garmentType = files.garment.contentType;
      } else if (garmentId) {
        const item = loadCatalog().find((g) => g.id === garmentId);
        if (!item) return sendJson(res, 400, { status: 'error', error: `Unknown garment id: ${garmentId}` });
        const imgPath = path.join(PUBLIC_DIR, item.image.replace(/^\//, ''));
        if (!fs.existsSync(imgPath)) {
          return sendJson(res, 500, { status: 'error', error: `Garment image missing on server: ${item.image}` });
        }
        garmentBuf = fs.readFileSync(imgPath);
        garmentName = path.basename(imgPath);
        garmentType = 'image/jpeg';
        garmentTitle = item.name;
      } else {
        return sendJson(res, 400, { status: 'error', error: 'Pick a garment from the catalog or upload one.' });
      }

      if (MODE === 'mock') {
        // Simulated processing so the whole flow (progress -> result -> report)
        // can be exercised and screenshotted before the API key arrives.
        log('[mock] try-on', garmentTitle, `person ${person.data.length} B`);
        await sleep(4500);
        return sendJson(res, 200, {
          mode: 'mock',
          status: 'success',
          garmentId,
          garmentTitle,
          resultUrl: null, // frontend composites a labelled DEMO preview client-side
          elapsedMs: Date.now() - started,
          note: 'DEMO — mock result, no Clothsy API call was made.',
        });
      }

      // Live mode: Clothsy API, server-side only.
      log('[live] try-on start', garmentTitle);
      const personId = await clothsyUploadImage(person.data, person.filename || 'person.jpg', person.contentType);
      log('[live] person image id', personId);
      const garmentImageId = await clothsyUploadImage(garmentBuf, garmentName, garmentType);
      log('[live] garment image id', garmentImageId);
      const tryonId = await clothsyCreateTryon(personId, garmentImageId, garmentTitle);
      log('[live] tryon id', tryonId);
      const result = await clothsyPollTryon(tryonId);
      log('[live] try-on finished', result.status, `in ${Date.now() - started} ms`);
      return sendJson(res, 200, {
        mode: 'live',
        status: result.status,
        tryonId,
        resultUrl: result.resultUrl || null,
        error: result.error || null,
        garmentId,
        garmentTitle,
        elapsedMs: Date.now() - started,
      });
    }

    // Static files
    if (req.method === 'GET') {
      let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
      if (!filePath.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { error: 'Forbidden' });
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        return sendJson(res, 404, { error: 'Not found' });
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    log('ERROR', e);
    if (!res.headersSent) sendJson(res, 500, { status: 'error', error: e.message });
  }
});

server.listen(PORT, HOST, () => {
  log(`SitFit server listening on http://${HOST}:${PORT} — mode: ${MODE}`);
  if (MODE === 'mock') {
    log('NOTE: no CLOTHSY_API_KEY set — running in MOCK mode (labelled DEMO results).');
  }
});
