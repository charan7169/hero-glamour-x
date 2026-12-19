# Universal UI/UX Design MCP (`universal-uiux-mcp`)

A universal Model Context Protocol (MCP) server for designing and auditing **Web** and **Android** UI/UX across 4 distinct modes:

1. **`anti-ai-slop`** — Ultra-premium editorial & architectural minimalism with crisp white (`#FFFFFF`) or subtle radial alabaster gradients, 1px hairline borders, tight display typography, and strict Anti-AI-Slop guardrails.
2. **`cinematic-scroll`** — Scroll-driven storytelling with sticky `100dvh` `<canvas>` frame-sequence scrubbing, smooth lerp damping, and kinetic typography (inspired by `sloshseltzer.com` & `shaastra.org`), plus Jetpack Compose scroll-linked `graphicsLayer` patterns.
3. **`spatial-bento`** — Modular asymmetric Bento grids and adaptive native layouts (`WindowSizeClass`, spring physics) for Web & Android.
4. **`interactive-3d`** — Real-time 3D WebGL2 / GLSL (Web) and AGSL `RuntimeShader` (Android 13+) touch-responsive backgrounds where every touch, click, or drag reveals and ripples the scene (inspired by `igloo.inc`).

## Tools Provided
- `list_design_modes` — Lists all 4 modes, references, and surface DNA.
- `get_design_system` — Generates complete color, typography, spacing, motion, and anti-pattern specs for Web, Android, or both.
- `generate_ui_scaffold` — Outputs starter code for `web-html`, `web-react`, or `android-compose`.
- `audit_ui_code` — Audits Web or Android UI code against Anti-AI-Slop rules and mode-specific performance checks.
- `generate_native_ai_asset` — Generates art-directed visuals using **Pixazo Free Tier API** (`flux-1-schnell` → `sdxl-turbo` → `sd-1-5` automatic fallback) and returns native Web & Android blending code.
- `blend_ai_asset` — Generates radial edge-feathering + `mix-blend-mode` / Compose `BlendMode.DstIn` wrappers so AI visuals blend natively into the UI.

## Build
```bash
npm install
npm run build
```

## Connect to Any MCP Client
Add to your MCP config (e.g. `mcp_config.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "universal-uiux": {
      "command": "node",
      "args": ["c:/Users/svcha/Desktop/MCP FOR UI UX/dist/index.js"],
      "env": {
        "PIXAZO_API_KEY": "YOUR_PIXAZO_API_KEY"
      }
    }
  }
}
```
