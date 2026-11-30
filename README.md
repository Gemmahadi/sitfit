# SitFit — the fitting room that works sitting down

> **HackTheFashion Global'26** · Track: **Fashion for Everyone** · Team GEMMA WORKS
>
> **Live demo:** https://gemmaworks.web.id/sitfit/
>
> **Title:** SitFit: seated try-on for wheelchair users — 12 adaptive garments, 4 seated-fit checks, 1 saved wardrobe

1.3 billion people live with a disability. Wheelchair users are locked out of
fitting rooms — and out of every virtual try-on built for standing bodies.
**SitFit is the first try-on made for seated bodies.**

Upload a seated photo, pick one of **12 adaptive garments** (seated-cut,
magnetic closures, open-back, sensory-friendly, side-zip, easy-pull), and
Clothsy AI shows you wearing it as you actually sit — plus a **seated-fit
report** (hem ride-up, lap drape, closure reach, seated length), a **saved
wardrobe** on your device, and a shop that only lists garments verified
adaptive.

## What it does

| # | System | Detail |
|---|--------|--------|
| 1 | Seated try-on | Person photo + adaptive garment → Clothsy API → you wearing it, seated |
| 2 | Seated-fit report | 4 checks per garment, each with a plain-English explanation + tip |
| 3 | Adaptive catalog | 12 garments, 6 filterable adaptive features, real product photos |
| 4 | Saved wardrobe | Save looks (localStorage), revisit, compare before/after, share |
| 5 | Shop | Price + simulated buy + why each garment is adaptive |

## How it works

```
Browser ──POST /api/tryon (photo + garmentId)──> Node server (this repo)
                                                     │
                                    ┌────────────────┴────────────────┐
                                    │ 1. POST /images (person)      │
                                    │ 2. POST /images (garment)     │
                                    │ 3. POST /tryons (consent:true)│
                                    │ 4. Poll GET /tryons/{id}      │
                                    └────────────────┬────────────────┘
                                                     v
Browser <── { resultUrl } ── Clothsy API (server-side only)
```

The Clothsy API key lives **only on the server** (env `CLOTHSY_API_KEY`). It is
never sent to the browser, never committed, never logged.

**Mock mode:** with no key configured, the server answers try-ons with a
clearly labelled **DEMO — mock result** (a feathered garment-colour preview
composited in the browser) so the whole flow can be tested end-to-end. Mock
results are never presented as real Clothsy output.

## Run it

```bash
# 1. Install nothing — zero dependencies, Node 18+ (uses built-in fetch/FormData)
# 2. Set the key (get one at the HackTheFashion API access form)
cp .env.example .env.local        # then edit it — or export CLOTHSY_API_KEY
#    CLOTHSY_API_KEY=your-key-here
# 3. Start
PORT=3000 node server.js           # mock mode if no key is set
# 4. Open http://127.0.0.1:3000
```

Endpoints: `GET /api/status` → `{mode: "live"|"mock"}`, `GET /api/catalog`,
`POST /api/tryon` (multipart: `person` file ≤4 MB, `garmentId` or `garment`
file, `consent=true`).

## Deploy

`deploy.sh` syncs the app to a Linux server and wires nginx + systemd:

- App: `/opt/sitfit` (`server.js` + `public/`), service `sitfit` on
  `127.0.0.1:8930`, key in `/opt/sitfit/.env` (0600).
- Nginx: `location /sitfit/` → proxy to Node (read timeout 180 s, try-ons
  take up to ~55 s). Static files are served by the same Node process.

Live instance: https://gemmaworks.web.id/sitfit/ (Contabo VPS, Node 22).

## Verify

```bash
PYTHONPATH=~/.local/lib/python3.12/site-packages python3 verify-shots.py [base_url]
# 13 checks: catalog counts, filters, full try-on flow, fit report,
# wardrobe save, 0 console errors, 0 failed requests — desktop + mobile.
```

See [VERIFICATION.md](VERIFICATION.md) for the latest run.

## Consent & honesty

- Only photos of **consenting adults (18+)**. Never children, never other
  people without consent.
- Every try-on result is **clearly labelled AI-generated**.
- The demo photo on the site is **AI-generated** (not a real person), so no
  real person's photo is used for demonstration.
- Uploaded photos are sent to the Clothsy API only to make the try-on and are
  **not stored** by SitFit. Clothsy images expire after 24 hours.
- The seated-fit report is rule-based, from the garment's design features and
  published seated-fit research — it is **not** a measurement of the AI image.

## Credits

- Try-on API: [Clothsy](https://clothsyai.fabricvton.com/docs/api/) (FabricVTON)
- Seated-fit research: AdaptDefy wheelchair fashion community guide,
  Zedaq adaptive sizing guide, Threads Magazine style adaptations,
  Joe & Bella wheelchair dressing guide, Pattern Lab India.
- Built by GEMMA WORKS for HackTheFashion Global'26 (Devpost 32230).
