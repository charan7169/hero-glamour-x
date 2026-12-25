# Future CMS & Artist Admin Plan

The demo intentionally centralizes all content in **`src/data/catalog.ts`** so the production phase can drop in a lightweight headless CMS (e.g., **Sanity**, **Payload**, or **Supabase**) with zero frontend rewrite.

## What MC VIDHU Will Update Without a Developer
- **Featured Release Takeover:** Flip one boolean toggle (`featured: true`) to swap the homepage hero & takeover banner to a new single drop.
- **Releases & Discography:** Add new singles/EPs, square cover art, release date, credits, tracklist, official YouTube ID, and streaming links.
- **Music Videos:** Add new official video embeds & role labels (Performer vs. Producer/Mixer).
- **Gallery & Photoshoots:** Upload high-res press and live performance photos with auto WebP/AVIF resizing.
- **News / Journal:** Publish editorial announcements and show dates.
- **EPK / Press Kit:** Replace downloadable PDF and press contact details.

## Recommended Production Infrastructure
- **Hosting:** Vercel or Cloudflare Pages (global edge CDN, automatic SSL, instant preview deployments).
- **Forms & Spam Protection:** Cloudflare Turnstile + Resend / Formspree serverless route.
- **Backups:** Git versioned source + automated daily CMS dataset export/snapshot.
