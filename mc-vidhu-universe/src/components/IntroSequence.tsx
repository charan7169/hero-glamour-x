import React, { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

interface IntroSequenceProps {
  onComplete: () => void;
}

/**
 * Short cinematic preloader + animated MV monogram reveal.
 * - Visible Skip Intro button at all times
 * - Never artificially delays (auto-exits in ~1.8s)
 * - Respects prefers-reduced-motion
 * - No autoplay audio
 */
export const IntroSequence: React.FC<IntroSequenceProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'reveal' | 'exit'>('loading');

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onComplete();
      return;
    }

    let frame = 0;
    const start = performance.now();
    const duration = 1150;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        frame = requestAnimationFrame(tick);
      } else {
        setPhase('reveal');
        setTimeout(() => setPhase('exit'), 340);
        setTimeout(() => onComplete(), 820);
      }
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [onComplete]);

  const handleSkip = () => {
    setPhase('exit');
    setTimeout(onComplete, 260);
  };

  return (
    <div
      role="dialog"
      aria-label="MC VIDHU Intro Sequence"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9990,
        backgroundColor: '#050506',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'clamp(1.25rem, 3vw, 2.5rem)',
        transition: 'transform 0.65s cubic-bezier(0.76, 0, 0.24, 1), opacity 0.45s ease',
        transform: phase === 'exit' ? 'translateY(-100%)' : 'translateY(0%)',
        opacity: phase === 'exit' ? 0.85 : 1,
      }}
    >
      {/* Top signal bar */}
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2.5">
          <span className="signal-dot" />
          <span className="font-mono-meta text-[10px] sm:text-xs text-[#A1A1A8]">
            TRANSMISSION // VA RECORDS
          </span>
        </div>
        <button
          type="button"
          onClick={handleSkip}
          className="font-mono-meta text-[11px] text-[#F4F3EE] border border-[rgba(244,243,238,0.28)] px-4 py-2 hover:bg-[#D90429] hover:border-[#D90429] transition-colors"
        >
          Skip Intro [ESC]
        </button>
      </div>

      {/* Center MV monogram reveal */}
      <div className="flex flex-col items-center justify-center gap-6 text-center">
        <div
          style={{
            transform: phase === 'reveal' ? 'scale(1.08)' : 'scale(1)',
            transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <BrandMark size={84} />
        </div>
        <div className="overflow-hidden">
          <h2
            className="font-display text-[#F4F3EE] tracking-tight"
            style={{
              fontSize: 'clamp(3rem, 11vw, 8.5rem)',
              lineHeight: 0.88,
              transform: progress > 35 ? 'translateY(0)' : 'translateY(105%)',
              transition: 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            MC <span style={{ color: '#D90429' }}>VIDHU</span>
          </h2>
        </div>
        <p className="font-mono-meta text-[10px] sm:text-xs text-[#A1A1A8]">
          MC VIDHU IS MC VIDHU · KANNADA HIP-HOP
        </p>
      </div>

      {/* Bottom progress line */}
      <div className="w-full">
        <div className="flex items-end justify-between mb-2">
          <span className="font-mono-meta text-[10px] text-[#6E6E75]">
            INITIALIZING UNIVERSE
          </span>
          <span className="font-mono-meta text-xl sm:text-2xl font-bold text-[#F4F3EE]">
            {String(progress).padStart(3, '0')}%
          </span>
        </div>
        <div className="w-full h-[2px] bg-[rgba(244,243,238,0.14)] overflow-hidden">
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: '#D90429',
              transition: 'width 0.08s linear',
            }}
          />
        </div>
      </div>
    </div>
  );
};
