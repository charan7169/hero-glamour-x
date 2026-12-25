import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RELEASES, ReleaseItem } from '../data/catalog';

interface Universe3DCanvasProps {
  activeSection: string;
  activeAlbum: ReleaseItem;
  isVinylPlaying: boolean;
}

/**
 * Procedural studio environment map for crisp chrome/crimson reflections.
 */
function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x09090d);

  const stripGeo = new THREE.PlaneGeometry(14, 2.2);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf4f3ee, side: THREE.DoubleSide });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xd90429, side: THREE.DoubleSide });
  const softMat = new THREE.MeshBasicMaterial({ color: 0x3b3b44, side: THREE.DoubleSide });

  const s1 = new THREE.Mesh(stripGeo, whiteMat);
  s1.position.set(0, 6, -4);
  s1.lookAt(0, 0, 0);
  envScene.add(s1);

  const s2 = new THREE.Mesh(stripGeo, redMat);
  s2.position.set(8, 1, 2);
  s2.lookAt(0, 0, 0);
  envScene.add(s2);

  const s3 = new THREE.Mesh(stripGeo, redMat);
  s3.position.set(-8, -2, 2);
  s3.lookAt(0, 0, 0);
  envScene.add(s3);

  const s4 = new THREE.Mesh(stripGeo, softMat);
  s4.position.set(0, -6, 4);
  s4.lookAt(0, 0, 0);
  envScene.add(s4);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  stripGeo.dispose();
  whiteMat.dispose();
  redMat.dispose();
  softMat.dispose();
  return envRT.texture;
}

function buildChromeMonogram(chromeMat: THREE.Material, accentMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.42,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  };

  const mShape = new THREE.Shape();
  mShape.moveTo(-2.1, -1.2);
  mShape.lineTo(-2.1, 1.2);
  mShape.lineTo(-1.5, 1.2);
  mShape.lineTo(-0.95, 0.05);
  mShape.lineTo(-0.4, 1.2);
  mShape.lineTo(0.2, 1.2);
  mShape.lineTo(0.2, -1.2);
  mShape.lineTo(-0.32, -1.2);
  mShape.lineTo(-0.32, 0.35);
  mShape.lineTo(-0.82, -0.68);
  mShape.lineTo(-1.08, -0.68);
  mShape.lineTo(-1.58, 0.35);
  mShape.lineTo(-1.58, -1.2);
  mShape.closePath();

  const mMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(mShape, extrudeSettings), chromeMat);
  mMesh.position.set(0, 0, -0.21);
  group.add(mMesh);

  const vShape = new THREE.Shape();
  vShape.moveTo(0.42, 1.2);
  vShape.lineTo(0.98, 1.2);
  vShape.lineTo(1.36, -0.45);
  vShape.lineTo(1.74, 1.2);
  vShape.lineTo(2.3, 1.2);
  vShape.lineTo(1.62, -1.2);
  vShape.lineTo(1.1, -1.2);
  vShape.closePath();

  const vMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(vShape, extrudeSettings), accentMat);
  vMesh.position.set(0, 0, -0.21);
  group.add(vMesh);

  const barMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.32), accentMat);
  barMesh.position.set(0.1, -1.55, 0);
  group.add(barMesh);

  return group;
}

function createVinylTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#09090c';
  ctx.fillRect(0, 0, 512, 512);

  for (let r = 82; r < 252; r += 3) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 6 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.fillStyle = '#d90429';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(244,243,238,0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#f4f3ee';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MC VIDHU', cx, cy - 22);
  ctx.font = '11px monospace';
  ctx.fillText('VA RECORDS', cx, cy + 32);

  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#050506';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Full-Featured Persistent 3D WebGL World — BEST OF BOTH WORLDS:
 * - Restores ALL rich 3D objects: Chrome MV Monogram, Floating Shards, Exploded 3D Vinyl & Sleeve,
 *   Orbiting 6-Album 3D Gallery (strictly UPRIGHT, zero upward tilt!), 3D Video Frames,
 *   3D Audio Waveform Spectrum Bars, 3D Collaborator Constellation, and Radar Transmission Rings.
 * - MV Monogram stays STATIONARY facing forward with smooth ZOOM on scroll (no 360° spin).
 * - Synced directly to `activeSection`, `activeAlbum`, and `isVinylPlaying` (zero drift!).
 */
export const Universe3DCanvas: React.FC<Universe3DCanvasProps> = ({
  activeSection,
  activeAlbum,
  isVinylPlaying,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ activeSection, activeAlbum, isVinylPlaying });
  stateRef.current = { activeSection, activeAlbum, isVinylPlaying };

  const accentTargetRef = useRef(new THREE.Color(activeAlbum.accentColor || '#D90429'));
  const albumMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const loadedTexRef = useRef<Map<string, THREE.Texture>>(new Map());
  const loaderRef = useRef<THREE.TextureLoader | null>(null);

  // Immediately update active album color & hero/takeover sleeve texture when user changes album
  useEffect(() => {
    accentTargetRef.current.set(activeAlbum.accentColor || '#D90429');
    const mat = albumMatRef.current;
    const loader = loaderRef.current;
    if (!mat || !loader || !activeAlbum.artworkUrl) return;

    const cached = loadedTexRef.current.get(activeAlbum.artworkUrl);
    if (cached) {
      mat.map = cached;
      mat.needsUpdate = true;
      return;
    }

    loader.load(activeAlbum.artworkUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      loadedTexRef.current.set(activeAlbum.artworkUrl!, tex);
      if (stateRef.current.activeAlbum.artworkUrl === activeAlbum.artworkUrl && albumMatRef.current) {
        albumMatRef.current.map = tex;
        albumMatRef.current.needsUpdate = true;
      }
    });
  }, [activeAlbum]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    let isContextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
    };
    const onContextRestored = () => {
      isContextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050506, 0.032);
    const envMap = createStudioEnvMap(renderer);
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 140);

    // Responsive camera Z distance so portrait mobile fits 100% of every 3D scene horizontally (ZERO side clipping!)
    const applyResponsiveCamera = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      const aspect = w / h;
      camera.aspect = aspect;
      if (aspect < 0.75) {
        // Mobile portrait: widen effective horizontal framing smoothly
        camera.fov = 52;
        camera.position.set(0, 0, Math.min(18.5, 9.2 / Math.max(aspect * 1.05, 0.48)));
      } else if (aspect < 1.15) {
        // Tablet portrait/square
        camera.fov = 48;
        camera.position.set(0, 0, 11.5);
      } else {
        // Laptop / desktop — exact layout preserved
        camera.fov = 45;
        camera.position.set(0, 0, 8.4);
      }
      camera.updateProjectionMatrix();
    };
    applyResponsiveCamera();

    scene.add(new THREE.AmbientLight(0x1a1a22, 0.9));
    const keyLight = new THREE.DirectionalLight(0xf4f3ee, 2.4);
    keyLight.position.set(4, 6, 8);
    scene.add(keyLight);

    const currentAccent = new THREE.Color(stateRef.current.activeAlbum.accentColor || '#D90429');
    const accentLight = new THREE.PointLight(currentAccent.clone(), 42, 38);
    accentLight.position.set(-3, 1.5, 5);
    scene.add(accentLight);

    const mouseLight = new THREE.PointLight(currentAccent.clone(), 30, 26);
    mouseLight.position.set(0, 0, 6);
    scene.add(mouseLight);

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xeaeaef,
      metalness: 0.95,
      roughness: 0.14,
      envMapIntensity: 1.45,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: currentAccent.clone(),
      metalness: 0.72,
      roughness: 0.22,
      emissive: currentAccent.clone(),
      emissiveIntensity: 0.35,
    });

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loaderRef.current = loader;

    const loadTex = (url: string | null, onLoad: (t: THREE.Texture) => void) => {
      if (!url) return;
      const c = loadedTexRef.current.get(url);
      if (c) { onLoad(c); return; }
      loader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        loadedTexRef.current.set(url, t);
        onLoad(t);
      });
    };

    // ------------------------------------------------------------
    // 1. HERO: Stationary Chrome MV Monogram + Floating Metallic Shards
    // ------------------------------------------------------------
    const heroGroup = new THREE.Group();
    const mvLogo = buildChromeMonogram(chromeMat, accentMat);
    mvLogo.position.set(isMobile ? 0 : 1.1, 0.1, 0);
    if (isMobile) mvLogo.scale.setScalar(0.88);
    heroGroup.add(mvLogo);

    const shardGeo = new THREE.OctahedronGeometry(0.14, 0);
    const shards: { mesh: THREE.Mesh; angle: number; r: number; y: number; spd: number }[] = [];
    const shardCount = isMobile ? 14 : 28;
    for (let i = 0; i < shardCount; i++) {
      const m = new THREE.Mesh(shardGeo, i % 3 === 0 ? accentMat : chromeMat);
      const angle = (i / shardCount) * Math.PI * 2;
      const r = 3.1 + (i % 4) * 0.48;
      const y = Math.sin(i * 1.6) * 1.65;
      m.scale.setScalar(0.55 + (i % 4) * 0.35);
      m.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r * 0.35 - 1.2);
      heroGroup.add(m);
      shards.push({ mesh: m, angle, r, y, spd: 0.25 + (i % 5) * 0.08 });
    }
    scene.add(heroGroup);

    // ------------------------------------------------------------
    // 2. TAKEOVER: Exploded 3D Active Album Sleeve + Spinning Grooved Vinyl
    // ------------------------------------------------------------
    const vinylStage = new THREE.Group();
    const activeCoverMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.18,
    });
    albumMatRef.current = activeCoverMat;
    loadTex(stateRef.current.activeAlbum.artworkUrl, (t) => {
      activeCoverMat.map = t;
      activeCoverMat.needsUpdate = true;
    });

    const sideMat = new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.7 });
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.55, 0.12),
      [sideMat, sideMat, sideMat, sideMat, activeCoverMat, sideMat]
    );
    sleeve.position.set(-0.9, 0, -0.5);
    sleeve.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(4.46, 2.61, 0.14)),
        new THREE.LineBasicMaterial({ color: 0xd90429, transparent: true, opacity: 0.85 })
      )
    );
    vinylStage.add(sleeve);

    const vinylTex = createVinylTexture();
    const vinylMat = new THREE.MeshStandardMaterial({
      map: vinylTex,
      roughness: 0.22,
      metalness: 0.75,
    });
    const vinylDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.05, 64), vinylMat);
    vinylDisc.rotation.x = Math.PI / 2;
    vinylDisc.position.set(1.65, 0, -0.68);
    vinylStage.add(vinylDisc);
    scene.add(vinylStage);

    // ------------------------------------------------------------
    // 3. DISCOGRAPHY: Rich Orbiting 6-Album 3D Ring (ALL UPRIGHT facing viewer!)
    // ------------------------------------------------------------
    const orbitGroup = new THREE.Group();
    const orbitGeo = new THREE.PlaneGeometry(2.55, 1.75);
    const orbitBorderGeo = new THREE.EdgesGeometry(orbitGeo);
    const orbitBorderMat = new THREE.LineBasicMaterial({ color: currentAccent.clone(), transparent: true, opacity: 0.75 });
    const orbitMeshes: { mesh: THREE.Mesh; baseAngle: number; id: string }[] = [];

    RELEASES.forEach((rel, idx) => {
      const m = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.32,
        metalness: 0.12,
        side: THREE.DoubleSide,
      });
      loadTex(rel.artworkUrl, (t) => {
        m.map = t;
        m.needsUpdate = true;
      });
      const mesh = new THREE.Mesh(orbitGeo, m);
      mesh.add(new THREE.LineSegments(orbitBorderGeo, orbitBorderMat));
      const baseAngle = (idx / RELEASES.length) * Math.PI * 2;
      orbitGroup.add(mesh);
      orbitMeshes.push({ mesh, baseAngle, id: rel.id });
    });
    scene.add(orbitGroup);

    // ------------------------------------------------------------
    // 4. VIDEOS: Upright Cinema Frames Wall (SUPREME, SOUP, YELLINDA BANDE)
    // ------------------------------------------------------------
    const videoGroup = new THREE.Group();
    const vids = RELEASES.filter((r) => r.youtubeId && r.artworkUrl);
    const vGeo = new THREE.PlaneGeometry(4.4, 2.48);
    const vBorderGeo = new THREE.EdgesGeometry(vGeo);
    const vBorderMat = new THREE.LineBasicMaterial({ color: 0xd90429, transparent: true, opacity: 0.85 });

    vids.forEach((v, i) => {
      const vm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.1 });
      loadTex(v.artworkUrl, (t) => {
        vm.map = t;
        vm.needsUpdate = true;
      });
      const plane = new THREE.Mesh(vGeo, vm);
      plane.position.set((i - 1) * 4.85, i === 1 ? 0.35 : -0.35, -1.8 - i * 0.4);
      plane.add(new THREE.LineSegments(vBorderGeo, vBorderMat));
      videoGroup.add(plane);
    });
    scene.add(videoGroup);

    // ------------------------------------------------------------
    // 5. STORY: Animated 3D Audio Waveform Spectrum Bars
    // ------------------------------------------------------------
    const waveGroup = new THREE.Group();
    const barCount = isMobile ? 16 : 30;
    const barGeo = new THREE.BoxGeometry(isMobile ? 0.2 : 0.22, 1, 0.22);
    const bars: THREE.Mesh[] = [];
    for (let i = 0; i < barCount; i++) {
      const b = new THREE.Mesh(barGeo, i % 3 === 0 ? accentMat : chromeMat);
      b.position.set((i - (barCount - 1) / 2) * (isMobile ? 0.34 : 0.44), 0, -1.5);
      waveGroup.add(b);
      bars.push(b);
    }
    scene.add(waveGroup);

    // ------------------------------------------------------------
    // 6. COLLABORATIONS: 3D Connected Node Constellation
    // ------------------------------------------------------------
    const nodeGroup = new THREE.Group();
    const pts = isMobile
      ? [
          new THREE.Vector3(-2.6, 2.1, -1.2),
          new THREE.Vector3(-1.5, -1.4, -0.8),
          new THREE.Vector3(0.0, 0.2, -0.4),
          new THREE.Vector3(1.8, 1.9, -1.0),
          new THREE.Vector3(2.7, -1.0, -1.3),
          new THREE.Vector3(0.4, -2.2, -0.9),
        ]
      : [
          new THREE.Vector3(-4.0, 1.5, -1.2),
          new THREE.Vector3(-1.8, -1.3, -0.8),
          new THREE.Vector3(0.0, 0.15, -0.4),
          new THREE.Vector3(2.3, 1.55, -1.0),
          new THREE.Vector3(4.0, -0.9, -1.3),
          new THREE.Vector3(0.5, -1.85, -0.9),
        ];
    const nGeo = new THREE.SphereGeometry(0.22, 20, 20);
    const nodes: THREE.Mesh[] = [];
    pts.forEach((p, i) => {
      const m = new THREE.Mesh(nGeo, i === 2 ? accentMat : chromeMat);
      m.position.copy(p);
      if (i === 2) m.scale.setScalar(1.48);
      nodeGroup.add(m);
      nodes.push(m);
    });
    const lineVerts: THREE.Vector3[] = [];
    pts.forEach((p, i) => { if (i !== 2) lineVerts.push(pts[2], p); });
    lineVerts.push(pts[0], pts[1], pts[3], pts[4], pts[1], pts[5]);
    const lineMat = new THREE.LineBasicMaterial({ color: currentAccent.clone(), transparent: true, opacity: 0.78 });
    nodeGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lineVerts), lineMat));
    scene.add(nodeGroup);

    // ------------------------------------------------------------
    // 7. CONTACT: Expanding Concentric Radar Transmission Rings
    // ------------------------------------------------------------
    const radarGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(1.9, 1.97, 84);
    const radarRings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const rm = new THREE.MeshBasicMaterial({
        color: currentAccent.clone(),
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      });
      const r = new THREE.Mesh(ringGeo, rm);
      r.position.set(0, 0, -1.2 - i * 0.25);
      radarGroup.add(r);
      radarRings.push(r);
    }
    scene.add(radarGroup);

    // ------------------------------------------------------------
    // Global Cosmic Particle Field
    // ------------------------------------------------------------
    const pCount = isMobile ? 600 : 1400;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const cBone = new THREE.Color(0xf4f3ee);
    const cRed = new THREE.Color(0xd90429);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 26;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      pPos[i * 3 + 2] = 4 - Math.random() * 20;
      const c = Math.random() > 0.62 ? cRed : cBone;
      pCol[i * 3] = c.r;
      pCol[i * 3 + 1] = c.g;
      pCol[i * 3 + 2] = c.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const pMat = new THREE.PointsMaterial({
      size: isMobile ? 0.08 : 0.06,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const targetPtr = new THREE.Vector2(0, 0);
    const ptr = new THREE.Vector2(0, 0);

    const onPointerMove = (e: PointerEvent) => {
      targetPtr.x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      targetPtr.y = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    const onResize = () => {
      if (!renderer) return;
      applyResponsiveCamera();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let isVis = true;
    const onVis = () => { isVis = !document.hidden; };
    document.addEventListener('visibilitychange', onVis);

    const clock = new THREE.Clock();
    let rafId = 0;

    // Smooth per-section presence weights (0 -> 1)
    let wHero = 1;
    let wVinyl = 0;
    let wOrbit = 0;
    let wVideo = 0;
    let wWave = 0;
    let wNodes = 0;
    let wRadar = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVis || isContextLost || !renderer) return;

      const t = clock.getElapsedTime();
      const { activeSection: sec, activeAlbum: alb, isVinylPlaying: playing } = stateRef.current;

      ptr.lerp(targetPtr, 0.05);

      // Sync accent color smoothly to active album!
      currentAccent.lerp(accentTargetRef.current, 0.06);
      accentMat.color.copy(currentAccent);
      accentMat.emissive.copy(currentAccent);
      accentLight.color.copy(currentAccent);
      mouseLight.color.copy(currentAccent);
      orbitBorderMat.color.copy(currentAccent);
      lineMat.color.copy(currentAccent);

      mouseLight.position.set(ptr.x * 5, ptr.y * 3, 5.5);
      accentLight.intensity = playing ? 54 + Math.sin(t * 5.8) * 12 : 38 + Math.sin(t * 1.9) * 6;

      // Exact mutually-exclusive section weights (snappy transitions, zero ghost collisions!)
      const k = prefersReduced ? 1 : 0.16;
      const isHero = sec === 'hero';
      const isContact = sec === 'contact';
      wHero += (((isHero || isContact) ? 1 : 0) - wHero) * k;
      wVinyl += (((sec === 'takeover') ? 1 : 0) - wVinyl) * k;
      wOrbit += (((sec === 'discography') ? 1 : 0) - wOrbit) * k;
      wVideo += (((sec === 'videos') ? 1 : 0) - wVideo) * k;
      wWave += (((sec === 'story' || (playing && !isHero && !isContact)) ? 1 : 0) - wWave) * k;
      wNodes += (((sec === 'collaborations') ? 1 : 0) - wNodes) * k;
      wRadar += ((isContact ? 1 : 0) - wRadar) * k;

      // 1. HERO / CONTACT: Stationary Chrome MV Monogram — smoothly sits LOWER on Hero so it NEVER covers MC VIDHU's face, then glides smoothly back to center on scroll!
      heroGroup.visible = wHero > 0.08 && (isHero || isContact);
      const heroScrollT = Math.min(1, Math.max(0, window.scrollY / 420));
      const targetHeroY = isHero ? -1.65 * (1 - heroScrollT) : 0;
      heroGroup.position.y += (targetHeroY - heroGroup.position.y) * k;
      const zoom = isHero ? 0.92 + Math.min(0.32, window.scrollY / 2200) : 0.88;
      heroGroup.scale.setScalar(Math.max(0.01, wHero * zoom));
      mvLogo.rotation.set(ptr.y * 0.05, ptr.x * 0.07, 0);
      shards.forEach((s) => {
        const a = s.angle + t * s.spd;
        s.mesh.position.set(Math.cos(a) * s.r, s.y + Math.sin(t + s.angle) * 0.25, Math.sin(a) * s.r * 0.35 - 1.2);
        s.mesh.rotation.x = t * 0.8;
        s.mesh.rotation.y = t * 0.5;
      });

      // 2. TAKEOVER: Exploded 3D Album Sleeve + Flat Spinning Grooved Vinyl
      vinylStage.visible = wVinyl > 0.08 && sec === 'takeover';
      vinylStage.scale.setScalar(Math.max(0.01, wVinyl));
      vinylStage.position.set(ptr.x * 0.25, ptr.y * 0.15, 0);
      vinylDisc.rotation.z = -t * (playing ? 1.85 : 0.55); // flat real turntable spin!
      vinylDisc.position.x = 1.35 + Math.sin(t * 0.7) * 0.25 + (playing ? 0.3 : 0);

      // 3. DISCOGRAPHY: Rich Orbiting 6-Album 3D Ring (ALL strictly upright facing viewer!)
      orbitGroup.visible = wOrbit > 0.08 && sec === 'discography';
      orbitGroup.scale.setScalar(Math.max(0.01, wOrbit));
      const rx = isMobile ? 3.2 : 5.4;
      const rz = 2.6;
      orbitMeshes.forEach((o) => {
        const theta = o.baseAngle + t * (playing ? 0.36 : 0.18);
        const isCurrent = o.id === alb.id;
        o.mesh.position.set(Math.sin(theta) * rx, Math.cos(theta * 2) * 0.55, Math.cos(theta) * rz - 2.4);
        o.mesh.rotation.set(0, 0, 0); // strictly upright — NO upward tilt!
        o.mesh.scale.setScalar(isCurrent ? 1.28 : 0.92);
      });

      // 4. VIDEOS: Upright Cinema Frames Wall
      videoGroup.visible = wVideo > 0.08 && sec === 'videos';
      videoGroup.scale.setScalar(Math.max(0.01, wVideo));
      videoGroup.position.x = Math.sin(t * 0.28) * 1.1 + ptr.x * -0.35;

      // 5. STORY / PLAYING: Audio Waveform Spectrum Bars
      waveGroup.visible = wWave > 0.08 && (sec === 'story' || (playing && !isHero && !isContact));
      bars.forEach((b, i) => {
        const amp = playing ? 2.4 : 1.35;
        const h = (Math.sin(t * (playing ? 5.6 : 2.8) + i * 0.48) * 0.55 + Math.cos(t * 1.9 - i * 0.3) * 0.35 + 1.05) * amp;
        b.scale.y = Math.max(0.15, h * wWave);
      });

      // 6. COLLABORATIONS: 3D Connected Node Constellation
      nodeGroup.visible = wNodes > 0.08 && sec === 'collaborations';
      nodeGroup.scale.setScalar(Math.max(0.01, wNodes));
      nodes.forEach((n, i) => {
        n.position.y = pts[i].y + Math.sin(t * 1.4 + i) * 0.16;
      });

      // 7. CONTACT: Expanding Concentric Radar Transmission Rings
      radarGroup.visible = wRadar > 0.08 && isContact;
      radarRings.forEach((r, i) => {
        const cyc = (t * 0.45 + i * 0.25) % 1;
        r.scale.setScalar(0.75 + cyc * 2.4);
        const rm = r.material as THREE.MeshBasicMaterial;
        rm.color.copy(currentAccent);
        rm.opacity = (1 - cyc) * 0.58 * wRadar;
      });

      // Particle gentle cosmic drift
      particles.position.y = Math.sin(t * 0.2) * 0.35;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      envMap.dispose();
      pGeo.dispose();
      pMat.dispose();
      shardGeo.dispose();
      orbitGeo.dispose();
      orbitBorderGeo.dispose();
      orbitBorderMat.dispose();
      vGeo.dispose();
      vBorderGeo.dispose();
      vBorderMat.dispose();
      barGeo.dispose();
      nGeo.dispose();
      ringGeo.dispose();
      lineMat.dispose();
      vinylTex.dispose();
      chromeMat.dispose();
      accentMat.dispose();
      loadedTexRef.current.forEach((t) => t.dispose());
      loadedTexRef.current.clear();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 75% 65% at 50% 42%, ${activeAlbum.accentColor}22 0%, #050506 72%)`,
          transition: 'background 0.65s ease',
        }}
      />

      {/* Live Synced Telemetry Badge (stays below all modals & overlays) */}
      <div
        aria-hidden="true"
        className="hidden md:flex fixed top-5 right-6 z-[40] pointer-events-none items-center gap-3 px-3.5 py-2 bg-[#050506]/85 backdrop-blur-md border border-[rgba(244,243,238,0.18)]"
      >
        <span
          className="w-2 h-2 rounded-full"
          style={{
            backgroundColor: activeAlbum.accentColor,
            boxShadow: `0 0 10px ${activeAlbum.accentColor}`,
          }}
        />
        <span className="font-mono-meta text-[9px] text-[#F4F3EE]">
          {activeSection.toUpperCase()} · {activeAlbum.title}
        </span>
        {isVinylPlaying && (
          <span className="font-mono-meta text-[9px]" style={{ color: activeAlbum.accentColor }}>
            ● VINYL SPINNING
          </span>
        )}
      </div>
    </>
  );
};
