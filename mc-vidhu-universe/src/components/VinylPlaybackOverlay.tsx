import React, { useEffect, useState } from 'react';
import { Play, Pause, X, ExternalLink, Disc3, RotateCcw, Radio } from 'lucide-react';
import { ReleaseItem, formatTimestamp } from '../data/catalog';

interface VinylPlaybackOverlayProps {
  release: ReleaseItem | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onClose: () => void;
}

/**
 * Dedicated Vinyl Playback Stage.
 * - Background: Huge spinning grooved vinyl record + pulsing waveform bars in the album's accent color.
 * - Front: Crisp album cover artwork right on top + animated pivoting tonearm.
 * - Audio: Plays the official YouTube track audio directly from its highlight timestamp (hidden iframe, no video clutter).
 * - Separate redirect button for watching the official video on YouTube.
 */
export const VinylPlaybackOverlay: React.FC<VinylPlaybackOverlayProps> = ({
  release,
  isPlaying,
  onTogglePlay,
  onClose,
}) => {
  const [startAt, setStartAt] = useState<'highlight' | 'intro'>('highlight');
  const [cueKey, setCueKey] = useState(0);

  useEffect(() => {
    setStartAt('highlight');
    setCueKey((k) => k + 1);
  }, [release?.id]);

  useEffect(() => {
    if (!release) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [release, onClose]);

  if (!release) return null;

  const activeSec = startAt === 'highlight' ? release.highlightStartSec : 0;
  const ytRedirectUrl = release.youtubeId
    ? `https://www.youtube.com/watch?v=${release.youtubeId}&t=${activeSec}s`
    : release.youtubeUrl;

  const jumpTo = (mode: 'highlight' | 'intro') => {
    setStartAt(mode);
    setCueKey((k) => k + 1);
    if (!isPlaying) onTogglePlay();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vinyl playback for ${release.title}`}
      className="fixed inset-0 z-[9400] flex flex-col justify-between bg-[#050506] overflow-y-auto"
    >
      {/* Dynamic Ambient Color Backdrop matching the exact playing album */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${release.accentColor}38 0%, #050506 68%)`,
          transition: 'background 0.6s ease',
        }}
      />
      {release.artworkUrl && (
        <img
          src={release.artworkUrl}
          alt=""
          aria-hidden="true"
          className="fixed inset-0 w-full h-full object-cover opacity-15 blur-3xl scale-110 pointer-events-none"
        />
      )}

      {/* Hidden Audio-Only Official YouTube Embed (NEVER shows video clutter) */}
      {isPlaying && release.youtubeId && (
        <iframe
          key={`${release.id}-${startAt}-${cueKey}`}
          title={`${release.title} audio cue`}
          src={`https://www.youtube-nocookie.com/embed/${release.youtubeId}?autoplay=1&start=${activeSec}&rel=0&modestbranding=1`}
          allow="autoplay; encrypted-media"
          style={{
            position: 'fixed',
            width: '1px',
            height: '1px',
            opacity: 0.001,
            pointerEvents: 'none',
            bottom: 0,
            left: 0,
            border: 0,
          }}
        />
      )}

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 lg:px-12 h-16 border-b border-[rgba(244,243,238,0.14)] bg-[#050506]/70 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{
              backgroundColor: release.accentColor,
              boxShadow: isPlaying ? `0 0 14px ${release.accentColor}` : 'none',
            }}
          />
          <span className="font-mono-meta text-[10px] text-[#F4F3EE]">
            VINYL PLAYBACK · {isPlaying ? 'NOW SPINNING' : 'PAUSED'}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-10 px-4 inline-flex items-center gap-2 border border-[rgba(244,243,238,0.28)] hover:bg-[#D90429] hover:border-[#D90429] transition-colors font-mono-meta text-[10px] text-[#F4F3EE]"
        >
          <X size={15} />
          <span>CLOSE [ESC]</span>
        </button>
      </div>

      {/* Center Turntable Stage: Giant Spinning Vinyl behind + Album Cover right on top */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-10 gap-8">
        <div className="relative w-[min(86vw,440px)] h-[min(86vw,440px)] flex items-center justify-center">
          {/* Spinning Grooved Vinyl Record (BACKGROUND) */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              background:
                'repeating-radial-gradient(circle at center, #0c0c10 0px, #0c0c10 3px, #1e1e26 4.5px, #09090d 6.5px)',
              border: `2px solid ${release.accentColor}66`,
              boxShadow: `0 30px 90px rgba(0,0,0,0.92), 0 0 80px ${release.accentColor}30`,
              animation: 'vinyl-spin 6.5s linear infinite',
              animationPlayState: isPlaying ? 'running' : 'paused',
            }}
          >
            {/* Light reflection sweep across grooves */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.1) 28deg, transparent 60deg, transparent 180deg, rgba(255,255,255,0.08) 208deg, transparent 240deg)',
              }}
            />
          </div>

          {/* Pulsing Ring Glow */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-10px',
              borderRadius: '50%',
              border: `1px solid ${release.accentColor}`,
              opacity: isPlaying ? 0.55 : 0.18,
              transform: isPlaying ? 'scale(1.03)' : 'scale(1)',
              transition: 'all 0.5s ease',
            }}
          />

          {/* Album Cover Image RIGHT ON TOP (CENTER FRONT) */}
          <div
            className="relative z-10 w-[56%] h-[56%] overflow-hidden border-2 shadow-2xl bg-[#0A0A0D]"
            style={{
              borderColor: release.accentColor,
              boxShadow: `0 22px 60px rgba(0,0,0,0.95), 0 0 36px ${release.accentColor}44`,
            }}
          >
            {release.artworkUrl ? (
              <img
                src={release.artworkUrl}
                alt={`${release.title} album cover`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Disc3 size={48} style={{ color: release.accentColor }} />
              </div>
            )}
          </div>

          {/* Pivoting Metallic Turntable Tonearm */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute z-20"
            style={{
              top: '4%',
              right: '-6%',
              width: '140px',
              height: '6px',
              background: 'linear-gradient(90deg, #6e6e75, #f4f3ee, #8a8a8e)',
              transformOrigin: 'right center',
              transform: isPlaying ? 'rotate(-34deg)' : 'rotate(-68deg)',
              transition: 'transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)',
              boxShadow: '0 8px 20px rgba(0,0,0,0.8)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: '-10px',
                top: '-5px',
                width: '18px',
                height: '16px',
                backgroundColor: release.accentColor,
              }}
            />
          </div>
        </div>

        {/* Equalizer Pulse Bars */}
        <div className="flex items-end justify-center gap-1.5 h-8" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              style={{
                width: '4px',
                height: isPlaying ? `${28 + ((i * 19) % 72)}%` : '18%',
                backgroundColor: i % 3 === 0 ? release.accentColor : '#F4F3EE',
                opacity: isPlaying ? 0.92 : 0.3,
                transition: 'height 0.35s ease',
                animation: isPlaying ? `eq-bar 0.85s ease-in-out ${i * 0.06}s infinite alternate` : 'none',
              }}
            />
          ))}
        </div>

        {/* Track Title & Highlight Timestamp Controls */}
        <div className="text-center max-w-xl">
          <div className="font-mono-meta text-[10px] mb-2" style={{ color: release.accentColor }}>
            {release.index} · {release.label} · {release.highlightLabel}
          </div>
          <h2 className="font-display text-5xl sm:text-6xl text-[#F4F3EE] leading-[0.88]">
            {release.title}
          </h2>
          <p className="text-sm text-[#A1A1A8] mt-2">
            {release.youtubeId
              ? `Playing audio from ${formatTimestamp(activeSec)} via official YouTube source (vinyl visual mode).`
              : 'Direct YouTube audio ID pending artist upload — click below to search official release.'}
          </p>
        </div>

        {/* Primary Playback Controls + Separate YouTube Redirect Button */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            className="btn-crimson"
            style={{ backgroundColor: release.accentColor, borderColor: release.accentColor }}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
            <span>{isPlaying ? 'Pause Vinyl' : 'Play Vinyl'}</span>
          </button>

          {release.youtubeId && (
            <>
              <button
                type="button"
                onClick={() => jumpTo('highlight')}
                className={`btn-brutal ${startAt === 'highlight' ? 'border-[#D90429] text-[#F4F3EE]' : ''}`}
              >
                <Radio size={14} style={{ color: release.accentColor }} />
                <span>Highlight ({formatTimestamp(release.highlightStartSec)})</span>
              </button>
              <button
                type="button"
                onClick={() => jumpTo('intro')}
                className={`btn-brutal ${startAt === 'intro' ? 'border-[#D90429] text-[#F4F3EE]' : ''}`}
              >
                <RotateCcw size={14} />
                <span>From 0:00</span>
              </button>
            </>
          )}

          {ytRedirectUrl && (
            <a
              href={ytRedirectUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-brutal"
            >
              <span>Watch on YouTube</span>
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>

      {/* Bottom Keyframe Styles */}
      <style>{`
        @keyframes vinyl-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes eq-bar {
          0% { transform: scaleY(0.35); }
          100% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
};
