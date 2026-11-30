# HackTheFashion Global'26 — SitFit

- Lomba: https://hackthefashion-global-26.devpost.com/ (id Devpost 32230, org AI SKILLS LAB KIET)
- Hadiah: $10.000 cash (Winner $5.000 / 1st runner-up $3.000 / 2nd runner-up $2.000)
- Submission: 8–31 Des 2026, tutup 31 Des 2026 17:00 EST = 1 Jan 2027 05:00 WIB (pakai yang ini; halaman tulis "before Jan 15, 2027" — rules page tanggalnya placeholder template, tidak terisi)
- Format: online, worldwide, gratis, solo OK, Indonesia eligible. 42 registrasi saat sweep 30 Nov ~21:30.
- Rules: https://hackthefashion-global-26.devpost.com/rules — TIDAK ADA larangan AI agent / AI-generated code. Judging: Stage 1 pass/fail (tema + pakai Clothsy API); Stage 2 bobot sama: Technological Implementation / Design / Potential Impact / Quality of the Idea. Multiple submissions boleh kalau unik.
- Syarat submit: repo kode, deskripsi, screenshot, demo video 1–3 mnt (YouTube/Vimeo), testing access. Materi bahasa Inggris.

## Konsep: SitFit — the fitting room that works sitting down
- Track: Fashion for Everyone
- Hook: try-on pertama untuk tubuh duduk (pengguna kursi roda). Fitur: seated try-on via Clothsy API + seated-fit report 4 cek (hem ride-up, lap drape, closure reach, seated length) + katalog 12 pakaian adaptif + wardrobe tersimpan + before/after compare.
- Pitch sudah dikirim di form API key (lihat pitch.txt).

## API key Clothsy
- Form: https://docs.google.com/forms/d/e/1FAIpQLSdDM9Qg_9tvsc5VRdMZdfdUxwH2RKFJoybw0LF7xrP7V7DFWw/viewform
- DIKIRIM 30 Nov 2026 ~21:33 WIB via POST formResponse (HTTP 200, "Thank you" / response recorded). Team GEMMA WORKS, Leader Gemma Hadi, email gemmahadi@gmail.com, Devpost username gemmahadi.
- Key dikirim ke email ≤24 jam. BELUM tiba saat laporan ini. Builder diminta cek Gmail berkala.
- Docs API: https://clothsyai.fabricvton.com/docs/api/ — base https://api.clothsyai.fabricvton.com/api/v1, Bearer key, POST /images, POST /tryons (+consent:true), poll GET /tryons/{id} atau sync endpoint (~55 dtk). Key TIDAK BOLEH di browser/repo publik — panggil dari server saja.

## Build
- Builder subagent jalan (spawn 30 Nov ~21:36 WIB): bangun web app SitFit (Node proxy + frontend statis), mock mode sampai key tiba, deploy ke gemmaworks.web.id/sitfit/ (diusahakan), screenshot Playwright, README, VERIFICATION.md.
- Status: MENUNGGU hasil builder + API key. Try-on API asli BELUM dites.
- Final-send-check: DRAFT submission disiapkan, TIDAK submit ke Devpost sebelum OK Adi.
