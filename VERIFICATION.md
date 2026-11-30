# VERIFICATION.md — SitFit

## Latest run: 30 Nov 2026 ~23:20 WIB — LIVE site, 13/13 PASS

Command: `PYTHONPATH=~/.local/lib/python3.12/site-packages python3 verify-shots.py https://gemmaworks.web.id/sitfit`
(Playwright, stock Chromium; the VM reaches the internet only via a local
no-auth forward proxy `tools/local-proxy.py` on 127.0.0.1:18080 — see its
header for why.)

| Check | Result |
|---|---|
| Mode badge shows DEMO | PASS |
| Studio garment grid = 12 | PASS |
| Catalog grid = 12 | PASS |
| Shop grid = 12 | PASS |
| Filter magnetic-closures = 5 (g02, g06, g07, g10, g11) | PASS |
| Demo photo preview visible | PASS |
| Try button enabled ("Try on Push-Friendly Blazer") | PASS |
| Result badge is DEMO-labelled ("DEMO — MOCK RESULT · no Clothsy API call was made") | PASS |
| Fit report has 4 checks | PASS |
| Fit score shown ("of 4 checks green") | PASS |
| Wardrobe has 1 look after save | PASS |
| Zero console errors (desktop + mobile) | PASS |
| Zero failed requests | PASS |

Same 13/13 also passed locally (`http://127.0.0.1:3000`) before deploy.

### API endpoint tests (curl, local server, mock mode)

- `POST /api/tryon` (demo photo + `garmentId=g02`, `consent=true`) →
  `{"mode":"mock","status":"success",...}` in 4.6 s.
- `consent=false` → 400 `Consent is required (consent=true).`
- Missing person photo → 400 `Person photo is required.`
- `GET /api/status` → `{"mode":"mock","catalogCount":12,"hasKey":false}`.

### Screenshots (fresh, from the running app)

In `shots/`: `01-home-desktop.png`, `02-studio-ready-desktop.png`,
`03-result-desktop.png`, `04-wardrobe-desktop.png`,
`05-catalog-desktop.png`, `06-home-mobile.png` (1280×720 desktop,
390×844 mobile). All taken from the LIVE site in the latest run.

## Live try-on API test — NOT YET DONE (blocked on API key)

- **Status 30 Nov 2026 23:20 WIB: API key has NOT arrived.**
  Gmail `gemmahadi@gmail.com` searched 3× (21:36, 22:5x, 23:2x) for
  `clothsy` / `fabricvton` / `Hack the Fashion` — no messages. The form said
  the key is emailed within 24 hours of the 30 Nov ~21:33 submission, so it
  is due by ~1 Dec 21:33 WIB.
- **What happens when it arrives:** put the key in `/opt/sitfit/.env` on the
  server (`CLOTHSY_API_KEY=...`, file already 0600) + local `.env.local`,
  `systemctl restart sitfit`, then run at least 1 real try-on (demo photo +
  g02), save the result screenshot + API log to `shots/` + `live-tryon-proof/`,
  re-run `verify-shots.py` against the live site (badge must flip to
  `LIVE · Clothsy API connected`), and update this file.
- The server's live path is written and reviewed but **never executed** yet:
  `POST /images` → `POST /tryons` (`consent:true`) → poll
  `GET /tryons/{id}` every 2.5 s (max ~100 s). If the real API's field names
  differ from the docs (`id` vs `imageId`, `resultUrl` vs `result_url`), the
  client already tolerates both shapes; check the first live response and
  adjust if needed.

## What is still mock

- Every try-on result on the live site right now is the labelled DEMO mock
  (feathered garment-colour overlay, composited in the browser). It is never
  claimed to be a Clothsy result.
- The demo video is NOT recorded yet — it must show a real API try-on (see
  `VIDEO-SCRIPT.md`).

## Known limitations (honest)

- The seated-fit report is rule-based from garment design features + published
  seated-fit research, not a measurement of the generated image. The UI says
  so explicitly.
- Mock composite is a colour preview, not a realistic try-on — that is the
  point of the DEMO label; the real try-on comes from Clothsy once the key
  arrives.
- Checkout is simulated (demo prices, no payment taken).
