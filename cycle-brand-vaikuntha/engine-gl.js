/**
 * Cycle Brand — Vaikuntha Dwara GLSL Frame-Injection Engine
 * Inspired by igloo.inc tactile shaders & Cosmos.so spatial transitions.
 */
(function () {
  window.VaikunthaGL = function createEngine(images, options) {
    const canvas = document.getElementById("gl-canvas");
    const emberCanvas = document.getElementById("ember-canvas");
    const fallbackStage = document.getElementById("fallback-stage");
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Setup floating golden incense embers & lotus petals canvas
    const eCtx = emberCanvas ? emberCanvas.getContext("2d") : null;
    const embers = [];
    const EMBER_COUNT = prefersReduced ? 12 : 46;
    for (let i = 0; i < EMBER_COUNT; i++) {
      embers.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.00018,
        vy: -(0.00022 + Math.random() * 0.00052),
        a: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }

    function resizeEmbers() {
      if (!emberCanvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      emberCanvas.width = Math.floor(window.innerWidth * dpr);
      emberCanvas.height = Math.floor(window.innerHeight * dpr);
      if (eCtx) eCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawEmbers(time, intensity, scrollVel) {
      if (!eCtx || !emberCanvas) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      eCtx.clearRect(0, 0, w, h);

      for (let i = 0; i < embers.length; i++) {
        const p = embers[i];
        p.x += p.vx + Math.sin(time * 0.8 + p.phase) * 0.00012;
        p.y += p.vy * (1 + intensity * 1.4) - scrollVel * 0.0008;
        if (p.y < -0.04) { p.y = 1.04; p.x = Math.random(); }
        if (p.y > 1.06) { p.y = -0.02; }
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.04) p.x = -0.04;

        const px = p.x * w;
        const py = p.y * h;
        const twinkle = 0.65 + 0.35 * Math.sin(time * 2.4 + p.phase);
        const alpha = p.a * twinkle * (0.45 + intensity * 0.8);

        const grad = eCtx.createRadialGradient(px, py, 0, px, py, p.r * 3.8);
        grad.addColorStop(0, `rgba(255, 236, 186, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.4, `rgba(201, 154, 78, ${(alpha * 0.48).toFixed(3)})`);
        grad.addColorStop(1, "rgba(201, 154, 78, 0)");
        eCtx.fillStyle = grad;
        eCtx.beginPath();
        eCtx.arc(px, py, p.r * 3.8, 0, Math.PI * 2);
        eCtx.fill();
      }
    }

    // 2. Initialize WebGL context with DPR clamp
    const gl = canvas
      ? canvas.getContext("webgl", {
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        })
      : null;

    // Fallback path if WebGL is unavailable
    if (!gl) {
      if (fallbackStage) {
        fallbackStage.hidden = false;
        const layers = images.map((src) => {
          const el = document.createElement("div");
          el.className = "fallback-layer";
          el.style.backgroundImage = `url("${src}")`;
          fallbackStage.appendChild(el);
          return el;
        });
        resizeEmbers();
        window.addEventListener("resize", resizeEmbers);
        return {
          render(frameFloat, time, bloom, scrollVel) {
            const idxA = Math.max(0, Math.min(images.length - 1, Math.floor(frameFloat)));
            const idxB = Math.min(images.length - 1, idxA + 1);
            const frac = frameFloat - idxA;
            layers.forEach((el, i) => {
              if (i === idxA) {
                el.style.opacity = String(1 - frac);
                el.style.transform = `scale(${1.02 + frac * 0.06})`;
              } else if (i === idxB) {
                el.style.opacity = String(frac);
                el.style.transform = `scale(${1.08 - frac * 0.04})`;
              } else {
                el.style.opacity = "0";
              }
            });
            drawEmbers(time, bloom, scrollVel);
          },
          setPointer() {},
          destroy() {},
        };
      }
    }

    const VS = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        vUv.y = 1.0 - vUv.y;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const FS = `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTexA, uTexB;
      uniform vec2 uRes, uSizeA, uSizeB, uMouse, uVel;
      uniform float uTime, uProgress, uZoomA, uZoomB, uBloom, uHover, uReduced;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = m * p * 2.02;
          a *= 0.5;
        }
        return v;
      }

      vec2 cover(vec2 uv, vec2 res, vec2 ts) {
        float rs = res.x / max(res.y, 1.0);
        float rt = ts.x / max(ts.y, 1.0);
        if (rs > rt) uv.y = (uv.y - 0.5) * (rt / rs) + 0.5;
        else uv.x = (uv.x - 0.5) * (rs / rt) + 0.5;
        return uv;
      }

      void main() {
        float aspect = uRes.x / max(uRes.y, 1.0);
        vec2 par = (uMouse - 0.5) * 0.014 * (1.0 - uReduced);
        float morph = clamp(uProgress, 0.0, 1.0);
        float env = sin(morph * 3.14159265);

        // Sacred incense curl-noise field for frame-to-frame smoke dissolve
        vec2 nUv = vec2(vUv.x * aspect, vUv.y);
        float n1 = fbm(nUv * 3.4 + vec2(uTime * 0.09, -uTime * 0.14));
        float n2 = fbm(nUv * 7.2 + vec2(-uTime * 0.12, n1 * 1.6));
        float grain = hash(vUv * uRes * 0.55 + fract(uTime * 11.7));

        // Interactive cursor incense parting (igloo.inc tactile feel)
        vec2 mv = vUv - uMouse;
        mv.x *= aspect;
        float md = length(mv);
        float hoverMask = exp(-md * md * 22.0) * uHover * (1.0 - uReduced);
        vec2 swirl = vec2(-mv.y, mv.x) * hoverMask * 0.045;
        vec2 ripple = normalize(mv + 0.0001) * sin(md * 38.0 - uTime * 4.5) * hoverMask * 0.004;
        vec2 drag = -uVel * hoverMask * 0.35;

        // Per-frame depth camera push
        vec2 baseA = (vUv - 0.5) / uZoomA + 0.5 - par;
        vec2 baseB = (vUv - 0.5) / uZoomB + 0.5 - par;

        vec2 smokeDisp = vec2(n1 - 0.5, n2 - 0.5) * 0.065 * env * (1.0 - uReduced);
        vec2 uvA = cover(clamp(baseA + smokeDisp + swirl + ripple + drag, 0.001, 0.999), uRes, uSizeA);
        vec2 uvB = cover(clamp(baseB - smokeDisp * 0.8 + swirl + ripple + drag, 0.001, 0.999), uRes, uSizeB);

        // Subtle chromatic edge during frame morph
        float ca = (env * 0.0038 + hoverMask * 0.0022) * (1.0 - uReduced);
        vec2 caDir = normalize((vUv - 0.5) + 0.0001) * ca;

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

        // Organic golden smoke reveal boundary
        float erode = n1 * 0.62 + n2 * 0.28 + grain * 0.1;
        float tEdge = smoothstep(morph - 0.26, morph + 0.26, erode);
        vec3 col = mix(colB, colA, tEdge);

        // Incandescent golden incense seam
        float seam = (1.0 - abs(tEdge - 0.5) * 2.0) * env;
        col += vec3(0.96, 0.81, 0.50) * seam * 0.24;

        // Interactive cursor warmth glow
        col += vec3(0.96, 0.78, 0.44) * hoverMask * 0.12;

        // Radial Vaikuntha Sanctum Darshan bloom
        vec2 cen = vUv - vec2(0.5, 0.46);
        cen.x *= aspect;
        float dist = length(cen);
        float sanctumGlow = exp(-dist * dist * 2.1) * uBloom;
        col += vec3(1.0, 0.85, 0.54) * sanctumGlow * 0.34;

        // Soft 35mm film grain
        col += (grain - 0.5) * 0.025;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `;

    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("Shader compile error:", gl.getShaderInfoLog(shader));
      }
      return shader;
    }

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const U = {
      uTexA: gl.getUniformLocation(program, "uTexA"),
      uTexB: gl.getUniformLocation(program, "uTexB"),
      uRes: gl.getUniformLocation(program, "uRes"),
      uSizeA: gl.getUniformLocation(program, "uSizeA"),
      uSizeB: gl.getUniformLocation(program, "uSizeB"),
      uMouse: gl.getUniformLocation(program, "uMouse"),
      uVel: gl.getUniformLocation(program, "uVel"),
      uTime: gl.getUniformLocation(program, "uTime"),
      uProgress: gl.getUniformLocation(program, "uProgress"),
      uZoomA: gl.getUniformLocation(program, "uZoomA"),
      uZoomB: gl.getUniformLocation(program, "uZoomB"),
      uBloom: gl.getUniformLocation(program, "uBloom"),
      uHover: gl.getUniformLocation(program, "uHover"),
      uReduced: gl.getUniformLocation(program, "uReduced"),
    };

    // Placeholder 1x1 obsidian textures until images decode
    function makePlaceholderTex() {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([10, 8, 6, 255])
      );
      return tex;
    }

    const textures = images.map(() => ({ tex: makePlaceholderTex(), w: 16, h: 9, loaded: false }));

    images.forEach((src, i) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, textures[i].tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        textures[i].w = img.naturalWidth || 16;
        textures[i].h = img.naturalHeight || 9;
        textures[i].loaded = true;
        if (options && typeof options.onTextureLoad === "function") {
          options.onTextureLoad(i);
        }
      };
      img.src = src;
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      resizeEmbers();
    }
    resize();
    window.addEventListener("resize", resize);

    let mouseX = 0.5, mouseY = 0.5;
    let targetMX = 0.5, targetMY = 0.5;
    let hover = 0, targetHover = 0;

    return {
      setPointer(x, y, isHovering) {
        targetMX = x;
        targetMY = y;
        targetHover = isHovering ? 1 : 0;
      },
      render(frameFloat, time, bloom, scrollVel) {
        const prevX = mouseX, prevY = mouseY;
        mouseX += (targetMX - mouseX) * 0.08;
        mouseY += (targetMY - mouseY) * 0.08;
        hover += (targetHover - hover) * 0.06;

        const maxIdx = textures.length - 1;
        const clamped = Math.max(0, Math.min(maxIdx, frameFloat));
        const idxA = Math.floor(clamped);
        const idxB = Math.min(maxIdx, idxA + 1);
        const frac = clamped - idxA;

        // Smooth camera push (feels like gliding forward through the frame)
        const zoomA = 1.02 + frac * 0.095;
        const zoomB = 1.11 - frac * 0.085;

        const tA = textures[idxA];
        const tB = textures[idxB];

        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tA.tex);
        gl.uniform1i(U.uTexA, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tB.tex);
        gl.uniform1i(U.uTexB, 1);

        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform2f(U.uSizeA, tA.w, tA.h);
        gl.uniform2f(U.uSizeB, tB.w, tB.h);
        gl.uniform2f(U.uMouse, mouseX, mouseY);
        gl.uniform2f(U.uVel, (mouseX - prevX) * 3.0, (mouseY - prevY) * 3.0);
        gl.uniform1f(U.uTime, time);
        gl.uniform1f(U.uProgress, frac);
        gl.uniform1f(U.uZoomA, zoomA);
        gl.uniform1f(U.uZoomB, zoomB);
        gl.uniform1f(U.uBloom, bloom);
        gl.uniform1f(U.uHover, hover);
        gl.uniform1f(U.uReduced, prefersReduced ? 1.0 : 0.0);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        drawEmbers(time, bloom, scrollVel);
      },
      destroy() {
        window.removeEventListener("resize", resize);
      },
    };
  };
})();
