/* SitFit frontend — plain JS, no build step. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var API_BASE = location.pathname.indexOf('/sitfit/') === 0 ? '/sitfit/api' : '/api';
  var state = {
    catalog: [],
    mode: 'mock',
    personFile: null,
    personDataUrl: null,
    selectedGarment: null,
    filter: 'all',
    lastResult: null, // { mode, garment, beforeUrl, afterUrl, afterDataUrl }
  };
  var WARDROBE_KEY = 'sitfit-wardrobe-v1';

  var CHECK_LABELS = {
    hem: 'Hem ride-up',
    drape: 'Lap drape',
    closure: 'Closure reach',
    length: 'Seated length',
  };
  var CHECK_ORDER = ['hem', 'drape', 'closure', 'length'];

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function money(n) { return '$' + n.toFixed(0); }
  function featureLabel(f) {
    return f.split('-').map(function (w) { return w[0].toUpperCase() + w.slice(1); }).join(' ');
  }
  function fileToDataUrl(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  function loadImage(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { res(img); };
      img.onerror = function () { rej(new Error('Could not load image: ' + src)); };
      img.src = src;
    });
  }
  /* Downscale an image to a data URL (for wardrobe thumbnails). */
  function thumbDataUrl(img, maxW) {
    var scale = Math.min(1, maxW / img.naturalWidth);
    var c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  }

  /* ---------- status + catalog ---------- */
  async function init() {
    try {
      var s = await fetch(API_BASE + '/status').then(function (r) { return r.json(); });
      state.mode = s.mode || 'mock';
    } catch (e) { state.mode = 'mock'; }
    var badge = $('modeBadge');
    if (state.mode === 'live') {
      badge.textContent = 'LIVE · Clothsy API connected';
      badge.classList.add('live');
    } else {
      badge.textContent = 'DEMO MODE · mock try-ons until API key arrives';
    }
    try {
      state.catalog = await fetch(API_BASE + '/catalog').then(function (r) { return r.json(); });
    } catch (e) {
      state.catalog = await fetch('catalog.json').then(function (r) { return r.json(); });
    }
    renderGarmentGrid();
    renderCatalog();
    renderShop();
    renderWardrobe();
    bindEvents();
    updateTryButton();
  }

  /* ---------- garment grid (studio) ---------- */
  function renderGarmentGrid() {
    var grid = $('garmentGrid');
    grid.innerHTML = '';
    state.catalog.forEach(function (g) {
      if (state.filter !== 'all' && g.features.indexOf(state.filter) === -1) return;
      var card = el('button', 'garment-card');
      card.type = 'button';
      if (state.selectedGarment && state.selectedGarment.id === g.id) card.classList.add('selected');
      card.setAttribute('aria-pressed', state.selectedGarment && state.selectedGarment.id === g.id ? 'true' : 'false');
      var img = el('img');
      img.src = g.image; img.alt = g.name + ' — flat-lay product photo'; img.loading = 'lazy';
      card.appendChild(img);
      var body = el('div', 'g-body');
      body.appendChild(el('div', 'g-name', g.name));
      body.appendChild(el('div', 'g-price', money(g.price)));
      var tags = el('div', 'g-tags');
      g.features.forEach(function (f) { tags.appendChild(el('span', 'tag', featureLabel(f))); });
      body.appendChild(tags);
      card.appendChild(body);
      card.addEventListener('click', function () {
        state.selectedGarment = g;
        renderGarmentGrid();
        $('selectedGarmentLine').textContent = 'Selected: ' + g.name + ' (' + money(g.price) + ') — ' + g.features.map(featureLabel).join(', ') + '.';
        updateTryButton();
      });
      grid.appendChild(card);
    });
    if (!grid.children.length) grid.appendChild(el('p', 'muted', 'No garments match this filter.'));
  }

  /* ---------- catalog + shop ---------- */
  function renderCatalog() {
    var grid = $('catalogGrid');
    grid.innerHTML = '';
    state.catalog.forEach(function (g) {
      var card = el('article', 'card');
      var img = el('img');
      img.src = g.image; img.alt = g.name + ' — flat-lay product photo'; img.loading = 'lazy';
      card.appendChild(img);
      var body = el('div', 'card-body');
      body.appendChild(el('h3', null, g.name));
      body.appendChild(el('div', 'price', money(g.price) + ' · ' + g.category));
      body.appendChild(el('p', null, g.whyAdaptive));
      var tags = el('div', 'g-tags');
      g.features.forEach(function (f) { tags.appendChild(el('span', 'tag', featureLabel(f))); });
      body.appendChild(tags);
      var btn = el('button', 'btn primary small', 'Try this on');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        state.selectedGarment = g;
        renderGarmentGrid();
        $('selectedGarmentLine').textContent = 'Selected: ' + g.name + ' (' + money(g.price) + ').';
        document.getElementById('try').scrollIntoView({ behavior: 'smooth' });
        updateTryButton();
      });
      body.appendChild(btn);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function renderShop() {
    var grid = $('shopGrid');
    grid.innerHTML = '';
    state.catalog.forEach(function (g) {
      var card = el('article', 'card');
      var img = el('img');
      img.src = g.image; img.alt = g.name + ' — flat-lay product photo'; img.loading = 'lazy';
      card.appendChild(img);
      var body = el('div', 'card-body');
      body.appendChild(el('h3', null, g.name));
      body.appendChild(el('div', 'price', money(g.price)));
      body.appendChild(el('p', null, 'Why adaptive: ' + g.whyAdaptive));
      var btn = el('button', 'btn ghost small', 'Buy — ' + money(g.price) + ' (demo)');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        btn.textContent = 'Added to bag ✓ (demo — no payment taken)';
        btn.disabled = true;
        setTimeout(function () { btn.textContent = 'Buy — ' + money(g.price) + ' (demo)'; btn.disabled = false; }, 3500);
      });
      body.appendChild(btn);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  /* ---------- photo upload ---------- */
  function setPerson(file) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert('Photo must be under 4 MB (Clothsy limit).');
      return;
    }
    state.personFile = file;
    fileToDataUrl(file).then(function (url) {
      state.personDataUrl = url;
      var prev = $('personPreview');
      prev.src = url;
      prev.hidden = false;
      $('dzEmpty').hidden = true;
      updateTryButton();
    });
  }

  async function useDemoPhoto() {
    try {
      var blob = await fetch('assets/demo-person.jpg').then(function (r) {
        if (!r.ok) throw new Error('Demo photo not found on server yet.');
        return r.blob();
      });
      var file = new File([blob], 'demo-person.jpg', { type: 'image/jpeg' });
      setPerson(file);
    } catch (e) {
      alert(e.message);
    }
  }

  /* ---------- try-on ---------- */
  function updateTryButton() {
    var btn = $('tryOnBtn');
    var ok = Boolean(state.personFile && state.selectedGarment && $('consentBox').checked);
    btn.disabled = !ok;
    btn.textContent = ok ? ('Try on ' + state.selectedGarment.name) : 'Try it on';
  }

  var progressTimer = null;
  function setProgress(pct, text) {
    $('progressText').textContent = text;
    $('progressBar').style.width = pct + '%';
  }

  async function runTryOn() {
    var errBox = $('tryError');
    errBox.hidden = true;
    $('result').hidden = true;
    $('progress').hidden = false;
    var g = state.selectedGarment;
    var steps = [
      [12, 'Uploading your photo…'],
      [35, 'Uploading ' + g.name + '…'],
      [60, 'Clothsy AI is dressing you… (this takes up to ~55 seconds)'],
      [85, 'Rendering your seated try-on…'],
    ];
    var si = 0;
    setProgress(steps[0][0], steps[0][1]);
    progressTimer = setInterval(function () {
      if (si < steps.length - 1) { si++; setProgress(steps[si][0], steps[si][1]); }
    }, 9000);

    var form = new FormData();
    form.append('person', state.personFile);
    form.append('garmentId', g.id);
    form.append('garmentTitle', g.name);
    form.append('consent', 'true');

    var started = Date.now();
    try {
      var res = await fetch(API_BASE + '/tryon', { method: 'POST', body: form });
      var json = await res.json();
      if (!res.ok || json.status === 'error' || json.status === 'failed') {
        throw new Error((json && json.error) || ('Try-on failed (HTTP ' + res.status + ')'));
      }
      clearInterval(progressTimer);
      setProgress(100, 'Done in ' + Math.round((Date.now() - started) / 1000) + 's.');
      await showResult(json);
    } catch (e) {
      clearInterval(progressTimer);
      $('progress').hidden = true;
      errBox.textContent = 'Try-on failed: ' + e.message + ' Please try again — if this keeps happening, the Clothsy API may be busy.';
      errBox.hidden = false;
    }
  }

  async function showResult(json) {
    $('progress').hidden = true;
    var g = state.selectedGarment;
    var badge = $('resultBadge');
    var note = $('resultNote');
    var beforeImg = $('beforeImg');
    var afterImg = $('afterImg');
    beforeImg.src = state.personDataUrl;
    var afterUrl = null;
    var afterDataUrl = null;

    if (json.mode === 'live' && json.resultUrl) {
      badge.textContent = 'AI-GENERATED TRY-ON · powered by Clothsy';
      badge.className = 'result-badge live';
      note.textContent = 'Made by the Clothsy API from your photo + ' + g.name + '. Result links expire after 24 hours — save it to your wardrobe to keep a copy.';
      afterUrl = json.resultUrl;
      afterImg.src = afterUrl;
      try {
        var img = await loadImage(afterUrl);
        afterDataUrl = thumbDataUrl(img, 640);
      } catch (e) { /* cross-origin fetch may block thumb; wardrobe will store the URL instead */ }
    } else {
      // MOCK MODE: composite the garment over the person photo in the browser,
      // clearly labelled as a DEMO. Never presented as a real API result.
      badge.textContent = 'DEMO — MOCK RESULT · no Clothsy API call was made';
      badge.className = 'result-badge mock';
      note.textContent = 'This is a labelled demo preview (garment overlaid on your photo) so you can test the full flow before the Clothsy API key arrives. It is NOT a real try-on result.';
      afterDataUrl = await mockComposite(state.personDataUrl, g.image);
      afterUrl = afterDataUrl;
      afterImg.src = afterDataUrl;
    }

    state.lastResult = {
      mode: json.mode, garment: g,
      beforeUrl: state.personDataUrl, afterUrl: afterUrl, afterDataUrl: afterDataUrl,
    };
    $('result').hidden = false;
    renderFitReport(g);
    document.getElementById('stepResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* Mock composite: person photo + garment drawn over the torso area.
     The garment flat-lay is feather-masked and multiplied in, so its light
     background disappears into the photo and only the garment colour/shape
     reads — a rough preview, clearly labelled DEMO. */
  async function mockComposite(personSrc, garmentSrc) {
    var person = await loadImage(personSrc);
    var garment = await loadImage(garmentSrc);
    var W = 640, H = 800;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    // Cover-fit the person photo into 4:5.
    var s = Math.max(W / person.naturalWidth, H / person.naturalHeight);
    var dw = person.naturalWidth * s, dh = person.naturalHeight * s;
    ctx.drawImage(person, (W - dw) / 2, (H - dh) / 2, dw, dh);
    // Garment layer: cover-fit into the torso box, feather-masked.
    var gw = W * 0.66, gh = H * 0.38;
    var gx = (W - gw) / 2, gy = H * 0.34;
    var gc = document.createElement('canvas');
    gc.width = gw; gc.height = gh;
    var gctx = gc.getContext('2d');
    var gs = Math.max(gw / garment.naturalWidth, gh / garment.naturalHeight);
    var gdw = garment.naturalWidth * gs, gdh = garment.naturalHeight * gs;
    gctx.drawImage(garment, (gw - gdw) / 2, (gh - gdh) / 2, gdw, gdh);
    // Feather the edges: radial gradient mask (opaque centre -> clear edge).
    gctx.globalCompositeOperation = 'destination-in';
    var grad = gctx.createRadialGradient(gw / 2, gh / 2, Math.min(gw, gh) * 0.28, gw / 2, gh / 2, Math.max(gw, gh) * 0.62);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0.9)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, gw, gh);
    // Multiply in: light flat-lay background vanishes, garment colour stays.
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(gc, gx, gy);
    ctx.restore();
    return c.toDataURL('image/jpeg', 0.9);
  }

  /* ---------- fit report ---------- */
  function renderFitReport(g) {
    var good = 0;
    var list = $('fitList');
    list.innerHTML = '';
    CHECK_ORDER.forEach(function (key) {
      var check = g.fit[key];
      if (!check) return;
      if (check.verdict === 'good') good++;
      var li = el('li');
      var head = el('div', 'fit-check-head');
      head.appendChild(el('strong', null, CHECK_LABELS[key]));
      var pill = el('span', 'pill ' + check.verdict, check.verdict === 'good' ? '✓ Good fit' : '◐ Watch this');
      head.appendChild(pill);
      li.appendChild(head);
      var p = el('p', null, check.note);
      li.appendChild(p);
      list.appendChild(li);
    });
    $('fitScore').textContent = good + ' of 4 checks green';
  }

  /* ---------- wardrobe (localStorage) ---------- */
  function loadWardrobe() {
    try { return JSON.parse(localStorage.getItem(WARDROBE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveWardrobe(items) {
    try { localStorage.setItem(WARDROBE_KEY, JSON.stringify(items)); } catch (e) { /* storage full */ }
  }
  function renderWardrobe() {
    var items = loadWardrobe();
    var grid = $('wardrobeGrid');
    grid.innerHTML = '';
    $('wardrobeEmpty').hidden = items.length > 0;
    $('clearWardrobeBtn').hidden = items.length === 0;
    items.forEach(function (item, idx) {
      var card = el('article', 'card wardrobe-card');
      var img = el('img');
      img.src = item.afterUrl || item.afterDataUrl || '';
      img.alt = 'Saved look: ' + item.garmentName;
      card.appendChild(img);
      var body = el('div', 'card-body');
      body.appendChild(el('h3', null, item.garmentName));
      body.appendChild(el('p', 'meta', new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + ' · ' + (item.mode === 'live' ? 'Clothsy AI try-on' : 'Demo (mock) preview')));
      var del = el('button', 'btn ghost small', 'Remove');
      del.type = 'button';
      del.addEventListener('click', function () {
        var all = loadWardrobe();
        all.splice(idx, 1);
        saveWardrobe(all);
        renderWardrobe();
      });
      body.appendChild(del);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  /* ---------- events ---------- */
  function bindEvents() {
    var dz = $('dropzone');
    var input = $('personInput');
    dz.addEventListener('click', function () { input.click(); });
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { setPerson(input.files[0]); });
    ['dragover', 'dragenter'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.style.borderColor = '#0f766e'; });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.style.borderColor = ''; });
    });
    dz.addEventListener('drop', function (e) {
      var f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) setPerson(f);
    });
    $('useDemoBtn').addEventListener('click', useDemoPhoto);
    $('consentBox').addEventListener('change', updateTryButton);
    $('tryOnBtn').addEventListener('click', runTryOn);
    $('compareSlider').addEventListener('input', function (e) {
      $('compareBox').style.setProperty('--split', e.target.value + '%');
    });
    $('filters').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.filter = btn.getAttribute('data-filter');
      Array.prototype.forEach.call($('filters').children, function (c) { c.classList.remove('active'); });
      btn.classList.add('active');
      renderGarmentGrid();
    });
    $('saveLookBtn').addEventListener('click', function () {
      var r = state.lastResult;
      if (!r) return;
      var items = loadWardrobe();
      items.unshift({
        garmentId: r.garment.id, garmentName: r.garment.name,
        date: new Date().toISOString(), mode: r.mode,
        beforeUrl: r.beforeUrl, afterUrl: r.afterUrl, afterDataUrl: r.afterDataUrl,
      });
      saveWardrobe(items.slice(0, 24));
      renderWardrobe();
      var btn = $('saveLookBtn');
      btn.textContent = 'Saved ✓';
      setTimeout(function () { btn.textContent = 'Save to wardrobe'; }, 2500);
      document.getElementById('wardrobe').scrollIntoView({ behavior: 'smooth' });
    });
    $('downloadBtn').addEventListener('click', function () {
      var r = state.lastResult;
      if (!r) return;
      var a = document.createElement('a');
      a.href = r.afterDataUrl || r.afterUrl;
      a.download = 'sitfit-' + r.garment.id + '.jpg';
      document.body.appendChild(a); a.click(); a.remove();
    });
    $('shareBtn').addEventListener('click', async function () {
      var r = state.lastResult;
      if (!r) return;
      var text = 'My SitFit look: ' + r.garment.name + ' — seated try-on for wheelchair users. 12 adaptive garments, 4 seated-fit checks.';
      if (navigator.share) {
        try { await navigator.share({ title: 'SitFit look — ' + r.garment.name, text: text, url: location.href }); return; } catch (e) { /* user cancelled */ return; }
      }
      try {
        await navigator.clipboard.writeText(text + ' ' + location.href);
        var btn = $('shareBtn');
        btn.textContent = 'Link copied ✓';
        setTimeout(function () { btn.textContent = 'Share look'; }, 2500);
      } catch (e) { alert(text); }
    });
    $('clearWardrobeBtn').addEventListener('click', function () {
      if (confirm('Clear all saved looks from this device?')) {
        saveWardrobe([]);
        renderWardrobe();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
