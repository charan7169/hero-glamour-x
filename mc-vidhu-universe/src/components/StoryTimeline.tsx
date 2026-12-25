import React, { useEffect, useState } from 'react';
import { ArrowUpRight, X, ChevronLeft, ChevronRight, Disc3 } from 'lucide-react';
import {
  ARTIST_IDENTITY,
  TIMELINE_CHAPTERS,
  COLLABORATORS,
  RELEASES,
  TimelineChapter,
  CollaboratorNode,
  ReleaseItem,
} from '../data/catalog';
import { ModalWebGLBackdrop } from './ModalWebGLBackdrop';

interface StoryTimelineProps {
  onSelectRelease?: (release: ReleaseItem) => void;
  onOpenDetail?: () => void;
}

const CHAPTER_IMAGE_MAP: Record<string, string> = {
  'era-2017': '/assets/story/2017-notebook.jpg',
  'era-2019': '/assets/story/2019-bedroom-studio.jpg',
  'era-reels': '/assets/artist/real-stills/yellinda-teaser.jpg',
  'era-2026': '/assets/artist/real-stills/supreme-frame-1.jpg',
  'era-next': '/assets/story/horizon-front-row.jpg',
};

const AUTHENTIC_STILLS = [
  {
    src: '/assets/artist/real-stills/yellinda-teaser.jpg',
    label: 'YELLINDA BANDE · Official Teaser',
    sourceUrl: 'https://www.youtube.com/watch?v=FIL1mCNQG4g',
  },
  {
    src: '/assets/artist/real-stills/soup-teaser-4k.jpg',
    label: 'SOUP · Official 4K Teaser',
    sourceUrl: 'https://www.youtube.com/watch?v=NxVn6K8Mfm8',
  },
  {
    src: '/assets/artist/real-stills/supreme-frame-1.jpg',
    label: 'SUPREME · Official Video Frame',
    sourceUrl: 'https://www.youtube.com/watch?v=mm3ygIA1zTU',
  },
  {
    src: '/assets/artist/real-stills/supreme-frame-2.jpg',
    label: 'SUPREME · Performance Frame',
    sourceUrl: 'https://www.youtube.com/watch?v=mm3ygIA1zTU',
  },
  {
    src: '/assets/releases/stoned-asf/stoned-asf-youtube-thumb.jpg',
    label: 'STONED AF · Official Teaser Still',
    sourceUrl: 'https://www.youtube.com/watch?v=TThalKJanXM',
  },
  {
    src: '/assets/releases/jalapeno/jalapeno-youtube-thumb.jpg',
    label: 'JALAPEÑO · Official Video Still',
    sourceUrl: 'https://www.youtube.com/watch?v=oWyrA6hYmKI',
  },
];

const COLLAB_AVATAR_MAP: Record<string, { img: string; handle?: string; url?: string }> = {
  'va-records': {
    img: '/assets/collaborators/mcvidhu-avatar.jpg',
    handle: '@mcvidhu / VA Records',
    url: 'https://www.youtube.com/@mcvidhu',
  },
  kalpavrix: {
    img: '/assets/collaborators/kalpavrix-avatar.jpg',
    handle: '@Kalpavrix',
    url: 'https://www.youtube.com/@Kalpavrix',
  },
  'yxung-miller': {
    img: '/assets/collaborators/yxungmiller-avatar.jpg',
    handle: '@YxungMiller',
    url: 'https://www.youtube.com/@YxungMiller',
  },
  sattva: {
    img: '/assets/collaborators/sattva06-avatar.jpg',
    handle: '@Sattva06',
    url: 'https://www.youtube.com/@Sattva06',
  },
  rhyzer: {
    img: '/assets/collaborators/rhyzer2760-avatar.jpg',
    handle: '@rhyzer2760',
    url: 'https://www.youtube.com/@rhyzer2760',
  },
  'namitha-shetty': {
    img: '/assets/releases/jalapeno/jalapeno-youtube-thumb.jpg',
    handle: 'ft. on JALAPEÑO',
    url: 'https://www.youtube.com/watch?v=oWyrA6hYmKI',
  },
};

/**
 * Interactive Artist Story, Timeline Briefs & Collaborator Spotlight Universe.
 * Clicking ANY First Audience chapter OR ANY Collaborator node opens a dedicated
 * WebGL-backed brief screen with matching imagery & linked releases.
 */
