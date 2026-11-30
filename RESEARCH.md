# RESEARCH.md — SitFit (HackTheFashion Global'26)

## Winner patterns (checked 30 Nov 2026)

### YouCam API Skin AI & eCommerce VTO Hackathon (Devpost, winners 25 Nov 2026)
Source: https://www.perfectcorp.com/business/blog/general/youcam-api-skin-ai-ecommerce-vto-hackathon-winners
- **1st KROMA – Know Your Colors**: helps people with **color vision deficiency** choose clothes that suit their skin. Skin Tone + VTO APIs.
- **2nd idala**: inspiration photos → press-on nail sets shown on your own hand.
- **3rd Parasol**: sun-safety trip planner for people with **albinism** and all skin types.
- **Women in Tech: Bloom**: wigs for women facing **cancer treatment**, tried on their own face.
- **Rising Star: WorthIt**: tracks whether a skincare product is actually changing your skin.
- **Pattern: winners do NOT build a generic try-on. They pick ONE underserved audience + ONE real problem, and the try-on API is one loop inside a bigger answer.** SitFit follows this exactly: wheelchair users (75M+) + seated fit.

### Runway to Reality: AI Fashion Hackathon (Telekom, 12 Sep 2026)
Source: https://docs.developer.telekom.com/en/blog/runway-to-reality-ai-fashion-hackathon-recap
- **1st DressMe**: two photos → virtual fitting room; extracts body measurements, maps colour palettes, renders dresses on your exact body shape — **with a confidence % for every measurement and colour assessment** (transparency wins).
- **2nd Deadstock Live Lab**: surplus fabric → 100% traceable manufacturing tech pack.
- **3rd ThreadLine**: live video shopping for independent thrift stores (underserved market).
- **Pattern: measurement/confidence transparency + a named underserved market.** SitFit's seated-fit report (4 scored checks + tips) is the DressMe-style transparency layer, applied to seated bodies.

## Real seated-fit problems (grounding for the fit report — not invented)
Sources: adaptdefy.com wheelchair fashion community guide; zedaq.ai adaptive sizing guide; threadsmagazine.com "Style Adaptations"; joeandbella.com wheelchair dressing guide; Pattern Lab India video (18 Nov 2026).
- Shirt backs ride up and expose the waist when pushing; tops need a **longer back hem**.
- Trouser hems ride up to the calf when seated; fix = **inseam +1–2 inches**, pre-bent leg with 90° knee.
- Waistbands dig into the stomach seated; fix = elastic/maternity-style waistband, **higher back rise (+7 cm), lower front rise (−5 cm)**.
- Sleeves catch in wheels; fix = 3/4 length or shorter, or tapered.
- Back pockets / rivets / under-seat seams = pressure points; remove them.
- Closures: magnets, side zips with pull rings, Velcro, drop-front panels.
- Seated measurements differ from standing: seated waist, seat/hip, front rise, back rise, seated inseam (crotch→knee→hem).

These facts drive SitFit's 4 seated-fit checks: **hem ride-up, lap drape, closure reach, seated length** — each check maps to a documented problem and a documented fix, with a tip shown in the report.

## Numbers for the title (title-first gate: 4+ counted systems)
- 12 adaptive garments, 4 seated-fit checks, 1 saved wardrobe, 75M+ wheelchair users, 1.3B people with a disability.
- Working title: **"SitFit: seated try-on for wheelchair users — 12 adaptive garments, 4 seated-fit checks, 1 saved wardrobe"**

## What NOT to copy
- Do not copy YouCam/DressMe branding or code. Pattern only.
- AINave lists a different prize pool ($45k) for this same hackathon — the Devpost page verified by the coordinator ($10,000) is authoritative; do not use AINave's numbers.
