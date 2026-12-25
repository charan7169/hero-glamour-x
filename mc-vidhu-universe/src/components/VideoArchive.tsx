import React, { useState } from 'react';
import { Play, ExternalLink, Film } from 'lucide-react';
import { RELEASES, ReleaseItem } from '../data/catalog';

interface VideoArchiveProps {
  onOpenRelease: (release: ReleaseItem) => void;
  onVideoStart?: () => void;
}

/**
 * Cinematic Music Video Film Strip.
 * Prioritizes verified official YouTube music videos featuring MC VIDHU.
 * Click-to-load embeds (no autoplay audio, lightweight initial load).
 */
export const VideoArchive: React.FC<VideoArchiveProps> = ({ onOpenRelease, onVideoStart }) => {
  const verifiedVideos = RELEASES.filter((r) => r.youtubeId && r.artworkUrl);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  return (
    <section
      id="videos"
      aria-labelledby="videos-heading"
      className="relative py-24 lg:py-32 border-b border-[rgba(244,243,238,0.14)] bg-[#050506]/42 backdrop-blur-[2px]"
    >
      <div className="w-full px-5 lg:px-12 xl:px-14 mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="font-mono-meta text-[11px] text-[#D90429]">04 / FILM ARCHIVE</span>
            <span className="w-12 h-[1px] bg-[#D90429]" />
            <span className="font-mono-meta text-[11px] text-[#A1A1A8]">
              OFFICIAL MUSIC VIDEOS
            </span>
          </div>
          <h2
            id="videos-heading"
            className="kinetic-heading font-display text-[#F4F3EE]"
            style={{ fontSize: 'clamp(3rem, 8vw, 7rem)' }}
          >
            VISUAL <span className="text-stroke-crimson">TRANSMISSIONS</span>
          </h2>
        </div>

        <p className="text-sm text-[#A1A1A8] max-w-md leading-relaxed">
          Authentic official music videos featuring MC VIDHU, sourced directly from{' '}
          <a
            href="https://www.youtube.com/@mcvidhu"
            target="_blank"
            rel="noreferrer"
            className="text-[#F4F3EE] underline decoration-[#D90429] underline-offset-4 hover:text-[#D90429]"
          >
            @mcvidhu
          </a>
          . Click any frame to load the official YouTube embed on demand.
        </p>
      </div>

      {/* Film-strip Sprocket Frame Rail */}
      <div className="border-y border-[rgba(244,243,238,0.14)] bg-[#050506] py-3 overflow-hidden">
        <div className="flex gap-6 px-5 opacity-40 font-mono-meta text-[9px] text-[#A1A1A8] whitespace-nowrap">
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i}>■ 35MM · MC VIDHU · VA RECORDS · {String(i + 1).padStart(2, '0')}</span>
          ))}
        </div>
      </div>

      {/* Editorial Large-Scale Video Cards */}
      <div className="max-w-[1440px] mx-auto px-5 lg:px-14 py-12 flex flex-col gap-12">
        {verifiedVideos.map((video, idx) => {
          const isLoaded = activeVideoId === video.id;
          const isEven = idx % 2 === 1;

          return (
            <article
              key={video.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pb-12 border-b border-[rgba(244,243,238,0.1)] last:border-b-0 last:pb-0"
            >
              <div
                className={`lg:col-span-8 ${isEven ? 'lg:order-2' : ''}`}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border border-[rgba(244,243,238,0.2)] bg-[#0A0A0D] group">
                  {isLoaded && video.youtubeId ? (
                    <iframe
                      title={`${video.title} Official Music Video`}
                      src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <>
                      <img
                        src={video.artworkUrl ?? ''}
                        alt={`${video.title} official music video frame`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050506]/85 via-transparent to-[#050506]/25" />

                      <button
                        type="button"
                        onClick={() => {
                          onVideoStart?.();
                          setActiveVideoId(video.id);
                        }}
                        data-cursor="WATCH"
                        aria-label={`Play ${video.title} official music video`}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#D90429] text-[#F4F3EE] flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-300">
                          <Play size={26} fill="currentColor" className="ml-1" />
                        </span>
                      </button>

                      <div className="absolute top-3 left-3 flex items-center gap-2 font-mono-meta text-[9px] px-2.5 py-1 bg-[#050506]/85 border border-[rgba(244,243,238,0.2)] text-[#F4F3EE]">
                        <Film size={11} className="text-[#D90429]" />
                        <span>{video.roleLabel}</span>
                      </div>

                      <div className="absolute bottom-3 right-3 font-mono-meta text-[9px] px-2 py-0.5 bg-[#050506]/85 text-[#A1A1A8]">
                        16:9 · YOUTUBE EMBED
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div
                className={`lg:col-span-4 flex flex-col gap-5 ${isEven ? 'lg:order-1' : ''}`}
              >
                <div className="font-mono-meta text-[10px] text-[#D90429]">
                  REEL {video.index} · {video.label} · {video.year}
                </div>
                <h3 className="font-display text-5xl sm:text-6xl text-[#F4F3EE] leading-[0.88]">
                  {video.title}
                </h3>
                <p className="text-sm text-[#A1A1A8] leading-relaxed">
                  {video.subtitle}. Collaborators: {video.collaborators.join(', ')}.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenRelease(video)}
                    className="btn-crimson"
                  >
                    <span>Release Details</span>
                  </button>
                  {video.youtubeUrl && (
                    <a
                      href={video.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-brutal"
                    >
                      <span>YouTube</span>
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
