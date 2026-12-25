import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface WebGLAtmosphereProps {
  className?: string;
}

/**
 * Interactive 3D WebGL Signal Transmission shader backdrop.
 * Built following universal-uiux-mcp Mode 4 (interactive-3d) anti-patterns:
 * - DPR clamped to max 2
 * - No object allocations inside rAF
 * - Respects prefers-reduced-motion
 * - Pauses when tab is hidden
 * - Graceful fallback gradient if WebGL fails
 */
export const WebGLAtmosphere: React.FC<WebGLAtmosphereProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
    };

    const vertexShader = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `;

    const fragmentShader = /* glsl */ `
      precision mediump float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec2 uPointer;
      uniform float uScroll;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
        vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0);

        float dist = length(p - ptr);
        float ripple = sin(dist * 18.0 - uTime * 2.2) * exp(-dist * 3.8) * 0.08;

        float n = fbm(p * 2.4 + vec2(uTime * 0.06, -uScroll * 0.8 + ripple));
        float n2 = fbm(p * 4.2 - vec2(uTime * 0.09, uTime * 0.05));

        vec3 voidCol = vec3(0.019, 0.019, 0.024);
        vec3 crimson = vec3(0.85, 0.016, 0.16);
        vec3 ember = vec3(0.45, 0.01, 0.06);

        float beam = smoothstep(0.45, 0.88, n * 0.85 + n2 * 0.35);
        float ptrGlow = exp(-dist * 2.6) * 0.52;

        // Subtle scanline interference
        float scan = sin(uv.y * uResolution.y * 0.65 + uTime * 4.0) * 0.012;

        vec3 col = mix(voidCol, ember, beam * 0.65);
        col += crimson * (ptrGlow * 0.42 + smoothstep(0.72, 0.95, n2) * 0.18);
        col += scan;

        // Gentle radial falloff
        float vig = smoothstep(1.25, 0.18, length(p));
        col *= mix(0.42, 1.0, vig);

        gl_FragColor = vec4(col, 0.92);
      }
    `;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const targetPointer = new THREE.Vector2(0.5, 0.5);
    const currentPointer = new THREE.Vector2(0.5, 0.5);

    const onPointerMove = (e: PointerEvent) => {
      targetPointer.x = e.clientX / Math.max(window.innerWidth, 1);
      targetPointer.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
    };

    const onScroll = () => {
      uniforms.uScroll.value = window.scrollY / Math.max(window.innerHeight * 2, 1);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = 0;
    let isVisible = true;
    const onVisibility = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    const clock = new THREE.Clock();
    const render = () => {
      rafId = requestAnimationFrame(render);
      if (!isVisible || !renderer) return;
      uniforms.uTime.value = clock.getElapsedTime();
      currentPointer.lerp(targetPointer, 0.06);
      uniforms.uPointer.value.copy(currentPointer);
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse 70% 60% at 65% 35%, rgba(217, 4, 41, 0.16) 0%, #050506 72%)',
      }}
    />
  );
};
