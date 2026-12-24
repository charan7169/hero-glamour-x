/**
 * KHEMET — Unified Native WebGL GLSL Shader Engine
 *
 * Single GPU-rendered canvas (NO separate DOM image layers, NO blocky Canvas2D squares):
 *  - Full-resolution textures rendered pixel-perfect when settled
 *  - Multi-octave curl/spiral SAND TORNADO GLSL morph between scenes with molten-gold erosion edges
 *  - Interactive CLICK & DRAG GPU pixel disintegration & swirl distortion (with chromatic split)
 *  - Hover heat-shimmer & subtle camera parallax
 *  - Cinematic post-processing: volumetric amber light glow, subtle lens aberration, 35mm grain
 *  - 8,000 GPU gl.POINTS micro-sand grains synthesized in the same WebGL pass
 */
(function () {
  const canvas = document.getElementById("sand-world-canvas");
  if (!canvas) return;

  const gl = canvas.getContext("webgl", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  if (!gl) {
    console.warn("WebGL unavailable.");
    return;
  }

  const isPortraitMobile = () => window.innerWidth <= 768 && window.innerHeight > window.innerWidth;
  const DESKTOP_URLS = [
    "assets/images/01-opening-gateway-16x9.jpg",
    "assets/images/02-pyramids-eclipse-16x9.jpg",
    "assets/images/03-pharaoh-throne-16x9.jpg",
    "assets/images/04-civilian-market-16x9.jpg",
  ];
  const VIDEO_URLS = [
    "assets/videos/ch01_ai.mp4",
    "assets/videos/ch02_ai.mp4",
    "assets/videos/ch03_ai.mp4",
    "assets/videos/ch04_ai.mp4",
  ];
  const MOBILE_URLS = [
    "assets/images/05-sacred-portal-mobile-9x16.jpg",
    "assets/images/02-pyramids-eclipse-16x9.jpg",
    "assets/images/03-pharaoh-throne-16x9.jpg",
    "assets/images/04-civilian-market-16x9.jpg",
  ];

  // =========================================================
  // 1. FULLSCREEN SHADER PROGRAM (Unified World + Sand Morph)
  // =========================================================
  const QUAD_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      vUv.y = 1.0 - vUv.y;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const QUAD_FS = `
    precision highp float;
    varying vec2 vUv;

    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform vec2 uRes;
    uniform vec2 uTexSizeA;
    uniform vec2 uTexSizeB;
    uniform float uTime;
    uniform float uProgress;      // 0.0 = TexA, 1.0 = TexB (sand tornado morph)
    uniform vec2 uMouse;          // 0..1 normalized
    uniform vec2 uMouseVel;       // smoothed drag velocity
    uniform float uDrag;          // 0..1 click+drag intensity
    uniform float uHover;         // 0..1 hover presence
    uniform float uZoom;          // subtle breath/dolly

    // Fast hash & value noise
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += amp * noise(p);
        p = rot * p * 2.03;
        amp *= 0.5;
      }
      return v;
    }

    vec2 coverUv(vec2 uv, vec2 res, vec2 texSize) {
      float rs = res.x / max(res.y, 1.0);
      float rt = texSize.x / max(texSize.y, 1.0);
      vec2 outUv = uv;
      if (rs > rt) {
        float scale = rt / rs;
        outUv.y = (uv.y - 0.5) * scale + 0.5;
      } else {
        float scale = rs / rt;
        outUv.x = (uv.x - 0.5) * scale + 0.5;
      }
      return outUv;
    }

    void main() {
      vec2 res = uRes;
      float aspect = res.x / max(res.y, 1.0);

      // Subtle camera parallax & living breath dolly
      vec2 par = (uMouse - 0.5) * 0.018;
      vec2 baseUv = (vUv - 0.5) / uZoom + 0.5 - par;

      // Tornado transition envelope (peaks at 1.0 mid-morph)
      float morph = clamp(uProgress, 0.0, 1.0);
      float swirlEnv = sin(morph * 3.14159265);

      // Aspect-corrected vector from center for spiral tornado
      vec2 centered = baseUv - 0.5;
      centered.x *= aspect;
      float r = length(centered);
      float angle = swirlEnv * (2.6 - r * 1.4) + sin(uTime * 3.5 + r * 8.0) * swirlEnv * 0.14;
      float cs = cos(angle);
      float sn = sin(angle);
      vec2 spun = mat2(cs, -sn, sn, cs) * centered;
      spun.x /= aspect;

      // Multi-octave curl sand noise field
      float fineSand = hash(vUv * res * 0.65 + uTime * 24.0);
      vec2 nUv = vec2(baseUv.x * aspect, baseUv.y);
      float n1 = fbm(nUv * 4.2 + vec2(uTime * 0.25, -uTime * 0.18));
      float n2 = fbm(nUv * 9.5 + vec2(-uTime * 0.4, n1 * 1.8));
      vec2 sandDisp = vec2(n1 - 0.5, n2 - 0.5) * 0.16 * swirlEnv;
      vec2 microGrain = (vec2(fineSand, hash(vUv * res * 0.7 - uTime * 19.0)) - 0.5) * 0.032 * swirlEnv;

      // Interactive cursor drag: rip & liquefy the Pharaoh / Pyramid / Gateway into sand!
      vec2 mVec = baseUv - uMouse;
      mVec.x *= aspect;
      float mDist = length(mVec);
      float dragMask = exp(-mDist * mDist * (uDrag > 0.05 ? 16.0 : 38.0));
      float hoverMask = exp(-mDist * mDist * 28.0) * uHover * 0.004;

      float tearAmt = uDrag * dragMask;
      vec2 dragSpiral = vec2(-mVec.y, mVec.x) * tearAmt * 0.42;
      vec2 dragCarry = -uMouseVel * tearAmt * 1.4;
      vec2 dragDust = (vec2(fineSand, hash(vUv * res * 0.9 + uTime * 31.0)) - 0.5) * tearAmt * 0.068;
      vec2 hoverRipple = normalize(mVec + 0.0001) * sin(mDist * 45.0 - uTime * 6.0) * hoverMask;

      vec2 finalDispA = (spun + 0.5 - baseUv) * swirlEnv * 0.85 + sandDisp + microGrain + dragSpiral + dragCarry + dragDust + hoverRipple;
      vec2 finalDispB = (spun + 0.5 - baseUv) * (-swirlEnv * 0.85) - sandDisp + microGrain + dragSpiral + dragCarry + dragDust + hoverRipple;

      vec2 uvA = coverUv(clamp(baseUv + finalDispA, 0.001, 0.999), res, uTexSizeA);
      vec2 uvB = coverUv(clamp(baseUv + finalDispB, 0.001, 0.999), res, uTexSizeB);

      // Subtle chromatic aberration along tornado & drag tear
      float ca = (swirlEnv * 0.0085 + tearAmt * 0.011 + r * 0.0018);
      vec2 caDir = normalize(centered + 0.0001) * ca;

      vec3 colA = vec3(
        texture2D(uTexA, clamp(uvA + caDir, 0.001, 0.999)).r,
        texture2D(uTexA, uvA).g,
        texture2D(uTexA, clamp(uvA - caDir, 0.001, 0.999)).b
      );
      vec3 colB = vec3(
        texture2D(uTexB, clamp(uvB + caDir, 0.001, 0.999)).r,
        texture2D(uTexB, uvB).g,
        texture2D(uTexB, clamp(uvB - caDir, 0.001, 0.999)).b
      );

      // Organic erosion mask so Scene A dissolves as fine sand into Scene B
      float erode = n1 * 0.65 + n2 * 0.25 + fineSand * 0.1;
      float edgeWidth = 0.22;
      float tEdge = smoothstep(morph - edgeWidth, morph + edgeWidth, erode);
      vec3 color = mix(colB, colA, tEdge);

      // Molten gold sand glow right along the erosion seam & active drag tear
      float seamGlow = (1.0 - abs(tEdge - 0.5) * 2.0) * swirlEnv;
      float goldSpark = pow(fineSand, 3.0) * (seamGlow * 1.4 + tearAmt * 2.2);
      vec3 goldCol = vec3(0.98, 0.78, 0.40);
      color += goldCol * (seamGlow * 0.38 + tearAmt * 0.26 + goldSpark * 0.65);

      // Atmospheric volumetric center bloom + cinematic vignette
      float bloom = exp(-r * r * 2.6) * (0.10 + swirlEnv * 0.18);
      color += vec3(0.95, 0.72, 0.34) * bloom;

      float vig = smoothstep(1.18, 0.32, r);
      color *= mix(0.42, 1.0, vig);

      // Delicate 35mm film grain (zero digital flatness)
      float grain = (hash(vUv * res + fract(uTime * 13.7)) - 0.5) * 0.045;
      color += grain;

      // Subtle warm cinematic contrast curve
      color = clamp(pow(max(color, vec3(0.0)), vec3(0.96)) * 1.03, 0.0, 1.0);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  // =========================================================
  // 2. GPU POINT-SPRITE MICRO-SAND PARTICLES (6,000+ grains)
  // =========================================================
  const PTS_VS = `
    attribute vec3 aSeed;   // x: baseX, y: baseY, z: phase
    attribute float aSpeed;
    uniform float uTime;
    uniform float uSwirl;
    uniform vec2 uMouse;
    uniform float uDrag;
    uniform vec2 uRes;
    varying float vAlpha;
    varying float vSpark;

    void main() {
      float t = uTime * (0.45 + aSpeed * 0.85) + aSeed.z * 6.2831;
      vec2 p = aSeed.xy;

      // Gentle ambient desert drift
      p.x = mod(p.x + t * 0.08 + 1.0, 2.0) - 1.0;
      p.y += sin(t * 1.2 + aSeed.z * 12.0) * 0.06;

      // Tornado spiral pull during chamber transition
      float ang = uSwirl * (2.8 + aSeed.z * 2.2) + sin(t) * 0.25 * uSwirl;
      float cs = cos(ang);
      float sn = sin(ang);
      p = mix(p, mat2(cs, -sn, sn, cs) * p * (0.72 + 0.35 * sin(t)), uSwirl * 0.9);

      // Drag cursor vortex pull
      vec2 mNdc = vec2(uMouse.x * 2.0 - 1.0, -(uMouse.y * 2.0 - 1.0));
      vec2 dm = p - mNdc;
      float dist = length(dm);
      float pull = exp(-dist * dist * 9.0) * uDrag;
      p += vec2(-dm.y, dm.x) * pull * 0.38;

      gl_Position = vec4(p, 0.0, 1.0);
      float baseSize = (1.2 + aSeed.z * 2.0) * (1.0 + uSwirl * 0.75 + pull * 1.2);
      gl_PointSize = baseSize;
      vAlpha = (0.28 + 0.45 * aSeed.z) * (0.65 + uSwirl * 0.8 + pull * 0.9);
      vSpark = clamp(uSwirl + pull + 0.25 * sin(t * 4.0), 0.0, 1.0);
    }
  `;

  const PTS_FS = `
    precision mediump float;
    varying float vAlpha;
    varying float vSpark;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.05, d);
      vec3 col = mix(vec3(0.84, 0.62, 0.30), vec3(1.0, 0.92, 0.68), vSpark);
      gl_FragColor = vec4(col, soft * vAlpha);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  function makeProgram(vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  const quadProg = makeProgram(QUAD_VS, QUAD_FS);
  const ptsProg = makeProgram(PTS_VS, PTS_FS);

  // Fullscreen quad geometry
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // 5,000 tiny GPU micro-sand dust grains
  const PARTICLE_COUNT = isPortraitMobile() ? 2200 : 5200;
  const seedData = new Float32Array(PARTICLE_COUNT * 3);
  const speedData = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    seedData[i * 3] = Math.random() * 2 - 1;
    seedData[i * 3 + 1] = Math.random() * 2 - 1;
    seedData[i * 3 + 2] = Math.random();
    speedData[i] = Math.random();
  }
  const seedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seedData, gl.STATIC_DRAW);

  const speedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, speedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, speedData, gl.STATIC_DRAW);

  // Uniform lookups
  const u = {
    texA: gl.getUniformLocation(quadProg, "uTexA"),
    texB: gl.getUniformLocation(quadProg, "uTexB"),
    res: gl.getUniformLocation(quadProg, "uRes"),
    texSizeA: gl.getUniformLocation(quadProg, "uTexSizeA"),
    texSizeB: gl.getUniformLocation(quadProg, "uTexSizeB"),
    time: gl.getUniformLocation(quadProg, "uTime"),
    progress: gl.getUniformLocation(quadProg, "uProgress"),
    mouse: gl.getUniformLocation(quadProg, "uMouse"),
    mouseVel: gl.getUniformLocation(quadProg, "uMouseVel"),
    drag: gl.getUniformLocation(quadProg, "uDrag"),
    hover: gl.getUniformLocation(quadProg, "uHover"),
    zoom: gl.getUniformLocation(quadProg, "uZoom"),
  };

  const pu = {
    time: gl.getUniformLocation(ptsProg, "uTime"),
    swirl: gl.getUniformLocation(ptsProg, "uSwirl"),
    mouse: gl.getUniformLocation(ptsProg, "uMouse"),
    drag: gl.getUniformLocation(ptsProg, "uDrag"),
    res: gl.getUniformLocation(ptsProg, "uRes"),
  };

  // Fallback 1x1 dark texture before images load
  function createPlaceholderTex() {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 7, 10, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return { tex, w: 1, h: 1 };
  }

  const textures = DESKTOP_URLS.map(() => createPlaceholderTex());
  const videos = [];

  function loadTextures() {
    const urls = isPortraitMobile() ? MOBILE_URLS : DESKTOP_URLS;
    urls.forEach((url, idx) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        textures[idx] = { tex, w: img.naturalWidth, h: img.naturalHeight, video: null };
      };
      img.src = url;
    });

    // Attach live looping H.264 MP4 video streams directly as GPU shader textures!
    VIDEO_URLS.forEach((vUrl, idx) => {
      const vid = document.createElement("video");
      vid.src = vUrl;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = "auto";
      vid.crossOrigin = "anonymous";
      vid.addEventListener("canplay", () => {
        vid.play().catch(() => {});
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        textures[idx] = { tex, w: vid.videoWidth || 1280, h: vid.videoHeight || 720, video: vid };
      }, { once: true });
      videos[idx] = vid;
    });
  }

  function uploadVideoFrame(entry) {
    if (entry && entry.video && entry.video.readyState >= 2) {
      gl.bindTexture(gl.TEXTURE_2D, entry.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, entry.video);
      entry.w = entry.video.videoWidth || entry.w;
      entry.h = entry.video.videoHeight || entry.h;
    }
  }

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = 1;
  let height = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // Transition & interactive pointer state
  let fromIdx = 0;
  let toIdx = 0;
  let morph = 1.0; // 1.0 = settled on toIdx
  let isMorphing = false;
  let morphStart = 0;
  const MORPH_MS = 820; // crisp, cinematic sand-tornado transition

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0, down: false, drag: 0, hover: 0, inside: false };

  function render(nowMs) {
    const t = nowMs * 0.001;

    // Smooth inertia on mouse & drag
    const prevX = mouse.x;
    const prevY = mouse.y;
    mouse.x += (mouse.tx - mouse.x) * 0.12;
    mouse.y += (mouse.ty - mouse.y) * 0.12;
    mouse.vx = (mouse.vx + (mouse.x - prevX)) * 0.72;
    mouse.vy = (mouse.vy + (mouse.y - prevY)) * 0.72;
    mouse.drag += ((mouse.down ? 1.0 : 0.0) - mouse.drag) * (mouse.down ? 0.18 : 0.065);
    mouse.hover += ((mouse.inside ? 1.0 : 0.0) - mouse.hover) * 0.08;

    // Smooth eased tornado morph
    if (isMorphing) {
      const p = Math.min(1, (nowMs - morphStart) / MORPH_MS);
      morph = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (p >= 1) {
        isMorphing = false;
        fromIdx = toIdx;
        morph = 1.0;
      }
    }

    const swirlEnv = isMorphing ? Math.sin(morph * Math.PI) : 0.0;
    const zoom = 1.015 + Math.sin(t * 0.35) * 0.012 + swirlEnv * 0.03;

    // --- Pass 1: Unified GPU Shader World ---
    gl.disable(gl.BLEND);
    gl.useProgram(quadProg);

    const texA = textures[fromIdx];
    const texB = textures[toIdx];
    uploadVideoFrame(texA);
    if (toIdx !== fromIdx) uploadVideoFrame(texB);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texA.tex);
    gl.uniform1i(u.texA, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texB.tex);
    gl.uniform1i(u.texB, 1);

    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.texSizeA, texA.w, texA.h);
    gl.uniform2f(u.texSizeB, texB.w, texB.h);
    gl.uniform1f(u.time, t);
    gl.uniform1f(u.progress, morph);
    gl.uniform2f(u.mouse, mouse.x, mouse.y);
    gl.uniform2f(u.mouseVel, mouse.vx, mouse.vy);
    gl.uniform1f(u.drag, mouse.drag);
    gl.uniform1f(u.hover, mouse.hover);
    gl.uniform1f(u.zoom, zoom);

    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    const aPos = gl.getAttribLocation(quadProg, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // --- Pass 2: Additive GPU Micro-Sand Point Sprites ---
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(ptsProg);

    gl.uniform1f(pu.time, t);
    gl.uniform1f(pu.swirl, swirlEnv);
    gl.uniform2f(pu.mouse, mouse.x, mouse.y);
    gl.uniform1f(pu.drag, mouse.drag);
    gl.uniform2f(pu.res, canvas.width, canvas.height);

    const aSeed = gl.getAttribLocation(ptsProg, "aSeed");
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 3, gl.FLOAT, false, 0, 0);

    const aSpeed = gl.getAttribLocation(ptsProg, "aSpeed");
    gl.bindBuffer(gl.ARRAY_BUFFER, speedBuf);
    gl.enableVertexAttribArray(aSpeed);
    gl.vertexAttribPointer(aSpeed, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);

    requestAnimationFrame(render);
  }

  window.addEventListener("pointermove", (e) => {
    mouse.tx = e.clientX / Math.max(1, width);
    mouse.ty = e.clientY / Math.max(1, height);
    mouse.inside = true;
  });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, .info-drawer")) return;
    mouse.down = true;
    mouse.tx = e.clientX / Math.max(1, width);
    mouse.ty = e.clientY / Math.max(1, height);
    mouse.inside = true;
  });
  window.addEventListener("pointerup", () => { mouse.down = false; });
  window.addEventListener("pointercancel", () => { mouse.down = false; });
  window.addEventListener("pointerleave", () => { mouse.inside = false; mouse.down = false; });
  window.addEventListener("resize", resize);

  window.KhemetWorld = {
    setProgress(val) {
      const next = Math.max(0, Math.min(3, Math.round(val)));
      if (next === toIdx) return;
      fromIdx = toIdx;
      toIdx = next;
      morph = 0.0;
      isMorphing = true;
      morphStart = performance.now();
    },
    getTargetProgress() { return toIdx; },
    getCurrentProgress() { return toIdx; },
  };

  resize();
  loadTextures();
  requestAnimationFrame(render);
})();
