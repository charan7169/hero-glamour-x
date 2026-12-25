import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Disc3, Play, Pause, ArrowUpRight, RotateCcw } from 'lucide-react';
import { RELEASES, ReleaseItem, formatTimestamp } from '../data/catalog';

interface Discography3DProps {
  onSelectRelease: (release: ReleaseItem) => void;
  onPlayVinyl: (release: ReleaseItem, startMode?: 'highlight' | 'intro') => void;
  playingReleaseId: string | null;
  isVinylPlaying: boolean;
  startMode: 'highlight' | 'intro';
  onActiveAlbumChange?: (release: ReleaseItem) => void;
}

/**
 * Signature Interactive 3D Vinyl & Sleeve Universe.
 * - Drag horizontally or use arrow buttons / keyboard arrows to orbit releases
 * - Active sleeve pops forward and reveals a rotating crimson-center vinyl disc
 * - Accessible list/grid toggle provided as an alternative per prompt & PDF
 * - Touch-friendly on mobile without relying on hover
 */
export const Discography3D: React.FC<Discography3DProps> = ({
  onSelectRelease,
  onPlayVinyl,
  playingReleaseId,
  isVinylPlaying,
  startMode,
  onActiveAlbumChange,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');
  const dragStartX = useRef<number | null>(null);
  const [dragDelta, setDragDelta] = useState(0);

  const activeRelease = RELEASES[activeIndex];
  const total = RELEASES.length;

  const setActive = (nextIdx: number) => {
    const nextRelease = RELEASES[nextIdx];
    setActiveIndex(nextIdx);
    onActiveAlbumChange?.(nextRelease);
    // If vinyl playback is already active, seamlessly switch playback to the newly selected/swiped album!
    if (isVinylPlaying && playingReleaseId !== nextRelease.id) {
      onPlayVinyl(nextRelease, 'highlight');
    }
  };

  const step = (dir: number) => {
    const next = (activeIndex + dir + total) % total;
    setActive(next);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    setDragDelta(0);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    setDragDelta(e.clientX - dragStartX.current);
  };

  const handlePointerUp = () => {
    if (dragStartX.current === null) return;
    if (dragDelta < -55) step(1);
    else if (dragDelta > 55) step(-1);
    dragStartX.current = null;
    setDragDelta(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectRelease(activeRelease);
    }
  };

  return (
    <section
      id="discography"
      aria-labelledby="discography-heading"
      className="relative py-24 lg:py-32 border-b border-[rgba(244,243,238,0.14)] overflow-hidden"
      style={{
        background: `radial-gradient(ellipse 65% 55% at 50% 45%, ${activeRelease.accentColor}2A 0%, rgba(5,5,6,0.38) 72%)`,
        transition: 'background 0.65s ease',
      }}
    >
      {/* Section Header */}
      <div className="w-full px-5 lg:px-12 xl:px-14 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 lg:mb-16">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="font-mono-meta text-[11px] text-[#D90429]">03 / CATALOGUE</span>
            <span className="w-12 h-[1px] bg-[#D90429]" />
            <span className="font-mono-meta text-[11px] text-[#A1A1A8]">
              {RELEASES.length} VERIFIED ENTRIES
            </span>
          </div>
          <h2
            id="discography-heading"
            className="kinetic-heading font-display text-[#F4F3EE]"
            style={{ fontSize: 'clamp(3rem, 8vw, 7rem)' }}
          >
            VINYL <span className="text-stroke-bone">UNIVERSE</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex border border-[rgba(244,243,238,0.2)]">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`px-4 py-3 min-h-[44px] font-mono-meta text-[10px] transition-colors ${
                viewMode === '3d'
                  ? 'bg-[#D90429] text-[#F4F3EE]'
                  : 'text-[#A1A1A8] hover:text-[#F4F3EE]'
              }`}
            >
              3D ARCHIVE
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`px-4 py-3 min-h-[44px] font-mono-meta text-[10px] transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#D90429] text-[#F4F3EE]'
                  : 'text-[#A1A1A8] hover:text-[#F4F3EE]'
              }`}
            >
              INDEX GRID
            </button>
          </div>
        </div>
      </div>

      {viewMode === '3d' ? (
        <>
          {/* Interactive 3D Perspective Stage */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Interactive 3D discography carousel. Use left and right arrow keys to browse."
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            data-cursor="DRAG"
            className="relative h-[420px] sm:h-[480px] lg:h-[520px] w-full flex items-center justify-center select-none touch-pan-y outline-none"
            style={{ perspective: '1600px' }}
          >
            {RELEASES.map((release, idx) => {
              let offset = idx - activeIndex;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;

              const absOff = Math.abs(offset);
              const isActive = offset === 0;
              const isVisible = absOff <= 2;
              const isThisPlaying = isVinylPlaying && playingReleaseId === release.id;

              const translateX = offset * (typeof window !== 'undefined' && window.innerWidth < 640 ? 185 : 294) + dragDelta * 0.25;
              const translateZ = isActive ? 90 : -absOff * 190;
              const rotateY = offset * -32;
              const scale = isActive ? 1 : Math.max(0.68, 1 - absOff * 0.16);
              const opacity = isVisible ? (isActive ? 1 : Math.max(0.28, 0.72 - absOff * 0.2)) : 0;

              return (
                <div
                  key={release.id}
                  onClick={() => {
                    if (isActive) onPlayVinyl(release);
                    else setActive(idx);
                  }}
                  style={{
                    position: 'absolute',
                    width: 'min(72vw, 322px)',
                    aspectRatio: '1 / 1',
                    transformStyle: 'preserve-3d',
                    transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: 30 - absOff,
                    pointerEvents: isVisible ? 'auto' : 'none',
                    transition: dragStartX.current !== null
                      ? 'none'
                      : 'transform 0.7s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease',
                  }}
                  className="cursor-pointer group"
                >
                  {/* Sliding Vinyl Disc behind active sleeve — spins LIVE inline when playing! */}
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: '4%',
                      borderRadius: '50%',
                      background:
                        'repeating-radial-gradient(circle at center, #0e0e11 0px, #0e0e11 3px, #19191f 4px, #0b0b0e 6px)',
                      border: isThisPlaying ? `2px solid ${release.accentColor}` : '1px solid rgba(255,255,255,0.12)',
                      transform: isThisPlaying
                        ? 'translateX(56%)'
                        : isActive
                        ? 'translateX(44%)'
                        : 'translateX(0%)',
                      transition: 'transform 0.75s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease',
                      boxShadow: isThisPlaying
                        ? `0 24px 60px rgba(0,0,0,0.9), 0 0 42px ${release.accentColor}66`
                        : '0 24px 60px rgba(0,0,0,0.85)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background:
                          'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.12) 26deg, transparent 58deg, transparent 180deg, rgba(255,255,255,0.08) 208deg, transparent 240deg)',
                        animation: 'inline-vinyl-spin 4.2s linear infinite',
                        animationPlayState: isThisPlaying ? 'running' : 'paused',
                      }}
                    >
                      <div
                        style={{
                          width: '34%',
                          height: '34%',
                          borderRadius: '50%',
                          backgroundColor: release.accentColor,
                          border: '3px solid #050506',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <div className="w-3 h-3 rounded-full bg-[#050506]" />
                      </div>
                    </div>
                  </div>

                  {/* Physical Album Sleeve */}
                  <div
                    className="relative w-full h-full overflow-hidden border bg-[#0A0A0D]"
                    style={{
                      borderColor: isActive ? release.accentColor : 'rgba(244,243,238,0.2)',
                      boxShadow: isActive
                        ? `0 35px 80px rgba(0,0,0,0.9), 0 0 40px ${release.accentColor}2A`
                        : '0 20px 50px rgba(0,0,0,0.75)',
                    }}
                  >
                    {release.artworkUrl ? (
                      <img
                        src={release.artworkUrl}
                        alt={`${release.title} official artwork`}
                        draggable={false}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex flex-col justify-between p-6 relative"
                        style={{
                          background: `linear-gradient(145deg, ${release.accentColor}38 0%, #09090C 68%)`,
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-mono-meta text-[10px] text-[#F4F3EE]/80">
                            {release.index} · {release.type}
                          </span>
                          <Disc3 size={20} className="text-[#D90429]" />
                        </div>
                        <div>
                          <div className="font-display text-4xl sm:text-5xl text-[#F4F3EE] leading-[0.88] mb-2">
                            {release.title}
                          </div>
                          <div className="font-mono-meta text-[9px] text-[#A1A1A8]">
                            ARTWORK MASTER PENDING CLIENT
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Subtle Sleeve Overlay Label + Inline Play Indicator */}
                    <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#050506]/95 via-[#050506]/65 to-transparent flex items-end justify-between">
                      <div>
                        <span className="font-mono-meta text-[9px] block" style={{ color: isThisPlaying ? release.accentColor : '#D90429' }}>
                          {isThisPlaying ? `● PLAYING · ${formatTimestamp(startMode === 'highlight' ? release.highlightStartSec : 0)}` : `${release.index} / ${release.year}`}
                        </span>
                        <span className="font-display text-2xl text-[#F4F3EE]">
                          {release.title}
                        </span>
                      </div>
                      {isActive && (
                        <span
                          className="w-10 h-10 rounded-full flex items-center justify-center text-[#F4F3EE] shadow-lg transition-transform hover:scale-110"
                          style={{ backgroundColor: release.accentColor }}
                        >
                          {isThisPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Release Readout & Controls */}
          <div className="max-w-[1440px] mx-auto px-5 lg:px-14 mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-t border-[rgba(244,243,238,0.14)] pt-8">
              <div className="lg:col-span-5">
                <div className="font-mono-meta text-[10px] text-[#D90429] mb-1">
                  {activeRelease.type} · {activeRelease.label} · {activeRelease.year}
                </div>
                <h3 className="font-display text-4xl sm:text-5xl text-[#F4F3EE] mb-2">
                  {activeRelease.title}
                </h3>
                <p className="text-sm text-[#A1A1A8]">{activeRelease.subtitle}</p>
              </div>

              <div className="lg:col-span-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onPlayVinyl(activeRelease, 'highlight')}
                  data-cursor="PLAY"
                  className="btn-crimson"
                  style={{ backgroundColor: activeRelease.accentColor, borderColor: activeRelease.accentColor }}
                >
                  {isVinylPlaying && playingReleaseId === activeRelease.id ? (
                    <Pause size={14} />
                  ) : (
                    <Play size={14} fill="currentColor" />
                  )}
                  <span>
                    {isVinylPlaying && playingReleaseId === activeRelease.id
                      ? 'Pause Vinyl'
                      : activeRelease.youtubeId
                      ? `Play · ${formatTimestamp(activeRelease.highlightStartSec)}`
                      : 'Play Vinyl'}
                  </span>
                </button>
                {activeRelease.youtubeId && (
                  <button
                    type="button"
                    onClick={() => onPlayVinyl(activeRelease, 'intro')}
                    title="Restart from 0:00"
                    className="btn-brutal"
                  >
                    <RotateCcw size={13} />
                    <span>0:00</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectRelease(activeRelease)}
                  className="btn-brutal"
                >
                  <span>Details</span>
                  <ArrowUpRight size={14} />
                </button>
                {activeRelease.youtubeUrl && (
                  <a
                    href={
                      activeRelease.youtubeId
                        ? `https://www.youtube.com/watch?v=${activeRelease.youtubeId}&t=${activeRelease.highlightStartSec}s`
                        : activeRelease.youtubeUrl
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="btn-brutal"
                  >
                    <span>YouTube</span>
                    <ArrowUpRight size={13} />
                  </a>
                )}
              </div>

              <div className="lg:col-span-3 flex items-center lg:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous release"
                  className="w-12 h-12 flex items-center justify-center border border-[rgba(244,243,238,0.22)] hover:border-[#D90429] hover:bg-[#D90429] transition-colors text-[#F4F3EE]"
                >
                  <ChevronLeft size={20} />
                </button>
                <span className="font-mono-meta text-xs text-[#F4F3EE] px-2">
                  {activeRelease.index} / {String(total).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next release"
                  className="w-12 h-12 flex items-center justify-center border border-[rgba(244,243,238,0.22)] hover:border-[#D90429] hover:bg-[#D90429] transition-colors text-[#F4F3EE]"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Accessible Index Grid View */
        <div className="max-w-[1440px] mx-auto px-5 lg:px-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {RELEASES.map((release) => (
            <button
              key={release.id}
              type="button"
              onClick={() => onSelectRelease(release)}
              data-cursor="OPEN"
              className="group text-left border border-[rgba(244,243,238,0.14)] hover:border-[#D90429] bg-[#0A0A0D] transition-colors overflow-hidden flex flex-col"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-[#111115]">
                {release.artworkUrl ? (
                  <img
                    src={release.artworkUrl}
                    alt={`${release.title} cover artwork`}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-end p-5"
                    style={{
                      background: `linear-gradient(135deg, ${release.accentColor}40 0%, #09090C 72%)`,
                    }}
                  >
                    <span className="font-display text-3xl text-[#F4F3EE]">
                      {release.title}
                    </span>
                  </div>
                )}
                <span className="absolute top-3 left-3 font-mono-meta text-[9px] px-2.5 py-1 bg-[#050506]/85 text-[#F4F3EE] border border-[rgba(244,243,238,0.18)]">
                  {release.index} · {release.type}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-display text-3xl text-[#F4F3EE] group-hover:text-[#D90429] transition-colors">
                    {release.title}
                  </h3>
                  <p className="text-xs text-[#A1A1A8] mt-1">{release.subtitle}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[rgba(244,243,238,0.1)]">
                  <span className="font-mono-meta text-[10px] text-[#6E6E75]">
                    {release.year} · {release.label}
                  </span>
                  <ArrowUpRight size={15} className="text-[#D90429]" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
      <style>{`
        @keyframes inline-vinyl-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </section>
  );
};
