# VIDEO-SCRIPT.md — SitFit demo video (1–3 min)

**Status: WAITING FOR API KEY.** Do not record until at least one real Clothsy
try-on works — the video must show a real result, not the DEMO mock. When the
key arrives: restart the server with the key, run one real try-on, then record.

## Recording setup

- Screen-record the live site https://gemmaworks.web.id/sitfit/ at 1280×720.
- Browser: stock Chromium via Playwright is NOT for video — record with
  `ffmpeg -f x11grab` on the VM's Xvfb display (pattern used for Godot
  captures), or record on a real machine. No audio track required; add
  captions/subtitles in the edit if needed.
- Keep it 90–150 seconds. No face-cam needed.

## Script (narration + on-screen action)

| Time | Narration (English, calm voiceover or captions) | On screen |
|------|--------------------------------------------------|-----------|
| 0:00–0:12 | "1.3 billion people live with a disability. But every virtual fitting room is built for a body that stands." | Hero. Slow scroll past the headline + stats. |
| 0:12–0:30 | "Meet SitFit — the first try-on made for seated bodies." | Click "Try it on — free". Upload the demo seated photo (or your own, with consent). Tick the adult-consent box. |
| 0:30–0:55 | "Twelve garments, each cut for a seated body. Magnetic closures, open backs, side zips — filter by what you need." | Filter "Magnetic closures" (5 garments). Select the Push-Friendly Blazer. |
| 0:55–1:25 | "Clothsy AI dresses you as you actually sit." | Click Try on. Progress bar. Real result appears — drag the before/after slider. |
| 1:25–1:50 | "And then the part no try-on does: a seated-fit report. Hem ride-up, lap drape, closure reach, seated length — four checks, each with a fix." | Scroll the fit report; highlight 4 checks green. |
| 1:50–2:10 | "Save it to your wardrobe. Compare, share, or buy the real thing." | Save to wardrobe; wardrobe card appears; shop price shown. |
| 2:10–2:20 | "SitFit — the fitting room that works sitting down." | End card: title + live URL + "Built with Clothsy API". |

## After recording

1. Cut to ≤3:00, export 1280×720 H.264 mp4.
2. Save to `demo/sitfit-demo.mp4` in the work dir.
3. Upload to YouTube as **Unlisted** (do NOT publish publicly without Adi's OK) — report the link to the coordinator first.
4. Paste the link into DRAFT-SUBMISSION.md.
