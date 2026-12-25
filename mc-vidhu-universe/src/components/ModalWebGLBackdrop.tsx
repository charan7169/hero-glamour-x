import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ModalWebGLBackdropProps {
  variant: 'rings' | 'waveform' | 'constellation';
  accentColor?: string;
}

/**
 * Lightweight, disposable WebGL backdrop rendered behind Detail Screens
 * (Release Details, First Audience Chapter Briefs, Collaborator Spotlights).
 * Respects prefers-reduced-motion, caps DPR <= 2, and cleans up fully on unmount.
 */
export const ModalWebGLBackdrop: React.FC<ModalWebGLBackdropProps> = ({
  variant,
  accentColor = '#D90429',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 80);
    const fitCam = () => {
      const a = window.innerWidth / Math.max(window.innerHeight, 1);
      camera.aspect = a;
      camera.position.set(0, 0, a < 0.75 ? Math.min(18, 9 / Math.max(a * 1.05, 0.48)) : 8.5);
      camera.updateProjectionMatrix();
    };
    fitCam();

    const accent = new THREE.Color(accentColor);
    const bone = new THREE.Color(0xf4f3ee);

    scene.add(new THREE.AmbientLight(0x1b1b24, 1.1));
    const pLight = new THREE.PointLight(accent, 34, 30);
    pLight.position.set(2, 2, 5);
    scene.add(pLight);

    const accentMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.35,
      metalness: 0.72,
      roughness: 0.25,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: bone,
      metalness: 0.85,
      roughness: 0.22,
    });

    const disposables: { dispose: () => void }[] = [accentMat, chromeMat];

    // Background particle field shared across all variants
    const pCount = 520;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 20;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pPos[i * 3 + 2] = -Math.random() * 10;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.055,
      color: accent,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);
    disposables.push(pGeo, pMat);

    // Variant-specific hero 3D geometry
    const rings: THREE.Mesh[] = [];
    const bars: THREE.Mesh[] = [];
    const nodes: THREE.Mesh[] = [];
    const nodeBaseY: number[] = [];

    if (variant === 'rings') {
      const rGeo = new THREE.RingGeometry(2.1, 2.16, 84);
      disposables.push(rGeo);
      for (let i = 0; i < 4; i++) {
        const rm = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(rGeo, rm);
        mesh.position.set(0, 0, -1.5 - i * 0.35);
        scene.add(mesh);
        rings.push(mesh);
        disposables.push(rm);
      }
    } else if (variant === 'waveform') {
      const bGeo = new THREE.BoxGeometry(0.24, 1, 0.24);
      disposables.push(bGeo);
      for (let i = 0; i < 24; i++) {
        const bar = new THREE.Mesh(bGeo, i % 3 === 0 ? accentMat : chromeMat);
        bar.position.set((i - 11.5) * 0.52, 0, -2.0);
        scene.add(bar);
        bars.push(bar);
      }
    } else {
      const nGeo = new THREE.SphereGeometry(0.2, 20, 20);
      const pts = [
        new THREE.Vector3(-4.0, 1.5, -1.5),
        new THREE.Vector3(-1.9, -1.2, -1.0),
        new THREE.Vector3(0.0, 0.2, -0.8),
        new THREE.Vector3(2.1, 1.4, -1.2),
        new THREE.Vector3(3.9, -0.9, -1.6),
        new THREE.Vector3(0.6, -1.8, -1.1),
      ];
      disposables.push(nGeo);
      pts.forEach((p, idx) => {
        const n = new THREE.Mesh(nGeo, idx === 2 ? accentMat : chromeMat);
        n.position.copy(p);
        if (idx === 2) n.scale.setScalar(1.45);
        scene.add(n);
        nodes.push(n);
        nodeBaseY.push(p.y);
      });
      const lineVerts: THREE.Vector3[] = [];
      pts.forEach((p, i) => { if (i !== 2) lineVerts.push(pts[2], p); });
      lineVerts.push(pts[0], pts[1], pts[3], pts[4], pts[1], pts[5]);
      const lGeo = new THREE.BufferGeometry().setFromPoints(lineVerts);
      const lMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.65 });
      scene.add(new THREE.LineSegments(lGeo, lMat));
      disposables.push(lGeo, lMat);
    }

    const onResize = () => {
      if (!renderer) return;
      fitCam();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      particles.position.y = Math.sin(t * 0.25) * 0.35;
      pLight.position.x = Math.sin(t * 0.6) * 3.5;

      rings.forEach((r, i) => {
        const cyc = (t * 0.42 + i * 0.25) % 1;
        r.scale.setScalar(0.75 + cyc * 2.3);
        (r.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.5;
      });
      bars.forEach((b, i) => {
        b.scale.y = Math.max(0.2, (Math.sin(t * 3.1 + i * 0.45) * 0.55 + Math.cos(t * 1.9 - i * 0.28) * 0.35 + 1.0) * 1.4);
      });
      nodes.forEach((n, i) => {
        n.position.y = nodeBaseY[i] + Math.sin(t * 1.3 + i) * 0.16;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [variant, accentColor]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none opacity-65"
      style={{
        background: `radial-gradient(ellipse 75% 65% at 50% 42%, ${accentColor}26 0%, #050506 72%)`,
      }}
    />
  );
};
