/**
 * KHEMET 3D Pixelated Sand Particle Engine
 * Renders crisp voxel/pixel-art golden sand grains in 3D perspective space.
 * Morphs seamlessly between 4 mythic formations synced to scroll chapters:
 *   - "portal"  : swirling golden gateway vortex ring + twin monolith walls
 *   - "pyramid" : rotating 3D Great Pyramid wireframe of golden voxel dust
 *   - "obelisk" : ascending sacred obelisk column + rising temple embers
 *   - "dunes"   : undulating horizontal desert dune waves across the Nile
 */
(function () {
  const canvas = document.getElementById("sand-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = window.innerWidth <= 768;
  const COUNT = prefersReduced ? 120 : isMobile ? 420 : 950;

  const PALETTE = [
    "#fff1bf", // sunlit glint
    "#f5c96b", // molten amber
    "#d4a44c", // burnished gold
    "#b88332", // antique ochre
    "#8e5f23", // shadow sandstone
    "#60a2d8", // subtle lapis shimmer
  ];

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let activeFormation = "portal";
  let t = 0;

  const pointer = { x: 0, y: 0, nx: 0, ny: 0, active: false };

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function makeParticle(i) {
    const u = Math.random();
    const v = Math.random();
    const color =
      i % 27 === 0 ? PALETTE[5] : PALETTE[Math.floor(Math.pow(Math.random(), 1.15) * 5)];
    return {
      i,
      u,
      v,
      seed: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.1,
      x: (Math.random() - 0.5) * 800,
      y: (Math.random() - 0.5) * 600,
      z: Math.random() * 700 - 350,
      tx: 0,
      ty: 0,
      tz: 0,
      vx: 0,
      vy: 0,
      size: Math.random() < 0.2 ? 4 : Math.random() < 0.65 ? 3 : 2,
      color,
      alpha: 0.45 + Math.random() * 0.55,
    };
  }

  const particles = Array.from({ length: COUNT }, (_, i) => makeParticle(i));

  function computeTarget(p, formation, time) {
    const n = p.i / COUNT;
    const ambient = p.i % 4 === 0; // 25% drift freely as windblown sand

    if (ambient) {
      const driftX = ((p.u * 1400 + time * 48 * p.speed) % 1400) - 700;
      const driftY = (p.v - 0.5) * 700 + Math.sin(time * 0.7 + p.seed) * 45;
      const driftZ = Math.sin(time * 0.3 + p.seed) * 320;
      return { x: driftX, y: driftY, z: driftZ };
    }

    if (formation === "portal") {
      // Swirling vertical golden vortex ring + parted monolith sides
      if (p.i % 3 === 0) {
        const side = p.i % 2 === 0 ? -1 : 1;
        return {
          x: side * (250 + p.u * 110) + Math.sin(time * 0.5 + p.seed) * 14,
          y: (p.v - 0.5) * 480,
          z: (p.u - 0.5) * 160,
        };
      }
      const angle = n * Math.PI * 16 + time * 0.9;
      const radius = 125 + Math.sin(p.seed + time * 1.4) * 32 + p.u * 58;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 1.15,
        z: Math.sin(angle * 2 + time) * 85,
      };
    }

    if (formation === "pyramid") {
      // True 3D rotating Great Pyramid made of pixelated sand voxels
      const layer = p.u; // 0 = apex, 1 = base
      const half = layer * 215;
      const edge = Math.floor(p.v * 4);
      const frac = (p.v * 4 - edge) * 2 - 1;
      let px = 0;
      let pz = 0;
      if (edge === 0) { px = frac * half; pz = -half; }
      else if (edge === 1) { px = half; pz = frac * half; }
      else if (edge === 2) { px = frac * half; pz = half; }
      else { px = -half; pz = frac * half; }
      const py = layer * 270 - 135;

      const rot = time * 0.28;
      const rx = px * Math.cos(rot) - pz * Math.sin(rot);
      const rz = px * Math.sin(rot) + pz * Math.cos(rot);
      return { x: rx, y: py + Math.sin(time * 0.8) * 10, z: rz };
    }

    if (formation === "obelisk") {
      // Ascending ceremonial obelisk pillar + rising ember crown
      const h = p.u;
      const widthAtH = h < 0.16 ? (h / 0.16) * 58 : 58 + (h - 0.16) * 26;
      const angle = p.v * Math.PI * 2 + time * 0.45;
      const side = Math.floor(p.v * 4);
      const sx = side === 0 ? -widthAtH : side === 1 ? widthAtH : (p.u - 0.5) * widthAtH * 2;
      const sz = side === 2 ? -widthAtH : side === 3 ? widthAtH : Math.sin(angle) * widthAtH;
      const py = h * 370 - 185 - ((time * 18) % 24) * 0.2;
      const rot = time * 0.35;
      return {
        x: sx * Math.cos(rot) - sz * Math.sin(rot),
        y: py,
        z: sx * Math.sin(rot) + sz * Math.cos(rot),
      };
    }

    // "dunes": undulating Nile desert waves
    const gx = (p.u - 0.5) * 980;
    const gz = (p.v - 0.5) * 560;
    const gy =
      110 +
      Math.sin(gx * 0.012 + time * 0.85) * 48 +
      Math.cos(gz * 0.015 - time * 0.6) * 38;
    return { x: gx, y: gy, z: gz };
  }

  function frame() {
    t += prefersReduced ? 0.004 : 0.016;
    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const fov = 560;

    // Slight parallax offset from pointer
    const camX = pointer.nx * 28;
    const camY = pointer.ny * 18;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const target = computeTarget(p, activeFormation, t);

      // Ease smoothly toward 3D formation target
      p.x += (target.x - p.x) * 0.042;
      p.y += (target.y - p.y) * 0.042;
      p.z += (target.z - p.z) * 0.042;

      const depth = fov + p.z;
      if (depth < 80) continue;
      const scale = fov / depth;
      let sx = cx + (p.x - camX) * scale;
      let sy = cy + (p.y - camY) * scale;

      // Interactive cursor sand repulsion / swirl
      if (pointer.active) {
        const dx = sx - pointer.x;
        const dy = sy - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 130 && dist > 1) {
          const force = (1 - dist / 130) * 42;
          p.vx += (dx / dist) * force * 0.12 - (dy / dist) * force * 0.06;
          p.vy += (dy / dist) * force * 0.12 + (dx / dist) * force * 0.06;
        }
      }

      p.vx *= 0.88;
      p.vy *= 0.88;
      sx += p.vx;
      sy += p.vy;

      if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

      // Crisp pixelated voxel square snapping
      const pixelSize = Math.max(2, Math.round(p.size * scale * 1.15));
      const px = Math.round(sx);
      const py = Math.round(sy);
      const shimmer = 0.65 + 0.35 * Math.sin(t * 2.8 + p.seed);
      ctx.globalAlpha = Math.min(1, p.alpha * shimmer * Math.min(1.1, scale));
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, pixelSize, pixelSize);
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.nx = e.clientX / width - 0.5;
    pointer.ny = e.clientY / height - 0.5;
    pointer.active = true;
  });
  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  // Public API for app.js
  window.KhemetSand = {
    setFormation(name) {
      if (["portal", "pyramid", "obelisk", "dunes"].includes(name)) {
        activeFormation = name;
      }
    },
    getFormation() {
      return activeFormation;
    },
  };

  resize();
  requestAnimationFrame(frame);
})();
