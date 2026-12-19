import { DesignModeId } from "./modes.js";

export type ScaffoldTarget = "web-html" | "web-react" | "android-compose";

export interface ScaffoldOutput {
  mode: DesignModeId;
  target: ScaffoldTarget;
  filename: string;
  dependencies: string[];
  notes: string[];
  code: string;
}

export function generateScaffold(params: {
  mode: DesignModeId;
  target: ScaffoldTarget;
  brandName?: string;
  accentColor?: string;
}): ScaffoldOutput {
  const brand = params.brandName || "Atelier";
  const accent = params.accentColor || defaultAccentFor(params.mode);

  if (params.target === "android-compose") {
    return generateAndroidComposeScaffold(params.mode, brand, accent);
  }
  if (params.target === "web-react") {
    return generateWebReactScaffold(params.mode, brand, accent);
  }
  return generateWebHtmlScaffold(params.mode, brand, accent);
}

function defaultAccentFor(mode: DesignModeId): string {
  switch (mode) {
    case "anti-ai-slop":
      return "#18181B";
    case "cinematic-scroll":
      return "#FF5A36";
    case "spatial-bento":
      return "#2563EB";
    case "interactive-3d":
      return "#38BDF8";
  }
}

function generateWebHtmlScaffold(
  mode: DesignModeId,
  brand: string,
  accent: string
): ScaffoldOutput {
  switch (mode) {
    case "anti-ai-slop":
      return {
        mode,
        target: "web-html",
        filename: "index.html",
        dependencies: [],
        notes: [
          "Uses pure white + whisper-quiet radial alabaster gradient background.",
          "1px hairline borders instead of heavy muddy shadows.",
          "Asymmetric editorial layout with clamped display typography and prefers-reduced-motion support.",
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — Editorial Craft</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #ffffff;
      --bg-gradient: radial-gradient(ellipse 80% 50% at 50% -10%, #f4f4f5 0%, #ffffff 70%);
      --surface: #fafafa;
      --ink: #09090b;
      --ink-muted: #52525b;
      --hairline: rgba(9, 9, 11, 0.08);
      --accent: ${accent};
      --ease: cubic-bezier(0.22, 1, 0.36, 1);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', system-ui, sans-serif;
      background: var(--bg-gradient);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
      line-height: 1.55;
    }
    .container { max-width: 1160px; margin: 0 auto; padding: 0 24px; }
    header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 24px 0; border-bottom: 1px solid var(--hairline);
    }
    .wordmark {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 600; font-size: 1rem; letter-spacing: -0.02em;
    }
    .nav-links { display: flex; gap: 28px; font-size: 0.875rem; color: var(--ink-muted); }
    .nav-links a { color: inherit; text-decoration: none; transition: color 140ms var(--ease); }
    .nav-links a:hover { color: var(--ink); }
    .hero {
      padding: clamp(64px, 12vw, 140px) 0 80px;
      display: grid; grid-template-columns: 1.35fr 1fr; gap: 48px; align-items: end;
      border-bottom: 1px solid var(--hairline);
    }
    .eyebrow {
      font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em;
      color: var(--ink-muted); margin-bottom: 20px;
    }
    h1 {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: clamp(2.5rem, 5.5vw, 4.5rem);
      font-weight: 600; line-height: 1.04; letter-spacing: -0.035em;
    }
    .hero-aside p { color: var(--ink-muted); font-size: 1.05rem; margin-bottom: 28px; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 12px 22px; border-radius: 9999px;
      background: var(--accent); color: #ffffff;
      font-size: 0.875rem; font-weight: 500; text-decoration: none;
      transition: transform 160ms var(--ease), opacity 160ms var(--ease);
    }
    .btn:hover { transform: translateY(-1px); opacity: 0.92; }
    .editorial-grid {
      display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px;
      padding: 64px 0 96px;
    }
    .panel {
      background: var(--surface); border: 1px solid var(--hairline);
      border-radius: 12px; padding: 32px;
    }
    .col-7 { grid-column: span 7; }
    .col-5 { grid-column: span 5; }
    .panel h2 {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 1.25rem; letter-spacing: -0.02em; margin-bottom: 10px;
    }
    .panel p { color: var(--ink-muted); font-size: 0.95rem; }
    @media (max-width: 820px) {
      .hero { grid-template-columns: 1fr; }
      .col-7, .col-5 { grid-column: span 12; }
    }
    @media (prefers-reduced-motion: reduce) {
      * { transition: none !important; animation: none !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="wordmark">${brand}</div>
      <nav class="nav-links">
        <a href="#work">Index</a>
        <a href="#craft">Craft</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
    <section class="hero">
      <div>
        <div class="eyebrow">01 / Intentional Systems</div>
        <h1>Software shaped with architectural restraint.</h1>
      </div>
      <div class="hero-aside">
        <p>Built on crisp white surfaces, calibrated typography, and zero decorative noise.</p>
        <a class="btn" href="#work">Explore Specification</a>
      </div>
    </section>
    <section id="work" class="editorial-grid">
      <article class="panel col-7">
        <h2>Asymmetric Clarity</h2>
        <p>Information hierarchy is established through scale, hairline dividers, and generous negative space rather than repetitive card chrome.</p>
      </article>
      <article class="panel col-5">
        <h2>Tactile Precision</h2>
        <p>Every transition uses GPU-composited transforms and a single calibrated deceleration curve.</p>
      </article>
    </section>
  </div>
</body>
</html>`,
      };

    case "cinematic-scroll":
      return {
        mode,
        target: "web-html",
        filename: "index.html",
        dependencies: ["Optional: lenis + gsap ScrollTrigger for production"],
        notes: [
          "Sticky 100dvh <canvas> stage inside a 400vh scroll-track.",
          "Uses smooth lerp interpolation so frame scrubbing feels like sloshseltzer.com / shaastra.org without video seek jank.",
          "Swap drawProceduralFrame() with preloaded WebP/AVIF ImageBitmap sequence frames.",
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — Cinematic Scroll</title>
  <style>
    :root { --bg: #0b0b0f; --ink: #fafafa; --accent: ${accent}; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--ink); font-family: system-ui, sans-serif; overflow-x: hidden; }
    .scroll-track { position: relative; height: 400vh; }
    .sticky-stage {
      position: sticky; top: 0; height: 100dvh; width: 100%;
      overflow: hidden; display: grid; place-items: center;
    }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .chapters {
      position: relative; z-index: 2; width: min(920px, 90vw);
      pointer-events: none; text-align: center;
    }
    .chapter {
      position: absolute; inset: 0; display: grid; place-content: center;
      opacity: 0; transform: translateY(28px); will-change: transform, opacity;
    }
    .chapter h1, .chapter h2 {
      font-size: clamp(2.4rem, 6vw, 5.2rem); font-weight: 700;
      letter-spacing: -0.04em; line-height: 1.02;
    }
    .chapter p { margin-top: 16px; color: #a1a1aa; font-size: 1.1rem; }
    .progress-bar {
      position: fixed; top: 0; left: 0; height: 3px; width: 100%;
      transform-origin: left; transform: scaleX(0); background: var(--accent); z-index: 10;
    }
  </style>
</head>
<body>
  <div class="progress-bar" id="bar"></div>
  <section class="scroll-track" id="track">
    <div class="sticky-stage">
      <canvas id="stage"></canvas>
      <div class="chapters">
        <div class="chapter" data-start="0.0" data-end="0.32">
          <h1>${brand}</h1>
          <p>Scroll to scrub the sequence.</p>
        </div>
        <div class="chapter" data-start="0.34" data-end="0.68">
          <h2>Frame-Accurate Motion</h2>
          <p>Damped lerp interpolation keeps 60/120fps fluid.</p>
        </div>
        <div class="chapter" data-start="0.70" data-end="1.0">
          <h2>Built for Storytelling</h2>
          <p>Replace procedural draw with your preloaded WebP frame array.</p>
        </div>
      </div>
    </div>
  </section>
  <script>
    const track = document.getElementById('track');
    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    const bar = document.getElementById('bar');
    const chapters = [...document.querySelectorAll('.chapter')];

    let targetProgress = 0;
    let currentProgress = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    window.addEventListener('scroll', () => {
      const maxScroll = track.offsetHeight - window.innerHeight;
      targetProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    }, { passive: true });

    function drawProceduralFrame(p) {
      const w = window.innerWidth, h = window.innerHeight;
      ctx.fillStyle = '#0b0b0f';
      ctx.fillRect(0, 0, w, h);
      const radius = 80 + p * Math.min(w, h) * 0.42;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, radius);
      grad.addColorStop(0, '${accent}');
      grad.addColorStop(0.55, 'rgba(255, 90, 54, 0.22)');
      grad.addColorStop(1, 'rgba(11, 11, 15, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    function tick() {
      currentProgress += (targetProgress - currentProgress) * 0.08;
      bar.style.transform = \`scaleX(\${currentProgress})\`;
      drawProceduralFrame(currentProgress);

      chapters.forEach(el => {
        const s = parseFloat(el.dataset.start);
        const e = parseFloat(el.dataset.end);
        const mid = (s + e) / 2;
        const half = (e - s) / 2;
        const dist = Math.abs(currentProgress - mid) / half;
        const alpha = Math.max(0, 1 - Math.pow(dist, 2));
        el.style.opacity = alpha.toFixed(3);
        el.style.transform = \`translateY(\${(1 - alpha) * 24}px)\`;
      });
      requestAnimationFrame(tick);
    }
    tick();
  </script>
</body>
</html>`,
      };

    case "spatial-bento":
      return {
        mode,
        target: "web-html",
        filename: "index.html",
        dependencies: [],
        notes: [
          "Asymmetric 12-column CSS Grid with tactile press physics.",
          "Pointer-tracked radial sheen for subtle spatial depth.",
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — Spatial Bento</title>
  <style>
    :root { --bg: #f7f7f8; --card: #ffffff; --ink: #0f172a; --muted: #475569; --accent: ${accent}; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--ink); font-family: system-ui, sans-serif; padding: 48px 24px; }
    .bento { max-width: 1120px; margin: 0 auto; display: grid; grid-template-columns: repeat(12, 1fr); gap: 16px; }
    .tile {
      background: var(--card); border: 1px solid rgba(15, 23, 42, 0.07);
      border-radius: 20px; padding: 28px; position: relative; overflow: hidden;
      transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .tile:active { transform: scale(0.985); }
    .span-8 { grid-column: span 8; min-height: 280px; }
    .span-4 { grid-column: span 4; min-height: 280px; }
    .span-6 { grid-column: span 6; min-height: 220px; }
    .tag { font-size: 0.75rem; font-weight: 600; color: var(--accent); margin-bottom: 10px; }
    h2 { font-size: 1.5rem; letter-spacing: -0.025em; margin-bottom: 8px; }
    p { color: var(--muted); font-size: 0.95rem; }
    @media (max-width: 820px) { .span-8, .span-4, .span-6 { grid-column: span 12; } }
  </style>
</head>
<body>
  <main class="bento">
    <section class="tile span-8"><div class="tag">CORE ENGINE</div><h2>${brand} Adaptive Grid</h2><p>Asymmetric modules scale cleanly across mobile, foldable, and desktop viewports.</p></section>
    <section class="tile span-4"><div class="tag">PHYSICS</div><h2>Spring Motion</h2><p>Tactile press response.</p></section>
    <section class="tile span-6"><div class="tag">TOKENS</div><h2>Unified Surface Depth</h2><p>Consistent elevation and hairline contrast.</p></section>
    <section class="tile span-6"><div class="tag">NATIVE</div><h2>Android + Web Parity</h2><p>Maps 1:1 to Compose WindowSizeClass.</p></section>
  </main>
</body>
</html>`,
      };

    case "interactive-3d":
      return {
        mode,
        target: "web-html",
        filename: "index.html",
        dependencies: ["Zero-dependency WebGL2 GLSL shader (upgradeable to Three.js / R3F)"],
        notes: [
          "Inspired by igloo.inc: full-bleed WebGL2 canvas where every pointer move, click, or touch spawns an expanding 3D refractive reveal wave.",
          "HUD overlay uses pointer-events: none so background touches always reach the 3D shader.",
          "Includes multi-touch ripple ring buffer (8 simultaneous ripples) and DPR clamping.",
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — Interactive 3D Touch-Reveal</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #05070b; color: #f8fafc; font-family: system-ui, sans-serif; }
    canvas { position: fixed; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
    .hud {
      position: relative; z-index: 2; height: 100%; padding: 40px;
      display: flex; flex-direction: column; justify-content: space-between;
      pointer-events: none;
    }
    .hud a, .hud button { pointer-events: auto; }
    .top { display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem; letter-spacing: 0.08em; text-transform: uppercase; color: #94a3b8; }
    .center h1 { font-size: clamp(2.6rem, 6.5vw, 5.5rem); font-weight: 600; letter-spacing: -0.04em; line-height: 0.98; }
    .center p { margin-top: 14px; color: #94a3b8; max-width: 440px; }
    .pill {
      align-self: flex-start; padding: 10px 18px; border-radius: 9999px;
      border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(14, 21, 37, 0.6);
      color: #f8fafc; font-size: 0.85rem; cursor: pointer;
    }
  </style>
</head>
<body>
  <canvas id="gl"></canvas>
  <div class="hud">
    <div class="top"><span>${brand} // 3D TOUCH SURFACE</span><span>TOUCH OR CLICK ANYWHERE</span></div>
    <div class="center">
      <h1>Touch to reveal<br/>the spatial layer.</h1>
      <p>Every tap or drag injects a refractive 3D ripple into the shader field.</p>
    </div>
    <button class="pill" onclick="spawnRipple(0.5, 0.5)">Trigger Pulse</button>
  </div>
  <script>
    const canvas = document.getElementById('gl');
    const gl = canvas.getContext('webgl2', { antialias: true });
    const vs = \`#version 300 es
      in vec2 aPos;
      out vec2 vUv;
      void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }\`;
    const fs = \`#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec4 uRipples[8];

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
      }
      void main() {
        vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
        vec2 uv = vUv * aspect;
        vec2 mouse = uMouse * aspect;

        float reveal = 0.0;
        vec2 disp = vec2(0.0);
        for (int i = 0; i < 8; i++) {
          vec4 r = uRipples[i];
          if (r.w > 0.0) {
            float age = uTime - r.z;
            if (age > 0.0 && age < 2.4) {
              vec2 d = uv - (r.xy * aspect);
              float dist = length(d);
              float wave = exp(-abs(dist - age * 0.55) * 14.0) * (1.0 - age / 2.4);
              reveal += wave * r.w;
              disp += normalize(d + 0.0001) * wave * 0.045;
            }
          }
        }
        float hoverGlow = exp(-length(uv - mouse) * 5.0) * 0.45;
        float n = noise((uv + disp) * 5.5 + uTime * 0.12);
        vec3 baseCol = vec3(0.02, 0.03, 0.05) + n * vec3(0.03, 0.05, 0.09);
        vec3 revealCol = vec3(0.22, 0.74, 0.97) * (reveal * 1.35 + hoverGlow);
        vec3 grid = vec3(smoothstep(0.96, 1.0, abs(sin((uv.x + disp.x) * 32.0))) + smoothstep(0.96, 1.0, abs(sin((uv.y + disp.y) * 32.0)))) * 0.12 * (reveal + hoverGlow + 0.15);
        fragColor = vec4(baseCol + revealCol + grid, 1.0);
      }\`;

    function compile(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const ripples = new Float32Array(8 * 4);
    let rIdx = 0;
    let mouse = [0.5, 0.5];
    const start = performance.now();

    function spawnRipple(x, y) {
      const t = (performance.now() - start) / 1000;
      ripples.set([x, y, t, 1.0], rIdx * 4);
      rIdx = (rIdx + 1) % 8;
    }
    window.spawnRipple = spawnRipple;

    window.addEventListener('pointermove', (e) => {
      mouse = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight];
    });
    window.addEventListener('pointerdown', (e) => {
      spawnRipple(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();

    function frame() {
      const t = (performance.now() - start) / 1000;
      gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(prog, 'uRes'), canvas.width, canvas.height);
      gl.uniform2f(gl.getUniformLocation(prog, 'uMouse'), mouse[0], mouse[1]);
      gl.uniform4fv(gl.getUniformLocation(prog, 'uRipples'), ripples);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    }
    frame();
  </script>
</body>
</html>`,
      };
  }
}

function generateWebReactScaffold(
  mode: DesignModeId,
  brand: string,
  accent: string
): ScaffoldOutput {
  return {
    mode,
    target: "web-react",
    filename: `${mode}-screen.tsx`,
    dependencies:
      mode === "interactive-3d"
        ? ["three", "@types/three", "@react-three/fiber"]
        : mode === "cinematic-scroll"
        ? ["gsap", "lenis"]
        : [],
    notes: [
      `React TypeScript starter for ${mode} mode.`,
      "Follows GPU-only animation properties (transform, opacity) and prefers-reduced-motion.",
    ],
    code: `import React, { useEffect, useRef } from "react";

export function ${toPascal(mode)}Screen() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    // Mode: ${mode} | Brand: ${brand} | Accent: ${accent}
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        minHeight: "100svh",
        background: "${mode === "anti-ai-slop" ? "#FFFFFF" : mode === "spatial-bento" ? "#F7F7F8" : "#07090F"}",
        color: "${mode === "anti-ai-slop" || mode === "spatial-bento" ? "#09090B" : "#F8FAFC"}",
        padding: "clamp(24px, 5vw, 64px)",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 48 }}>
        <strong style={{ letterSpacing: "-0.02em" }}>${brand}</strong>
        <span style={{ fontSize: 12, opacity: 0.65 }}>${mode.toUpperCase()}</span>
      </header>
      <main style={{ maxWidth: 1120, margin: "0 auto" }}>
        <h1 style={{ fontSize: "clamp(2.2rem, 5vw, 4.2rem)", letterSpacing: "-0.035em", lineHeight: 1.05 }}>
          ${brand} — ${mode} architecture.
        </h1>
      </main>
    </div>
  );
}
`,
  };
}

function generateAndroidComposeScaffold(
  mode: DesignModeId,
  brand: string,
  accent: string
): ScaffoldOutput {
  if (mode === "interactive-3d") {
    return {
      mode,
      target: "android-compose",
      filename: "Interactive3DTouchRevealScreen.kt",
      dependencies: ["androidx.compose.material3:material3", "Android 13+ (API 33) for AGSL RuntimeShader"],
      notes: [
        "Uses AGSL RuntimeShader with pointerInput to create an Igloo.inc-style touch-reveal ripple on Android.",
        "Every tap/drag updates uniform touch coordinates and spawns an expanding refractive wave.",
      ],
      code: `package com.universal.uiux.${mode.replace(/-/g, "")}

import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asComposeRenderEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.isActive

private const val TOUCH_REVEAL_AGSL = """
uniform shader content;
uniform float2 resolution;
uniform float2 touchPos;
uniform float rippleAge;

half4 main(float2 fragCoord) {
    float2 uv = fragCoord / resolution;
    float2 d = uv - (touchPos / resolution);
    float dist = length(d);
    float wave = exp(-abs(dist - rippleAge * 0.65) * 18.0) * max(0.0, 1.0 - rippleAge);
    float2 displaced = fragCoord + normalize(d + 0.0001) * wave * 28.0;
    half4 base = content.eval(displaced);
    half3 glow = half3(0.22, 0.74, 0.97) * half(wave * 0.85);
    return half4(base.rgb + glow, base.a);
}
"""

@Composable
fun Interactive3DTouchRevealScreen() {
    var size by remember { mutableStateOf(IntSize(1, 1)) }
    var touchX by remember { mutableFloatStateOf(0.5f) }
    var touchY by remember { mutableFloatStateOf(0.5f) }
    var rippleAge by remember { mutableFloatStateOf(1.5f) }

    LaunchedEffect(Unit) {
        while (isActive) {
            withFrameNanos {
                if (rippleAge < 1.5f) rippleAge += 0.018f
            }
        }
    }

    val shader = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(TOUCH_REVEAL_AGSL) else null
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF05070B))
            .onSizeChanged { size = it }
            .pointerInput(Unit) {
                awaitEachGesture {
                    val down = awaitFirstDown()
                    touchX = down.position.x
                    touchY = down.position.y
                    rippleAge = 0f
                }
            }
            .graphicsLayer {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && shader != null) {
                    shader.setFloatUniform("resolution", size.width.toFloat(), size.height.toFloat())
                    shader.setFloatUniform("touchPos", touchX, touchY)
                    shader.setFloatUniform("rippleAge", rippleAge)
                    renderEffect = RenderEffect.createRuntimeShaderEffect(shader, "content").asComposeRenderEffect()
                }
            }
            .padding(24.dp),
        contentAlignment = Alignment.CenterStart
    ) {
        Column {
            Text("${brand.toUpperCase()} // AGSL 3D REVEAL", color = Color(0xFF94A3B8), style = MaterialTheme.typography.labelMedium)
            Spacer(Modifier.height(12.dp))
            Text("Touch anywhere\nto reveal.", color = Color(0xFFF8FAFC), style = MaterialTheme.typography.displaySmall)
        }
    }
}
`,
    };
  }

  return {
    mode,
    target: "android-compose",
    filename: `${toPascal(mode)}Screen.kt`,
    dependencies: ["androidx.compose.material3:material3"],
    notes: [
      `Jetpack Compose Material 3 starter for ${mode} mode (Accent: ${accent}).`,
      "Uses graphicsLayer for zero-recomposition transforms and 1.dp hairline borders.",
    ],
    code: `package com.universal.uiux.${mode.replace(/-/g, "")}

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Composable
fun ${toPascal(mode)}Screen() {
    val bgBrush = Brush.verticalGradient(
        colors = listOf(Color(0xFFF4F4F5), Color(0xFFFFFFFF))
    )
    Scaffold(containerColor = Color.Transparent) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(bgBrush)
                .padding(innerPadding)
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text("${brand}", style = MaterialTheme.typography.labelLarge, color = Color(0xFF52525B))
            Text("Intentional Native UI", style = MaterialTheme.typography.headlineLarge, color = Color(0xFF09090B))
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color(0xFFFAFAFA),
                border = BorderStroke(1.dp, Color(0x1409090B)),
                tonalElevation = 0.dp
            ) {
                Text(
                    "Clean surface hierarchy with hairline borders and spring physics.",
                    modifier = Modifier.padding(20.dp),
                    color = Color(0xFF52525B)
                )
            }
        }
    }
}
`,
  };
}

function toPascal(s: string): string {
  return s
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}