export const StoryTimeline: React.FC<StoryTimelineProps> = ({ onSelectRelease, onOpenDetail }) => {
  const [activeChapter, setActiveChapter] = useState<TimelineChapter | null>(null);
  const [activeCollab, setActiveCollab] = useState<CollaboratorNode | null>(null);

  useEffect(() => {
    if (!activeChapter && !activeCollab) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveChapter(null);
        setActiveCollab(null);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeChapter, activeCollab]);

  const stepChapter = (dir: number) => {
    if (!activeChapter) return;
    const idx = TIMELINE_CHAPTERS.findIndex((c) => c.id === activeChapter.id);
    setActiveChapter(TIMELINE_CHAPTERS[(idx + dir + TIMELINE_CHAPTERS.length) % TIMELINE_CHAPTERS.length]);
  };

  const collabReleases = (node: CollaboratorNode): ReleaseItem[] => {
    return RELEASES.filter((r) =>
      node.releases.some((nr) => nr.toLowerCase() === r.title.toLowerCase())
    );
  };

  return (
    <>
      <section
        id="story"
        aria-labelledby="story-heading"
        className="relative py-24 lg:py-32 border-b border-[rgba(244,243,238,0.14)] bg-[#050506]/45 backdrop-blur-[2px]"
      >
        <div className="w-full px-5 lg:px-12 xl:px-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-16 lg:mb-24 items-end">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 mb-3">
                <span className="font-mono-meta text-[11px] text-[#D90429]">05 / THE STORY</span>
                <span className="w-12 h-[1px] bg-[#D90429]" />
                <span className="font-mono-meta text-[11px] text-[#A1A1A8]">
                  CLICK ANY CHAPTER TO EXPLORE
                </span>
              </div>
              <h2
                id="story-heading"
                className="kinetic-heading font-display text-[#F4F3EE]"
                style={{ fontSize: 'clamp(3rem, 8vw, 7rem)' }}
              >
                FIRST <span className="text-[#D90429]">AUDIENCE</span>
              </h2>
            </div>

            <div className="lg:col-span-5">
              <blockquote className="border-l-2 border-[#D90429] pl-6">
                <p className="font-editorial text-xl sm:text-2xl font-bold text-[#F4F3EE] leading-snug">
                  “{ARTIST_IDENTITY.quote}”
                </p>
                <footer className="font-mono-meta text-[10px] text-[#A1A1A8] mt-3">
                  — MC VIDHU · VERIFIED ARTIST BRIEF
                </footer>
              </blockquote>
            </div>
          </div>

          {/* Vision Spotlight Card */}
          <div className="mb-12 p-6 sm:p-8 border border-[#D90429]/60 bg-[#050506]/70 backdrop-blur-md grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4">
              <span className="font-mono-meta text-[10px] text-[#D90429] block mb-2">
                PERSONAL BENCHMARK · VERIFIED BRIEF
              </span>
              <h3 className="font-display text-3xl sm:text-4xl text-[#F4F3EE]">
                THE FRONT ROW GOAL
              </h3>
            </div>
            <div className="lg:col-span-8">
              <p className="text-base sm:text-lg text-[#F4F3EE]/90 leading-relaxed">
                “{ARTIST_IDENTITY.vision}”
              </p>
              <span className="font-mono-meta text-[10px] text-[#A1A1A8] block mt-3">
                {ARTIST_IDENTITY.influenceNote}
              </span>
            </div>
          </div>

          {/* Core Strengths Brutalist Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[rgba(244,243,238,0.14)] mb-16">
            {ARTIST_IDENTITY.coreStrengths.map((strength, idx) => (
              <div
                key={strength}
                className="p-5 border-b lg:border-b-0 border-r border-[rgba(244,243,238,0.14)] last:border-r-0 flex flex-col justify-between gap-4 overflow-hidden"
              >
                <span className="font-mono-meta text-[10px] text-[#D90429]">
                  0{idx + 1}
                </span>
                <span className="font-display text-xl sm:text-2xl xl:text-3xl text-[#F4F3EE] leading-tight break-words">
                  {strength}
                </span>
              </div>
            ))}
          </div>

          {/* Interactive Clickable Era Timeline */}
          <div className="flex flex-col divide-y divide-[rgba(244,243,238,0.14)] border-y border-[rgba(244,243,238,0.14)]">
            {TIMELINE_CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  onOpenDetail?.();
                  setActiveChapter(ch);
                }}
                data-cursor="OPEN"
                className="story-chapter group w-full text-left grid grid-cols-1 lg:grid-cols-12 gap-5 py-8 lg:py-10 items-start hover:bg-[#D90429]/10 transition-colors px-3 lg:px-5"
              >
                <div className="lg:col-span-3">
                  <span className="font-mono-meta text-[10px] text-[#D90429] block">
                    {ch.era}
                  </span>
                  <span className="font-display text-4xl sm:text-5xl text-[#F4F3EE] group-hover:text-[#D90429] transition-colors mt-1 block">
                    {ch.year}
                  </span>
                </div>

                <div className="lg:col-span-5">
                  <h3 className="font-display text-2xl sm:text-3xl text-[#F4F3EE] mb-2">
                    {ch.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#A1A1A8] leading-relaxed">
                    {ch.body}
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between gap-3 items-start lg:items-end">
                  {ch.quote && (
                    <p className="text-sm italic text-[#F4F3EE]/90 border-l border-[#D90429]/70 pl-4 lg:text-right lg:border-l-0 lg:border-r lg:pr-4">
                      “{ch.quote}”
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono-meta text-[10px] text-[#F4F3EE] border border-[rgba(244,243,238,0.22)] px-3 py-1.5 group-hover:border-[#D90429] group-hover:bg-[#D90429] transition-colors">
                    <span>Open Brief</span>
                    <ArrowUpRight size={13} />
                  </span>
                </div>
              </button>
            ))}
          </div>

          <p className="font-mono-meta text-[10px] text-[#6E6E75] mt-6">
            NOTE: Full biography and additional verified career milestones will be expanded directly by MC VIDHU in the production phase.
          </p>

          {/* Real Authentic Performance Stills & Official Teaser Archive from @mcvidhu */}
          <div className="mt-16 pt-12 border-t border-[rgba(244,243,238,0.14)]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <span className="font-mono-meta text-[10px] text-[#D90429] block mb-2">
                  AUTHENTIC ARCHIVE · @MCVIDHU
                </span>
                <h3 className="font-display text-3xl sm:text-5xl text-[#F4F3EE]">
                  REAL PERFORMANCE <span className="text-stroke-bone">STILLS</span>
                </h3>
              </div>
              <a
                href="https://www.youtube.com/@mcvidhu"
                target="_blank"
                rel="noreferrer"
                className="btn-brutal !py-2.5 !px-5"
              >
                <span>Source: @mcvidhu</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {AUTHENTIC_STILLS.map((still) => (
                <a
                  key={still.src}
                  href={still.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative aspect-[16/9] overflow-hidden border border-[rgba(244,243,238,0.18)] hover:border-[#D90429] bg-[#0A0A0D] transition-colors"
                >
                  <img
                    src={still.src}
                    alt={still.label}
                    loading="lazy"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#050506]/95 via-[#050506]/50 to-transparent flex items-center justify-between gap-2">
                    <span className="font-mono-meta text-[9px] text-[#F4F3EE]">
                      {still.label}
                    </span>
                    <ArrowUpRight size={14} className="text-[#D90429] shrink-0" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Collaborator Universe Section */}
      <section
        id="collaborations"
        aria-labelledby="collab-heading"
        className="relative py-24 lg:py-28 border-b border-[rgba(244,243,238,0.14)] bg-[#050506]/50 backdrop-blur-[2px]"
      >
        <div className="w-full px-5 lg:px-12 xl:px-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="font-mono-meta text-[11px] text-[#D90429]">06 / MOVEMENT</span>
                <span className="w-12 h-[1px] bg-[#D90429]" />
                <span className="font-mono-meta text-[11px] text-[#A1A1A8]">
                  CLICK ANY NODE TO INSPECT
                </span>
              </div>
              <h2
                id="collab-heading"
                className="font-display text-[#F4F3EE]"
                style={{ fontSize: 'clamp(2.8rem, 7vw, 6rem)' }}
              >
                COLLABORATOR <span className="text-stroke-bone">NETWORK</span>
              </h2>
            </div>
            <p className="text-sm text-[#A1A1A8] max-w-sm">
              Click any collaborator card to open their interactive WebGL spotlight with verified releases.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[rgba(244,243,238,0.14)]">
            {COLLABORATORS.map((node, i) => {
              const meta = COLLAB_AVATAR_MAP[node.id];
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                  onOpenDetail?.();
                  setActiveCollab(node);
                }}
                  data-cursor="INSPECT"
                  className="group text-left p-6 lg:p-8 border-r border-b border-[rgba(244,243,238,0.14)] hover:bg-[#D90429]/14 transition-colors flex flex-col justify-between gap-6"
                >
                  <div className="flex items-start justify-between gap-4 w-full">
                    <div className="flex items-center gap-3.5">
                      {meta?.img && (
                        <img
                          src={meta.img}
                          alt={`${node.name} official avatar`}
                          className="w-16 h-16 lg:w-20 lg:h-20 object-cover object-center border border-[rgba(244,243,238,0.25)] group-hover:border-[#D90429] transition-colors shrink-0 bg-[#111115]"
                        />
                      )}
                      <div>
                        <span className="font-mono-meta text-[10px] text-[#D90429] block">
                          NODE 0{i + 1}
                        </span>
                        {meta?.handle && (
                          <span className="font-mono-meta text-[9px] text-[#A1A1A8] block">
                            {meta.handle}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowUpRight size={16} className="text-[#6E6E75] group-hover:text-[#D90429] transition-colors shrink-0" />
                  </div>
                  <div>
                    <h3 className="font-display text-3xl lg:text-4xl text-[#F4F3EE] group-hover:text-[#D90429] transition-colors mb-1.5">
                      {node.name}
                    </h3>
                    <p className="font-mono-meta text-xs text-[#C8C8CE]">
                      {node.role}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[rgba(244,243,238,0.08)] w-full">
                    {node.releases.map((rel) => (
                      <span
                        key={rel}
                        className="font-mono-meta text-[9px] px-2 py-1 bg-[#111115] text-[#F4F3EE]"
                      >
                        {rel}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* WebGL-Backed FIRST AUDIENCE Chapter Brief Screen */}
      {activeChapter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeChapter.title} chapter brief`}
          className="fixed inset-0 z-[9600] bg-[#050506] overflow-y-auto pt-20"
        >
          <ModalWebGLBackdrop variant="waveform" accentColor="#D90429" />

          <div className="fixed top-0 left-0 right-0 z-[9900] flex items-center justify-between px-5 lg:px-12 h-16 bg-[#050506]/95 backdrop-blur-md border-b border-[rgba(244,243,238,0.2)]">
            <span className="font-mono-meta text-xs text-[#D90429]">
              {activeChapter.era} · {activeChapter.year}
            </span>
            <button
              type="button"
              onClick={() => setActiveChapter(null)}
              className="h-10 px-5 inline-flex items-center gap-2 bg-[#D90429] border border-[#D90429] hover:bg-[#F4F3EE] hover:text-[#050506] hover:border-[#F4F3EE] transition-colors font-mono-meta text-xs font-bold text-[#F4F3EE]"
            >
              <X size={16} />
              <span>CLOSE</span>
            </button>
          </div>

          <div className="relative z-10 max-w-[1180px] mx-auto px-5 lg:px-12 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center flex-1">
            <div className="lg:col-span-6">
              <div className="aspect-[16/10] w-full overflow-hidden border border-[#D90429]/60 bg-[#0A0A0D] shadow-2xl">
                <img
                  src={CHAPTER_IMAGE_MAP[activeChapter.id] || '/assets/releases/supreme/supreme-youtube-thumb.jpg'}
                  alt={activeChapter.title}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <span className="font-mono-meta text-[9px] text-[#A1A1A8] block mt-3">
                SOURCE: {activeChapter.verifiedSource}
              </span>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-6">
              <span className="font-mono-meta text-[10px] px-3 py-1 bg-[#D90429] text-[#F4F3EE] self-start">
                {activeChapter.era} · {activeChapter.year}
              </span>
              <h2 className="font-display text-5xl sm:text-6xl text-[#F4F3EE] leading-[0.88]">
                {activeChapter.title}
              </h2>
              <p className="text-base sm:text-lg text-[#F4F3EE]/90 leading-relaxed">
                {activeChapter.body}
              </p>
              {activeChapter.quote && (
                <blockquote className="border-l-2 border-[#D90429] pl-5 italic text-[#F4F3EE] text-lg">
                  “{activeChapter.quote}”
                </blockquote>
              )}

              <div className="flex items-center gap-3 pt-4">
                <button type="button" onClick={() => stepChapter(-1)} className="btn-brutal">
                  <ChevronLeft size={16} />
                  <span>Prev Era</span>
                </button>
                <button type="button" onClick={() => stepChapter(1)} className="btn-crimson">
                  <span>Next Era</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WebGL-Backed COLLABORATOR Spotlight Screen */}
      {activeCollab && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeCollab.name} collaborator spotlight`}
          className="fixed inset-0 z-[9600] bg-[#050506] overflow-y-auto pt-20"
        >
          <ModalWebGLBackdrop variant="constellation" accentColor="#D90429" />

          <div className="fixed top-0 left-0 right-0 z-[9900] flex items-center justify-between px-5 lg:px-12 h-16 bg-[#050506]/95 backdrop-blur-md border-b border-[rgba(244,243,238,0.2)]">
            <span className="font-mono-meta text-xs text-[#D90429]">
              COLLABORATOR SPOTLIGHT · VERIFIED CREDIT
            </span>
            <button
              type="button"
              onClick={() => setActiveCollab(null)}
              className="h-10 px-5 inline-flex items-center gap-2 bg-[#D90429] border border-[#D90429] hover:bg-[#F4F3EE] hover:text-[#050506] hover:border-[#F4F3EE] transition-colors font-mono-meta text-xs font-bold text-[#F4F3EE]"
            >
              <X size={16} />
              <span>CLOSE</span>
            </button>
          </div>

          <div className="relative z-10 max-w-[1180px] mx-auto px-5 lg:px-12 py-12 lg:py-20 flex-1 flex flex-col justify-center gap-10">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              {COLLAB_AVATAR_MAP[activeCollab.id]?.img && (
                <img
                  src={COLLAB_AVATAR_MAP[activeCollab.id].img}
                  alt={`${activeCollab.name} official portrait`}
                  className="w-28 h-28 sm:w-36 sm:h-36 object-cover object-center border-2 border-[#D90429] shadow-2xl shrink-0 bg-[#111115]"
                />
              )}
              <div>
                <span className="font-mono-meta text-[10px] px-3 py-1 bg-[#D90429] text-[#F4F3EE]">
                  {activeCollab.role}
                </span>
                <h2 className="font-display text-5xl sm:text-7xl text-[#F4F3EE] mt-4 leading-[0.86]">
                  {activeCollab.name}
                </h2>
                <div className="flex flex-wrap items-center gap-4 mt-3">
                  <p className="text-sm sm:text-base text-[#A1A1A8] max-w-xl">
                    Connected directly to MC VIDHU through {activeCollab.releases.length} verified release{activeCollab.releases.length > 1 ? 's' : ''}.
                  </p>
                  {COLLAB_AVATAR_MAP[activeCollab.id]?.url && (
                    <a
                      href={COLLAB_AVATAR_MAP[activeCollab.id].url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-brutal !py-2 !px-4"
                    >
                      <span>{COLLAB_AVATAR_MAP[activeCollab.id].handle}</span>
                      <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {collabReleases(activeCollab).map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    setActiveCollab(null);
                    onSelectRelease?.(rel);
                  }}
                  className="group text-left border border-[rgba(244,243,238,0.2)] hover:border-[#D90429] bg-[#0A0A0D]/85 backdrop-blur-sm overflow-hidden transition-colors"
                >
                  <div className="aspect-square w-full overflow-hidden bg-[#111115]">
                    {rel.artworkUrl ? (
                      <img
                        src={rel.artworkUrl}
                        alt={rel.title}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Disc3 size={36} className="text-[#D90429]" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <span className="font-mono-meta text-[9px] text-[#D90429] block">
                        {rel.index} · {rel.type}
                      </span>
                      <span className="font-display text-2xl text-[#F4F3EE]">
                        {rel.title}
                      </span>
                    </div>
                    <ArrowUpRight size={16} className="text-[#D90429]" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
