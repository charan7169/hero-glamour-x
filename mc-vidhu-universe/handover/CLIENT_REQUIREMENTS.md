# Client Requirements Traceability Matrix

Source of Truth: **`MC_VIDHU_Website_Demo_Brief.pdf`** (6 pages).

| # | Requirement (PDF Page) | Status | Demo Implementation |
| --- | --- | --- | --- |
| 1 | Language: English only (p.1, p.4) | ✅ Done | Entire UI, metadata, and docs are in English. |
| 2 | Domain preference: `mcvidhu.com` (p.1, p.4) | ✅ Noted | Referenced in OG metadata & handover; ownership TBD. |
| 3 | Palette: Black × Crimson Red × White (p.1, p.2) | ✅ Done | `#050506` void, `#D90429` crimson, `#F4F3EE` bone white. |
| 4 | Visual blend: Underground brutalism × cyberpunk × luxury editorial (p.1, p.2) | ✅ Done | Hairline grids, WebGL signal shader, film grain, Anton/Syne/JetBrains Mono. |
| 5 | Custom MV monogram & wordmark, no graffiti font (p.2) | ✅ Proposed | `BrandMark.tsx` & `public/favicon.svg` — clearly marked as proposed concept. |
| 6 | Opening sequence + visible Skip Intro (p.2) | ✅ Done | `IntroSequence.tsx` with animated `MV` monogram, auto-exit (~1.8s), ESC/Skip button, session memory. |
| 7 | Hero: oversized `MC VIDHU` type + artist imagery + route to latest release (p.2) | ✅ Done | Uses authentic `SUPREME` frame + interactive WebGL crimson shader + CTA. |
| 8 | Latest release takeover (`SUPREME`), easy to swap (p.2) | ✅ Done | Driven by `featured: true` flag in `src/data/catalog.ts`. |
| 9 | Experimental navigation on desktop + touch-friendly mobile (p.2, p.4) | ✅ Done | Vertical telemetry rail + full-screen index overlay with hover previews + mobile bar/drawer. |
| 10 | Discography preview: interactive 3D album-cover concept (p.3, p.4) | ✅ Done | `Discography3D.tsx` — drag/arrow/click 3D vinyl sleeves + accessible Index Grid toggle. |
| 11 | One reusable release detail template (p.3, p.4) | ✅ Done | `ReleaseDetailModal.tsx` supporting cover art, credits, click-to-load video, streaming links. No lyrics. |
| 12 | Music videos archive with click-to-load embeds (p.3) | ✅ Done | `VideoArchive.tsx` featuring verified official YouTube videos (`SUPREME`, `SOUP`, `YELLINDA BANDE`). |
| 13 | About & Artist Timeline using PDF Page 6 facts only (p.3, p.6) | ✅ Done | `StoryTimeline.tsx` — zero invented biography, dates, or stats. |
| 14 | Collaborations network (p.3) | ✅ Done | Verified credits: VA Records, Kalpavrix, Yxung Miller, Sattva, Rhyzer, Namitha Shetty. |
| 15 | Custom desktop red cursor, disabled on mobile (p.3) | ✅ Done | `CustomCursor.tsx` guarded by `(hover: hover) and (pointer: fine)`. |
| 16 | Optional ambient sound with global ON/OFF, NO autoplay (p.3) | ✅ Done | `ambientSignal.ts` Web Audio drone; OFF by default until visitor clicks. |
| 17 | Floating mini-player ONLY (no fullscreen player, no autoplay) (p.3, p.4) | ✅ Done | `FloatingMiniPlayer.tsx` compact corner bar only. |
| 18 | NO merchandise section or store (p.4) | ✅ Enforced | Completely omitted. |
| 19 | NO lyrics section (p.3, p.4) | ✅ Enforced | Completely omitted. |
| 20 | NO live social feed embeds; minimal clean links (p.4) | ✅ Enforced | Clean YouTube, Instagram, Apple Music links only. |
| 21 | WhatsApp opt-in / join link (p.4) | ✅ Placeholder | Marked pending artist's official channel URL. |
| 22 | Contact form with 5 categories (p.3) | ✅ Done | Bookings, Collaborations/Features, Production, Business, Press/Media (client-side demo preview). |
| 23 | Press kit / EPK preview (p.3, p.5) | ✅ Preview | Listed as Phase 02 downloadable PDF deliverable. |
| 24 | Reduced-motion & keyboard accessibility (p.4) | ✅ Done | Full `prefers-reduced-motion` guards in CSS, GSAP, and WebGL + focus-visible rings + ARIA roles. |
