---
name: ai-product-video-website
description: End-to-end blueprint for selecting free dynamic or standard static website templates and producing multi-ratio (16:9 desktop + 9:16 mobile) AI product promo videos without continuity drift, cropping, or mobile playback failures. Use whenever building a product showcase, scroll-driven video website, or AI promo film.
---

# AI Product Video & Website Builder Skill

Use this skill together with the **`universal-uiux-mcp`** MCP server (`select_website_template`, `tool_limits_lookup`, `plan_promo_storyboard`, `build_ffmpeg_pipeline`, `get_design_system`, `generate_ui_scaffold`, `audit_ui_code`).

---

## 1. Template & Architecture Selection (Free Dynamic vs. Standard Static)

Before writing code, classify the user's prompt and call `select_website_template`:

- **Scroll-Driven Video Showcase** (e.g., product launch, motorcycle/car/hardware showcase, Shaastra-style scroll stops):
  - **Best fit**: **Standard Static** zero-framework HTML5/CSS/JS + H.264 `+faststart` video (`-g 24`), hosted free on Render Static / Cloudflare Pages / Vercel.
  - **Alternatives**: GSAP ScrollTrigger (free community), Lenis Smooth Scroll (MIT).
- **SaaS / Editorial / Anti-AI-Slop Landing**:
  - **Best fit**: **Standard Static** Astro or Cruip Open / Shadcn/ui + Tailwind v4. Crisp white/neutral canvas, 1px hairline borders, 1 accent color—no generic purple-pink gradients or emoji card grids.
- **3D Interactive / Touch-Reveal** (Igloo-style):
  - **Best fit**: **Free Dynamic** React Three Fiber / Three.js (MIT) or Codrops WebGL shader patterns with low-GPU/reduced-motion fallback.
- **E-Commerce / Configurator**:
  - **Best fit**: **Free Dynamic** (or static + localStorage for demo/concept) with live colorway photo switching, active swatch rings, and price/EMI calculator.

---

## 2. Inputs to Collect Before Generating Anything

1. **Product identity**: Product name, exact model/variant, and **2–4 real reference photos**.
2. **All delivery ratios UP FRONT**: Desktop hero (`16:9`), Mobile hero (`9:16`), Social (`9:16` / `1:1`).
3. **Fixed product facts** (must never drift): e.g., engine cylinder count (`single-cylinder`), tank/brand lettering (`GLAMOUR`), colorways list.
4. **Rules & budget**:
   - On-screen text in video? **Default: NO** (render all titles/specs in HTML/CSS overlays).
   - Watermarks acceptable? **Default: NO**.
   - Budget: Free-only or paid? Which accounts are available?

---

## 3. Pre-Flight Tool Economics & 1-Clip Test (Mandatory)

Call `tool_limits_lookup` **before** splitting or generating:
- Compute `jobs_possible_per_day = daily_free_credits / credits_per_job`. Never commit to a tool whose job cost exceeds daily free credits (e.g., PixVerse Video Expand ~96–108 credits/job vs 60/day free).
- Pick **one split grid** (e.g., `5s`) that fits the **strictest** tool in your pipeline; never change `8s -> 4s -> 5s` mid-way.
- **Run a 1-clip end-to-end test** (`generate -> download -> ffmpeg -> play on a real phone`) before batch generation to catch automated-browser download blockers or device-tied quotas early.
- **One tool per deliverable** where possible. Never mix clean `720x1280` clips with `480x854` watermarked clips, and never crop/cover watermarks.

---

## 4. Keyframe-First, Multi-Ratio Video Pipeline

> **Golden Rule:** *"Keyframes first, both ratios planned from shot 1; never generate video in 16:9 only and hope to crop or outpaint it to 9:16 later."*

1. **Plan Storyboard (`plan_promo_storyboard`)**: Define every shot's duration, camera move, product detail, HTML scroll-stop timestamp, and a shared **Consistency Sheet**.
2. **Generate Still Keyframes**: Generate one still per shot using the real product reference photos + fixed product facts.
3. **QA Keyframes First**: Check engine cylinder count, logos/lettering (fix or avoid close-ups of garbled generated text), and colorway accuracy before animating.
4. **Outpaint Stills to ALL Ratios**: Expand each approved still to **both `16:9` and `9:16`** (still-image expand—e.g., Google Flow / Nano Banana—is fast/free and consistent; video outpainting is expensive and capped at ~5s).
5. **Animate & Chain**: Animate each ratio with image-to-video using **one account/chat lineage**. Extract the **last frame** of clip `N` to seed the **first frame** of clip `N+1`.

---

## 5. Phone-Compatible `ffmpeg` Assembly (`build_ffmpeg_pipeline`)

- **Crossfade & Web Encode**: Always end every `filter_complex` with `format=yuv420p` (because `xfade` outputs `yuv444p`, which fails on many phones/browsers), and encode with `-c:v libx264 -profile:v main -g 24 -movflags +faststart`.
- **No-AI 9:16 Fallback**: If only a `16:9` video exists, use `blur_fill_916` (`scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=20` background + scaled `720:-2` foreground) or frame the `<video>` in a portrait upper-stage with `object-fit: contain`.
- **Probe Every Final File**: Run `ffprobe` (`probe_video`) and verify `pix_fmt: yuv420p`, `codec_name: h264`, and test playback on both desktop and mobile viewports.

---

## 6. Website Integration Anti-Mistake Checklist

- [ ] **Header & Video Z-Index**: Fixed header `z-index >= 85`; video layer `pointer-events: none` so clicks never hit the video.
- [ ] **Mobile Header**: Keep header visible; on `<= 960px` collapse secondary docks into a hamburger drawer (`>= 44px` tap targets).
- [ ] **Portrait Video Framing**: Use dual `<source media="(orientation: portrait)">` OR upper-stage `object-fit: contain` so side-on products and mechanical pop-outs never clip.
- [ ] **Single Source of Truth**: Derive all counters from `TOTAL = STOPS.length`.
- [ ] **Overlays & Anchors**: Active stop cards must paint at `opacity: 1`; add `scroll-margin-top` on anchored sections below fixed headers.
- [ ] **Configurator & Legal**: Update real product image + active ring on swatch/trim click; include a clear fan/concept disclaimer if not officially affiliated.

---

## 7. Hard Rules

- **Real-Product Photorealism**: For real-world products (vehicles, hardware, firearms, watches, electronics), **never** use SVG/canvas drawings or video-game/CGI-style renders. Source real verified photographs (Wikimedia Commons / manufacturer press / Unsplash) first; if generating with AI (`generate_native_ai_asset`), enforce DSLR studio photography cues and reject any game-asset or 3D-render output.
- **Never** add text overlays to video unless explicitly asked.
- **Never** remove, crop, or cover watermarks.
- **Never** subscribe, pay, or start a trial without the owner's explicit approval.
- **Never** split one continuous sequence across unrelated chats/accounts without last-frame chaining.
