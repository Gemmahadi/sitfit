# DRAFT — Devpost submission (DO NOT SUBMIT without Adi's OK)

Hackathon: HackTheFashion Global'26 — https://hackthefashion-global-26.devpost.com/
Devpost id: 32230. Submissions: 8–31 Dec 2026, close 31 Dec 2026 17:00 EST
(= 1 Jan 2027 05:00 WIB). Track: Fashion for Everyone.

## Title

SitFit: seated try-on for wheelchair users — 12 adaptive garments, 4 seated-fit checks, 1 saved wardrobe

## Tagline

The fitting room that works sitting down.

## Description (draft)

1.3 billion people live with a disability, and 75 million use a wheelchair.
They are locked out of fitting rooms — and out of every virtual try-on, which
is built for standing bodies. SitFit is the first try-on made for seated
bodies.

Upload a seated photo, pick one of 12 adaptive garments, and Clothsy AI shows
you wearing it as you actually sit. Then SitFit does what no try-on does: a
seated-fit report with 4 checks — hem ride-up, lap drape, closure reach,
seated length — each grounded in real seated-fit problems (shirt backs riding
up, hems climbing to the calf, waistbands digging in, sleeves catching wheels)
and each with a plain-English tip. Save the look to your wardrobe, compare
before/after, share it, or buy the real garment from the shop that only lists
verified-adaptive clothing.

Why it matters: adaptive clothing already exists, but shoppers buy it blind —
no try-on shows a seated fit. That means wrong fits, wasted money, and returns
retailers absorb. SitFit closes that loop for the people fashion forgot and
for the retailers losing their returns.

Built with: Clothsy API (virtual try-on) behind a Node.js server proxy — the
API key never reaches the browser. Plain HTML/CSS/JS frontend, localStorage
wardrobe, zero tracking. Only consenting adults (18+); every result is
labelled AI-generated; the demo photo is AI-generated, not a real person.

## Links (fill in at submit time)

- Live demo / testing access: https://gemmaworks.web.id/sitfit/ (public, no login)
- Code repo: https://github.com/Gemmahadi/sitfit ← PENDING push (see STATUS)
- Demo video (1–3 min, YouTube): ← PENDING — record only after a real Clothsy try-on works (see VIDEO-SCRIPT.md)

## Screenshots (in shots/)

- 01-home-desktop.png — hero + stats
- 02-studio-ready-desktop.png — studio with demo photo + garment selected
- 03-result-desktop.png — try-on result + before/after slider + fit report
- 04-wardrobe-desktop.png — saved wardrobe
- 05-catalog-desktop.png — adaptive catalog
- 06-home-mobile.png — mobile home
- NOTE: replace 03 with a REAL Clothsy result screenshot once the API key arrives.

## Checklist before submit

- [ ] API key arrived + ≥1 real try-on tested (proof in VERIFICATION.md)
- [ ] Repo public at Gemmahadi/sitfit
- [ ] Demo video recorded from the live app with a real try-on (1–3 min) + uploaded to YouTube (Adi/Blue channel — confirm)
- [ ] Screenshots refreshed with real API results
- [ ] Description + links pasted into the Devpost form
- [ ] Adi's OK on the final draft
