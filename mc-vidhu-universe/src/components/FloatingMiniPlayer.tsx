import React from 'react';
import { Play, Pause, SkipForward, ExternalLink, Disc3, X } from 'lucide-react';
import { ReleaseItem, RELEASES } from '../data/catalog';

interface FloatingMiniPlayerProps {
  current: ReleaseItem;
  isPlaying: boolean;
  visible: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onOpenRelease: (release: ReleaseItem) => void;
  onDismiss: () => void;
}

/**
 * Persistent Floating Mini-Player ONLY (PDF Page 3 & 4 requirement).
 * - Never autoplays audio on load
 * - Never expands into a full-screen player
 * - Clearly links to official YouTube / Apple Music streams (no fake playback of copyrighted tracks)
 */
export const FloatingMiniPlayer: React.FC<FloatingMiniPlayerProps> = ({
  current,
  isPlaying,
  visible,
  onTogglePlay,
  onNext,
  onOpenRelease,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="MC VIDHU Floating Mini-Player"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-[700] sm:w-[440px] bg-[#0A0A0D]/95 backdrop-blur-md border border-[rgba(244,243,238,0.24)] shadow-2xl"
    >
      {/* Top Crimson Signal Progress Strip */}
      <div className="w-full h-[2px] bg-[rgba(244,243,238,0.1)] overflow-hidden">
        <div
          style={{
            width: isPlaying ? '100%' : '18%',
            height: '100%',
            backgroundColor: '#D90429',
            transition: isPlaying ? 'width 12s linear' : 'width 0.3s ease',
          }}
        />
      </div>

      <div className="p-3 flex items-center gap-3">
        {/* Artwork Thumbnail */}
        <button
          type="button"
          onClick={() => onOpenRelease(current)}
          className="relative w-12 h-12 shrink-0 overflow-hidden border border-[rgba(244,243,238,0.18)] bg-[#111115]"
          aria-label={`Open ${current.title} release details`}
        >
          {current.artworkUrl ? (
            <img
              src={current.artworkUrl}
              alt={current.title}
              className={`w-full h-full object-cover ${isPlaying ? 'scale-105' : ''}`}
              style={{ transition: 'transform 0.4s ease' }}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ backgroundColor: `${current.accentColor}44` }}
            >
              <Disc3 size={18} className="text-[#F4F3EE]" />
            </div>
          )}
        </button>

        {/* Track Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                isPlaying ? 'bg-[#D90429] animate-pulse' : 'bg-[#6E6E75]'
              }`}
            />
            <span className="font-mono-meta text-[9px] text-[#A1A1A8] truncate">
              {isPlaying ? 'PLAYING' : 'STANDBY'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenRelease(current)}
            className="font-display text-lg text-[#F4F3EE] hover:text-[#D90429] transition-colors truncate block max-w-full text-left leading-tight"
          >
            {current.title}
          </button>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause ambient signal' : 'Play ambient signal preview'}
            title="Toggle optional low-frequency ambient signal"
            className="w-9 h-9 flex items-center justify-center bg-[#D90429] text-[#F4F3EE] hover:bg-[#F4F3EE] hover:text-[#050506] transition-colors"
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={`Next release (${RELEASES.length} total)`}
            className="w-9 h-9 flex items-center justify-center border border-[rgba(244,243,238,0.2)] text-[#F4F3EE] hover:border-[#D90429] transition-colors"
          >
            <SkipForward size={14} />
          </button>
          {current.youtubeUrl && (
            <a
              href={current.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Watch ${current.title} on YouTube`}
              title="Open official stream on YouTube"
              className="w-9 h-9 flex items-center justify-center border border-[rgba(244,243,238,0.2)] text-[#A1A1A8] hover:text-[#F4F3EE] hover:border-[#D90429] transition-colors"
            >
              <ExternalLink size={13} />
            </a>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Hide mini-player"
            className="w-7 h-9 flex items-center justify-center text-[#6E6E75] hover:text-[#F4F3EE]"
          >
            <X size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
