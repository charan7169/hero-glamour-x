import React, { useEffect, useState } from 'react';
import { X, Play, ExternalLink, Disc3, CheckCircle2, Clock } from 'lucide-react';
import { ReleaseItem, RELEASES } from '../data/catalog';
import { ModalWebGLBackdrop } from './ModalWebGLBackdrop';

interface ReleaseDetailModalProps {
  release: ReleaseItem | null;
  onClose: () => void;
  onSelectRelease: (release: ReleaseItem) => void;
}

/**
 * Reusable Individual Release Detail Experience (PDF Page 3 & 4 Requirement).
 * - Cover art, title, release date, verified credits, click-to-load YouTube video & streaming links
 * - NO invented lyrics (explicitly not required by PDF)
 * - NO autoplay video or audio
 */
export const ReleaseDetailModal: React.FC<ReleaseDetailModalProps> = ({
  release,
  onClose,
  onSelectRelease,
}) => {
  const [videoLoaded, setVideoLoaded] = useState(false);

  useEffect(() => {
    setVideoLoaded(false);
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

  const related = RELEASES.filter((r) => r.id !== release.id).slice(0, 3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-detail-title"
      className="fixed inset-0 z-[9600] bg-[#050506] overflow-y-auto pt-20"
    >
      {/* Live WebGL animated rings backdrop tinted to the exact release accent color */}
      <ModalWebGLBackdrop variant="rings" accentColor={release.accentColor} />

      {/* Fixed Top Bar — ALWAYS visible at top-right! */}
      <div className="fixed top-0 left-0 right-0 z-[9900] flex items-center justify-between px-5 lg:px-12 h-16 bg-[#050506]/95 backdrop-blur-md border-b border-[rgba(244,243,238,0.2)]">
        <div className="flex items-center gap-3">
          <span className="font-mono-meta text-xs text-[#D90429]">
            RELEASE {release.index}
          </span>
          <span className="text-[#6E6E75]">/</span>
          <span className="font-mono-meta text-xs text-[#F4F3EE]">
            {release.title}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close release detail"
          className="h-10 px-5 flex items-center gap-2 bg-[#D90429] border border-[#D90429] hover:bg-[#F4F3EE] hover:text-[#050506] hover:border-[#F4F3EE] transition-colors font-mono-meta text-xs font-bold text-[#F4F3EE]"
        >
          <X size={16} />
          <span>CLOSE</span>
        </button>
      </div>

      <div className="relative z-10 max-w-[1320px] mx-auto px-5 lg:px-12 py-10 lg:py-16">
        {/* Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Artwork / Click-to-Load Official Video */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="relative aspect-[16/9] w-full overflow-hidden border border-[rgba(244,243,238,0.2)] bg-[#0A0A0D]">
              {videoLoaded && release.youtubeId ? (
                <iframe
                  title={`${release.title} Official Music Video`}
                  src={`https://www.youtube-nocookie.com/embed/${release.youtubeId}?autoplay=1&rel=0`}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : release.artworkUrl ? (
                <>
                  <img
                    src={release.artworkUrl}
                    alt={`${release.title} official video thumbnail`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050506]/85 via-[#050506]/20 to-transparent" />
                  {release.youtubeId && (
                    <button
                      type="button"
                      onClick={() => setVideoLoaded(true)}
                      data-cursor="WATCH"
                      className="absolute inset-0 flex flex-col items-center justify-center gap-3 group"
                    >
                      <span className="w-20 h-20 rounded-full bg-[#D90429] text-[#F4F3EE] flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                        <Play size={28} fill="currentColor" className="ml-1" />
                      </span>
                      <span className="font-mono-meta text-[10px] px-3 py-1 bg-[#050506]/85 border border-[rgba(244,243,238,0.25)] text-[#F4F3EE]">
                        LOAD OFFICIAL YOUTUBE VIDEO
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div
                  className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${release.accentColor}44 0%, #09090C 75%)`,
                  }}
                >
                  <Disc3 size={48} className="text-[#D90429] mb-4" />
                  <div className="font-display text-5xl text-[#F4F3EE] mb-2">
                    {release.title}
                  </div>
                  <p className="font-mono-meta text-[10px] text-[#A1A1A8] max-w-sm">
                    {release.artworkNote}
                  </p>
                </div>
              )}
            </div>
            <p className="font-mono-meta text-[10px] text-[#6E6E75]">
              {release.artworkNote}
            </p>
          </div>

          {/* Metadata & Streaming */}
          <div className="lg:col-span-5 flex flex-col gap-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="font-mono-meta text-[10px] px-2.5 py-1 bg-[#D90429] text-[#F4F3EE]">
                  {release.type}
                </span>
                <span className="font-mono-meta text-[10px] px-2.5 py-1 border border-[rgba(244,243,238,0.2)] text-[#A1A1A8]">
                  {release.releaseDate}
                </span>
                <span className="font-mono-meta text-[10px] px-2.5 py-1 border border-[rgba(244,243,238,0.2)] text-[#A1A1A8]">
                  {release.label}
                </span>
              </div>

              <h2
                id="release-detail-title"
                className="font-display text-5xl sm:text-7xl text-[#F4F3EE] leading-[0.86]"
              >
                {release.title}
              </h2>
              <p className="text-base text-[#A1A1A8] mt-3">{release.subtitle}</p>
              <p className="text-xs text-[#6E6E75] mt-2 leading-relaxed">
                {release.releaseDateNote}
              </p>
            </div>

            {/* Streaming Links */}
            <div className="border-t border-[rgba(244,243,238,0.14)] pt-6">
              <div className="font-mono-meta text-[10px] text-[#D90429] mb-3">
                STREAM &amp; WATCH
              </div>
              <div className="flex flex-wrap gap-2.5">
                {release.streaming.map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className={link.status === 'verified' ? 'btn-crimson' : 'btn-brutal'}
                  >
                    <span>{link.platform}</span>
                    <ExternalLink size={13} />
                  </a>
                ))}
              </div>
            </div>

            {/* Verified Credits */}
            <div className="border-t border-[rgba(244,243,238,0.14)] pt-6">
              <div className="font-mono-meta text-[10px] text-[#D90429] mb-3">
                CREDITS &amp; VERIFICATION
              </div>
              <div className="flex flex-col divide-y divide-[rgba(244,243,238,0.08)]">
                {release.credits.map((c) => (
                  <div key={c.role} className="py-2.5 flex items-center justify-between gap-4">
                    <span className="font-mono-meta text-[10px] text-[#6E6E75]">
                      {c.role}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm text-[#F4F3EE]">
                      {c.name}
                      {c.verified ? (
                        <CheckCircle2 size={13} className="text-[#D90429]" />
                      ) : (
                        <Clock size={13} className="text-[#6E6E75]" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Tracklist (e.g. SAMACHARA EP) */}
            {release.tracklist && (
              <div className="border-t border-[rgba(244,243,238,0.14)] pt-6">
                <div className="font-mono-meta text-[10px] text-[#D90429] mb-3">
                  TRACKLIST (PUBLIC LISTING)
                </div>
                <ol className="flex flex-col gap-2">
                  {release.tracklist.map((track, idx) => (
                    <li
                      key={track}
                      className="flex items-center gap-4 text-sm text-[#F4F3EE] border border-[rgba(244,243,238,0.1)] px-4 py-2.5"
                    >
                      <span className="font-mono-meta text-[10px] text-[#D90429]">
                        0{idx + 1}
                      </span>
                      <span>{track}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* Related Releases */}
        <div className="mt-16 pt-10 border-t border-[rgba(244,243,238,0.14)]">
          <div className="font-mono-meta text-[10px] text-[#A1A1A8] mb-5">
            MORE IN THE UNIVERSE
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRelease(item)}
                className="group text-left p-4 border border-[rgba(244,243,238,0.14)] hover:border-[#D90429] transition-colors flex items-center gap-4"
              >
                <div className="w-16 h-16 shrink-0 bg-[#111115] overflow-hidden border border-[rgba(244,243,238,0.12)]">
                  {item.artworkUrl ? (
                    <img
                      src={item.artworkUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ backgroundColor: `${item.accentColor}44` }}
                    >
                      <Disc3 size={20} className="text-[#F4F3EE]" />
                    </div>
                  )}
                </div>
                <div>
                  <span className="font-mono-meta text-[9px] text-[#D90429] block">
                    {item.index} · {item.type}
                  </span>
                  <span className="font-display text-2xl text-[#F4F3EE] group-hover:text-[#D90429] transition-colors">
                    {item.title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
