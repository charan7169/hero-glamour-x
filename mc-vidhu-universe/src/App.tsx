import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Play, ExternalLink, Disc3 } from 'lucide-react';
import { ARTIST_IDENTITY, RELEASES, ReleaseItem, getFeaturedRelease } from './data/catalog';
import { Universe3DCanvas } from './components/Universe3DCanvas';
import { IntroSequence } from './components/IntroSequence';
import { CustomCursor } from './components/CustomCursor';
import { Navigation } from './components/Navigation';
import { Discography3D } from './components/Discography3D';
import { VideoArchive } from './components/VideoArchive';
import { StoryTimeline } from './components/StoryTimeline';
import { ContactSection } from './components/ContactSection';
import { ReleaseDetailModal } from './components/ReleaseDetailModal';
import { SeamlessAudioEngine } from './components/SeamlessAudioEngine';
import { FloatingMiniPlayer } from './components/FloatingMiniPlayer';
import { ambientSignal } from './utils/ambientSignal';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const featured = getFeaturedRelease();
  const rootRef = useRef<HTMLDivElement>(null);

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('mcvidhu_intro_seen');
    } catch {
      return true;
    }
  });
  const [activeSection, setActiveSection] = useState('hero');
  const [activeAlbum, setActiveAlbum] = useState<ReleaseItem>(featured);
  const [selectedRelease, setSelectedRelease] = useState<ReleaseItem | null>(null);
  const [playingRelease, setPlayingRelease] = useState<ReleaseItem | null>(null);
  const [isVinylPlaying, setIsVinylPlaying] = useState(false);
  const [playStartMode, setPlayStartMode] = useState<'highlight' | 'intro'>('highlight');
  const [audioCueKey, setAudioCueKey] = useState(0);
  const [playerTrack, setPlayerTrack] = useState<ReleaseItem>(featured);
  const [playerVisible, setPlayerVisible] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const handleIntroComplete = () => {
    try {
      sessionStorage.setItem('mcvidhu_intro_seen', '1');
    } catch {
      /* ignore */
    }
    setShowIntro(false);
  };

  const toggleSound = () => {
    if (soundEnabled) {
      ambientSignal.stop();
      setSoundEnabled(false);
    } else {
      ambientSignal.start();
      setSoundEnabled(true);
    }
  };

  const handlePlayVinyl = (release: ReleaseItem, startMode: 'highlight' | 'intro' = 'highlight') => {
    setActiveAlbum(release);
    setPlayerTrack(release);
    setPlayerVisible(true);

    // Clicking the same currently-playing release with the same cue toggles Pause/Play inline!
    if (playingRelease?.id === release.id && startMode === playStartMode && isVinylPlaying) {
      setIsVinylPlaying(false);
      return;
    }

    setPlayingRelease(release);
    setPlayStartMode(startMode);
    setAudioCueKey((k) => k + 1);
    setIsVinylPlaying(true);
  };

  // Open release with shareable URL hash (#/release/supreme) + pause background audio
  const handleOpenRelease = (release: ReleaseItem) => {
    setIsVinylPlaying(false);
    ambientSignal.stop();
    setSoundEnabled(false);
    setSelectedRelease(release);
    try {
      window.history.pushState({ releaseId: release.id }, '', `#/release/${release.id}`);
    } catch { /* ignore */ }
  };

  const handleCloseRelease = () => {
    setSelectedRelease(null);
    if (window.location.hash.startsWith('#/release/')) {
      try {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      } catch { /* ignore */ }
    }
  };

  // Support direct deep links (#/release/supreme) and browser back/forward buttons
  useEffect(() => {
    const syncFromHash = () => {
      const m = window.location.hash.match(/^#\/release\/([a-z0-9-]+)$/i);
      if (m) {
        const found = RELEASES.find((r) => r.id.toLowerCase() === m[1].toLowerCase());
        if (found) {
          setIsVinylPlaying(false);
          setSelectedRelease(found);
          return;
        }
      }
      setSelectedRelease(null);
    };
    syncFromHash();
    window.addEventListener('popstate', syncFromHash);
    window.addEventListener('hashchange', syncFromHash);
    return () => {
      window.removeEventListener('popstate', syncFromHash);
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, []);

  const handlePauseAllAudio = () => {
    setIsVinylPlaying(false);
    ambientSignal.stop();
    setSoundEnabled(false);
  };

  const handleNextTrack = () => {
    const idx = RELEASES.findIndex((r) => r.id === playerTrack.id);
    const next = RELEASES[(idx + 1) % RELEASES.length];
    setPlayerTrack(next);
    setActiveAlbum(next);
    if (isVinylPlaying) {
      setPlayingRelease(next);
      setPlayStartMode('highlight');
      setAudioCueKey((k) => k + 1);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // GSAP Scroll choreography & section telemetry observer
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Subtle mouse-responsive parallax inside Hero (zero React re-renders!)
    const heroEl = document.getElementById('hero');
    const onHeroMove = (e: PointerEvent) => {
      if (!heroEl) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      heroEl.style.setProperty('--hpx', nx.toFixed(3));
      heroEl.style.setProperty('--hpy', ny.toFixed(3));
    };
    window.addEventListener('pointermove', onHeroMove, { passive: true });

    const ctx = gsap.context(() => {

      // Hero portrait subtle parallax depth on scroll
      gsap.to('.hero-artist-img', {
        yPercent: 12,
        scale: 1.05,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Oversized typography counter-drift
      gsap.to('.hero-wordmark-drift', {
        yPercent: -18,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Kinetic scrubbed horizontal parallax drift on section display titles
      gsap.utils.toArray<HTMLElement>('.kinetic-heading').forEach((el, idx) => {
        gsap.fromTo(
          el,
          { xPercent: idx % 2 === 0 ? -4 : 4, opacity: 0.72 },
          {
            xPercent: idx % 2 === 0 ? 4 : -4,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          }
        );
      });

      // Reveal timeline chapters smoothly
      gsap.utils.toArray<HTMLElement>('.story-chapter').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 34,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        });
      });

      // Reveal takeover split elements
      gsap.from('.takeover-reveal', {
        opacity: 0,
        y: 36,
        stagger: 0.1,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#takeover',
          start: 'top 95%',
          once: true,
        },
      });
    }, rootRef);

    return () => {
      window.removeEventListener('pointermove', onHeroMove);
      ctx.revert();
    };
  }, []);

  // Deterministic active-section resolver (zero IntersectionObserver collisions at top or bottom!)
  useEffect(() => {
    const ids = ['hero', 'takeover', 'discography', 'videos', 'story', 'collaborations', 'contact'];
    const resolve = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

      // Strict top lock -> always Hero MV
      if (y < Math.min(220, window.innerHeight * 0.25)) {
        setActiveSection('hero');
        return;
      }
      // Strict bottom lock -> always Contact / Book the Signal
      if (maxScroll > 0 && y >= maxScroll - 140) {
        setActiveSection('contact');
        return;
      }

      // Otherwise pick the single section whose vertical span owns the viewport midpoint
      const mid = window.innerHeight * 0.45;
      let winner = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid && rect.bottom >= mid) {
          winner = id;
          break;
        }
      }
      setActiveSection(winner);
    };

    resolve();
    window.addEventListener('scroll', resolve, { passive: true });
    window.addEventListener('resize', resolve, { passive: true });
    return () => {
      window.removeEventListener('scroll', resolve);
      window.removeEventListener('resize', resolve);
    };
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => ambientSignal.stop();
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-[100svh] bg-[#050506] text-[#F4F3EE] overflow-x-hidden">
      {/* Persistent Section & Album Synced 3D WebGL World */}
      <Universe3DCanvas
        activeSection={activeSection}
        activeAlbum={activeAlbum}
        isVinylPlaying={isVinylPlaying}
      />

      {/* Subtle global film grain & vignette */}
      <div className="film-grain-overlay" aria-hidden="true" />
      <div className="vignette-overlay" aria-hidden="true" />

      {/* Desktop-only custom crimson cursor */}
      <CustomCursor />

      {/* Cinematic Preloader / Intro Sequence */}
      {showIntro && <IntroSequence onComplete={handleIntroComplete} />}

      {/* Experimental Navigation Rail + Mobile Drawer */}
      <Navigation
        activeSection={activeSection}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onNavigate={scrollToSection}
      />

      {/* Main Content Shell (no z-index stacking context so nested modals always render on top!) */}
      <main className="main-content-shell relative">
        {/* ============================================================
            01. CINEMATIC HERO SECTION
            ============================================================ */}
        <section
          id="hero"
          aria-label="MC VIDHU Hero"
          className="relative min-h-[100svh] flex flex-col justify-between pt-20 lg:pt-8 pb-8 px-5 lg:px-14 overflow-hidden border-b border-[rgba(244,243,238,0.14)]"
        >
          {/* Ambient crimson rim backlight behind artist */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 46% 52% at 50% 42%, rgba(217,4,41,0.28) 0%, rgba(120,2,20,0.08) 42%, rgba(5,5,6,0) 72%)',
            }}
          />

          {/* Top Telemetry Strip */}
          <div className="relative z-30 flex flex-wrap items-center justify-between gap-4 pt-2 md:pr-[340px]">
            <div className="flex items-center gap-3">
              <span className="signal-dot" />
              <span className="font-mono-meta text-[10px] sm:text-xs text-[#F4F3EE]">
                {ARTIST_IDENTITY.genre}
              </span>
            </div>
            <div className="flex items-center gap-5">
              <span className="hidden sm:inline font-mono-meta text-[10px] text-[#A1A1A8]">
                {ARTIST_IDENTITY.tagline}
              </span>
              <span className="font-mono-meta text-[10px] px-2.5 py-1 border border-[#D90429] text-[#D90429]">
                2026
              </span>
            </div>
          </div>

          {/* Center Layered 3D Composition: Eyes ABOVE oversized MC / VIDHU typography */}
          <div className="relative flex-1 flex flex-col items-center justify-center my-auto py-4 lg:py-0 min-h-[430px] sm:min-h-[520px] lg:min-h-[560px]">
            {/* Authentic Solo MC VIDHU Portrait — cleanly cropped, zero promo text, soft edge mask + crimson rim glow */}
            <div
              className="hero-enter-portrait absolute inset-x-0 top-0 bottom-0 flex items-center justify-center pointer-events-none z-20"
              style={{
                transform:
                  'translate3d(calc(var(--hpx, 0) * -10px), calc(var(--hpy, 0) * -6px), 0)',
                transition: 'transform 0.18s ease-out',
              }}
            >
              <img
                src="/assets/artist/portraits/hero-mcvidhu-solo.jpg"
                alt="MC VIDHU official portrait"
                className="hero-artist-img hero-portrait-mask h-[60vh] sm:h-[68vh] lg:h-[78vh] w-auto max-w-[92vw] object-contain object-top select-none"
              />
            </div>

            {/* Oversized Layered Display Typography — positioned cleanly below eye-line */}
            <div
              className="hero-wordmark-drift hero-enter-type relative z-10 w-full flex flex-col items-center justify-end mt-auto pb-2 sm:pb-6 lg:pb-8 pointer-events-none select-none"
              style={{
                transform:
                  'translate3d(calc(var(--hpx, 0) * 14px), calc(var(--hpy, 0) * 8px), 0)',
                transition: 'transform 0.22s ease-out',
              }}
            >
              <p className="font-mono-meta text-[10px] sm:text-xs text-[#D90429] mb-2 tracking-[0.26em] text-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                OFFICIAL ARTIST · {ARTIST_IDENTITY.label}
              </p>
              <h1
                className="font-display w-full text-center flex items-baseline justify-center gap-x-[0.14em] sm:gap-x-[0.22em] leading-[0.82] tracking-[-0.025em]"
                style={{
                  fontSize: 'clamp(3.6rem, 15.2vw, 13.8rem)',
                  textShadow: '0 22px 70px rgba(0,0,0,0.9)',
                }}
              >
                <span className="text-[#F4F3EE]">MC</span>
                <span className="text-[#D90429]">VIDHU</span>
              </h1>
            </div>
          </div>

          {/* Bottom Action & Scroll Bar */}
          <div className="relative z-30 flex flex-col gap-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
              <div className="lg:col-span-6">
                <p className="text-sm sm:text-base text-[#F4F3EE]/90 max-w-xl leading-relaxed font-light drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                  {ARTIST_IDENTITY.mantra} A dark, cinematic digital home for pen game, lyricism, experimentation, and the movement pushing Kannada hip-hop forward.
                </p>
              </div>
              <div className="lg:col-span-6 flex flex-wrap lg:justify-end gap-3">
                <button
                  type="button"
                  onClick={() => handlePlayVinyl(featured)}
                  data-cursor="PLAY"
                  className="btn-crimson"
                >
                  <Play size={14} fill="currentColor" />
                  <span>Play {featured.title} Vinyl</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('discography')}
                  className="btn-brutal"
                >
                  <Disc3 size={14} />
                  <span>Explore Universe</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[rgba(244,243,238,0.16)] pt-4 sm:pr-[410px]">
              <button
                type="button"
                onClick={() => scrollToSection('takeover')}
                className="inline-flex items-center gap-2 font-mono-meta text-[10px] text-[#A1A1A8] hover:text-[#F4F3EE] transition-colors"
              >
                <ArrowDown size={14} className="text-[#D90429] animate-bounce" />
                <span>Scroll to enter</span>
              </button>
              <div className="flex items-center gap-4">
                {ARTIST_IDENTITY.socials
                  .filter((s) => s.status === 'verified')
                  .map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="hidden sm:inline-flex items-center gap-1 font-mono-meta text-[10px] text-[#A1A1A8] hover:text-[#D90429] transition-colors"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight size={11} />
                    </a>
                  ))}
              </div>
            </div>
          </div>
        </section>

        {/* Kinetic Ticker Strip */}
        <div
          aria-hidden="true"
          className="border-b border-[rgba(244,243,238,0.14)] bg-[#D90429] text-[#F4F3EE] py-3 overflow-hidden"
        >
          <div className="marquee-track font-display text-2xl sm:text-3xl tracking-wider">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="mx-6 whitespace-nowrap">
                MC VIDHU IS MC VIDHU ★ SUPREME ★ YELLINDA BANDE ★ SOUP ★ KANNADA HIP-HOP ★ VA RECORDS
              </span>
            ))}
          </div>
        </div>

        {/* ============================================================
            02. LATEST RELEASE TAKEOVER (Swap via catalog.ts featured: true)
            ============================================================ */}
        <section
          id="takeover"
          aria-labelledby="takeover-heading"
          className="relative py-24 lg:py-36 border-b border-[rgba(244,243,238,0.14)] bg-[#050506]/35 backdrop-blur-[2px]"
        >
          <div className="w-full px-5 lg:px-12 xl:px-14">
            <div className="takeover-reveal flex flex-wrap items-center justify-between gap-4 mb-10">
              <div className="flex items-center gap-3">
                <span className="font-mono-meta text-[11px] text-[#D90429]">
                  02 / LATEST RELEASE TAKEOVER
                </span>
                <span className="w-12 h-[1px] bg-[#D90429]" />
              </div>
              <span className="font-mono-meta text-[10px] text-[#6E6E75]">
                VA RECORDS · {featured.year}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
              {/* Large Artwork Frame */}
              <div className="takeover-reveal lg:col-span-7">
                <button
                  type="button"
                  onClick={() => handleOpenRelease(featured)}
                  data-cursor="WATCH"
                  className="group relative block w-full aspect-[16/9] overflow-hidden border border-[rgba(244,243,238,0.22)] hover:border-[#D90429] transition-colors bg-[#050506]"
                >
                  <img
                    src={featured.artworkUrl ?? ''}
                    alt={`${featured.title} official music video artwork`}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050506]/80 via-transparent to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
                    <div>
                      <span className="font-mono-meta text-[10px] text-[#D90429] block">
                        {featured.releaseDate} · {featured.label}
                      </span>
                      <span className="font-display text-3xl sm:text-4xl text-[#F4F3EE]">
                        WATCH OFFICIAL VIDEO
                      </span>
                    </div>
                    <span className="w-14 h-14 rounded-full bg-[#D90429] text-[#F4F3EE] flex items-center justify-center group-hover:scale-110 transition-transform shrink-0">
                      <Play size={22} fill="currentColor" className="ml-0.5" />
                    </span>
                  </div>
                </button>
              </div>

              {/* Release Manifesto & Streaming */}
              <div className="takeover-reveal lg:col-span-5 flex flex-col gap-6">
                <span className="font-mono-meta text-[10px] px-3 py-1 bg-[#D90429] text-[#F4F3EE] self-start">
                  FEATURED DEBUT · {featured.year}
                </span>
                <h2
                  id="takeover-heading"
                  className="kinetic-heading font-display text-[#F4F3EE] leading-[0.84]"
                  style={{ fontSize: 'clamp(4rem, 10vw, 8.2rem)' }}
                >
                  {featured.title}
                </h2>
                <p className="text-sm sm:text-base text-[#A1A1A8] leading-relaxed">
                  {featured.notes} Official music video published on MC VIDHU’s YouTube channel under {featured.label}.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleOpenRelease(featured)}
                    className="btn-crimson"
                  >
                    <span>Open Release Page</span>
                    <ArrowUpRight size={15} />
                  </button>
                  {featured.streaming.map((link) => (
                    <a
                      key={link.platform}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-brutal"
                    >
                      <span>{link.platform}</span>
                      <ExternalLink size={13} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            03. SIGNATURE INTERACTION: 3D VINYL & SLEEVE UNIVERSE
            ============================================================ */}
        <Discography3D
          onSelectRelease={handleOpenRelease}
          onPlayVinyl={handlePlayVinyl}
          playingReleaseId={playingRelease?.id ?? null}
          isVinylPlaying={isVinylPlaying}
          startMode={playStartMode}
          onActiveAlbumChange={setActiveAlbum}
        />

        {/* ============================================================
            04. OFFICIAL MUSIC VIDEO FILM STRIP
            ============================================================ */}
        <VideoArchive onOpenRelease={handleOpenRelease} onVideoStart={handlePauseAllAudio} />

        {/* ============================================================
            05 & 06. ARTIST STORY, TIMELINE & COLLABORATOR UNIVERSE
            ============================================================ */}
        <StoryTimeline onSelectRelease={handleOpenRelease} onOpenDetail={handlePauseAllAudio} />

        {/* ============================================================
            07. CONTACT, EPK, WHATSAPP & FOOTER
            ============================================================ */}
        <ContactSection />
      </main>

      {/* Reusable Individual Release Detail Experience */}
      <ReleaseDetailModal
        release={selectedRelease}
        onClose={handleCloseRelease}
        onSelectRelease={(r) => handleOpenRelease(r)}
      />

      {/* Zero-Pause Pre-buffered Seamless Crossfade Audio Engine (all 6 real tracks!) */}
      <SeamlessAudioEngine
        activeRelease={playingRelease}
        isPlaying={isVinylPlaying}
        startMode={playStartMode}
        cueNonce={audioCueKey}
      />

      {/* Persistent Floating Mini-Player ONLY (no autoplay, no fullscreen player) */}
      <FloatingMiniPlayer
        current={playerTrack}
        isPlaying={soundEnabled || isVinylPlaying}
        visible={playerVisible}
        onTogglePlay={() => handlePlayVinyl(playerTrack, playStartMode)}
        onNext={handleNextTrack}
        onOpenRelease={handleOpenRelease}
        onDismiss={() => setPlayerVisible(false)}
      />
    </div>
  );
}
