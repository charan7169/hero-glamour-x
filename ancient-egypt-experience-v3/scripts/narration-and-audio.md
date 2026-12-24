# KHEMET — Narration Script, Sound Design & HTML Overlay Copy

> **Rule:** Keep all narration, titles, and captions **outside** the generated video frames. Render titles as crisp HTML/CSS overlays synced to scroll stops, and play voiceover + ambient audio as separate Web Audio / `<audio>` layers with a user-controlled mute toggle.

---

## 1. Ambient Audio Bed Architecture (Web Audio API / Looping Stems)

| Layer | File Path (Target) | Volume | Loop / Trigger | Description |
| :--- | :--- | :---: | :--- | :--- |
| **Bed A: Desert Night Wind** | `assets/audio/bed_desert_wind.mp3` | 0.22 | Continuous loop | Low-pass filtered sub-wind across limestone canyons with subtle stereo pan. |
| **Bed B: Deep Temple Drone** | `assets/audio/bed_temple_drone.mp3` | 0.28 | Continuous loop | Warm D1/A1 bowed bronze & cello drone echoing inside a cavern. |
| **SFX 01: Opening Stone Seal** | `assets/audio/sfx_gateway_open.mp3` | 0.65 | Scroll 0%–24% | Sub-bass tectonic rumble + grinding basalt slab + reverberant gold chime burst. |
| **SFX 02: Eclipse War Horn** | `assets/audio/sfx_bronze_horn.mp3` | 0.45 | Scroll 24%–48% | Distant ancient bronze trumpet swell synced to the solar eclipse reveal. |
| **SFX 03: Fire Brazier & Sistrum** | `assets/audio/sfx_throne_chamber.mp3` | 0.35 | Scroll 48%–74% | Crisp metallic sistrum rattle + deep ceremonial drum hit + crackling torches. |
| **SFX 04: Nile Market Ambience** | `assets/audio/sfx_market_dusk.mp3` | 0.30 | Scroll 74%–100% | Soft lapping canal water, distant oud melody, gentle murmur of civilian voices. |

---

## 2. Voiceover Script (Deep, Calm, Mythic Narrator — ~24 seconds total)

- **Beat 1 (0.0s – 5.5s | Scroll 0%–24% — The Opening Gateway):**
  > *"Before kingdoms had names, the stone remembered. Tonight, the first seal yields to the light beneath the earth."*

- **Beat 2 (5.5s – 11.5s | Scroll 24%–48% — City of the Eclipse Pyramids):**
  > *"When sun surrenders to shadow, gold wakes inside the limestone—and every lantern along the Nile burns like a fallen star."*

- **Beat 3 (11.5s – 17.5s | Scroll 48%–74% — Court of the Living Pharaoh):**
  > *"A throne is not carved from basalt alone. It is bound by oath, by dust, and by the eyes of those who guard the horizon."*

- **Beat 4 (17.5s – 24.0s | Scroll 74%–100% — Voices of the Nile Civilians):**
  > *"Walk among the builders, the weavers, and the keepers of memory. The gateway is open. Enter Khemet."*

---

## 3. Free / Local TTS & Audio Generation Options

1. **Free Voiceover (Edge TTS CLI — zero cost, natural cinematic voice):**
   ```powershell
   pip install edge-tts
   edge-tts --voice en-GB-RyanNeural --rate=-12% --pitch=-6Hz --text "Before kingdoms had names, the stone remembered..." --write-media assets/audio/vo_beat1.mp3
   ```
2. **Ambient / SFX Synthesis (Zero-cost fallback with `ffmpeg`):**
   Use the drone/wind generators or source royalty-free CC0 stems from Freesound.org / Pixabay Audio into `assets/audio/`.
3. **Krea Audio MCP (`generate_audio`):**
   Once Krea API credits are topped up (`api_balance_usd > 0`), you can call `krea-ai:generate_audio` directly from Antigravity to produce bespoke mythic orchestral beds and SFX stems.

---

## 4. HTML/CSS Scroll-Stop Overlay Copy (Zero Burned-In Text)

- **Header Brand:** `KHEMET` | Nav: `Gateways` · `Pyramids` · `Pharaoh` · `Citizens` · `Audio`
- **Hero CTA:** `Enter the Threshold`
- **Stop 01:** `THE FIRST SEAL BREAKS` — *Beneath a silver-gold moon, the basalt pylon parts for the living.*
- **Stop 02:** `WHEN SUN MEETS SHADOW` — *Gold-veined limestone rises above a million oil lamps along the Nile.*
- **Stop 03:** `SOVEREIGN OF TWO LANDS` — *Forged in basalt, lapis, and memory inside the hypostyle sanctuary.*
- **Stop 04:** `HEARTBEAT OF KHEMET` — *Lantern barges, woven linen, spice smoke, and whispered prayers at dusk.*
