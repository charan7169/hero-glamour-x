import React, { useEffect, useRef, useState } from 'react';

/**
 * Custom desktop crimson cursor.
 * Automatically disabled on touch / mobile devices and under prefers-reduced-motion.
 */
export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>('');
  const [isHover, setIsHover] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || prefersReduced) return;

    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }

      const el = (e.target as HTMLElement | null)?.closest('[data-cursor], a, button');
      if (el) {
        const custom = el.getAttribute('data-cursor') || '';
        setLabel(custom);
        setIsHover(true);
      } else {
        setLabel('');
        setIsHover(false);
      }
    };

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.body.classList.remove('has-custom-cursor');
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div ref={dotRef} className="custom-cursor-dot" aria-hidden="true" />
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`custom-cursor-ring ${label ? 'is-label' : isHover ? 'is-hover' : ''}`}
      >
        {label}
      </div>
    </>
  );
};
