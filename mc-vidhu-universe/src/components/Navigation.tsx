import React, { useEffect, useState } from 'react';
import { Menu, X, Volume2, VolumeX, ArrowUpRight } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { ARTIST_IDENTITY, RELEASES } from '../data/catalog';

interface NavigationProps {
  activeSection: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onNavigate: (id: string) => void;
}

const NAV_ITEMS = [
  { id: 'hero', index: '01', label: 'SIGNAL', preview: '/assets/releases/supreme/supreme-youtube-thumb.jpg' },
  { id: 'takeover', index: '02', label: 'SUPREME', preview: '/assets/releases/supreme/supreme-youtube-thumb.jpg' },
  { id: 'discography', index: '03', label: 'DISCOGRAPHY', preview: '/assets/releases/soup/soup-youtube-thumb.jpg' },
  { id: 'videos', index: '04', label: 'VIDEOS', preview: '/assets/releases/yellinda-bande/yellinda-bande-youtube-thumb.jpg' },
  { id: 'story', index: '05', label: 'STORY & TIMELINE', preview: '/assets/releases/supreme/supreme-youtube-thumb.jpg' },
  { id: 'collaborations', index: '06', label: 'UNIVERSE', preview: '/assets/releases/yellinda-bande/yellinda-bande-youtube-thumb.jpg' },
  { id: 'contact', index: '07', label: 'CONTACT & EPK', preview: '/assets/releases/soup/soup-youtube-thumb.jpg' },
];

export const Navigation: React.FC<NavigationProps> = ({
  activeSection,
  soundEnabled,
  onToggleSound,
  onNavigate,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [hoverPreview, setHoverPreview] = useState<string>(NAV_ITEMS[0].preview);

  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docH > 0 ? Math.min(100, Math.round((window.scrollY / docH) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleLinkClick = (id: string) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      {/* Desktop Vertical Experimental Telemetry Rail */}
      <aside
        aria-label="Primary navigation rail"
        className="hidden lg:flex fixed top-0 left-0 h-screen z-[600] flex-col items-center justify-between py-5 border-r border-[rgba(244,243,238,0.14)] bg-[#050506]/90 backdrop-blur-md"
        style={{ width: 'var(--nav-rail-w)' }}
      >
        <button
          type="button"
          onClick={() => handleLinkClick('hero')}
          aria-label="MC VIDHU Home"
          className="hover:scale-105 transition-transform"
        >
          <BrandMark size={34} />
        </button>

        {/* Scroll progress vertical indicator */}
        <div className="flex flex-col items-center gap-4 my-auto">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            data-cursor="INDEX"
            className="w-10 h-10 flex items-center justify-center border border-[rgba(244,243,238,0.2)] hover:border-[#D90429] hover:bg-[#D90429] transition-colors text-[#F4F3EE]"
          >
            <Menu size={18} />
          </button>

          <div className="relative w-[1px] h-28 bg-[rgba(244,243,238,0.14)] overflow-hidden">
            <div
              style={{
                width: '100%',
                height: `${scrollPct}%`,
                backgroundColor: '#D90429',
                transition: 'height 0.12s linear',
              }}
            />
          </div>

          <span
            className="font-mono-meta text-[9px] text-[#A1A1A8]"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {String(scrollPct).padStart(2, '0')}% · {activeSection.toUpperCase()}
          </span>
        </div>

        {/* Global Sound ON/OFF control (OFF by default — never autoplays) */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute ambient signal audio' : 'Enable ambient signal audio'}
          title={soundEnabled ? 'Signal SFX: ON' : 'Signal SFX: OFF'}
          className={`w-10 h-10 flex items-center justify-center border transition-colors ${
            soundEnabled
              ? 'border-[#D90429] bg-[#D90429]/20 text-[#D90429]'
              : 'border-[rgba(244,243,238,0.18)] text-[#A1A1A8] hover:text-[#F4F3EE] hover:border-[#F4F3EE]'
          }`}
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </aside>

      {/* Mobile Touch-First Top Bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-[600] flex items-center justify-between px-4 h-16 bg-[#050506]/90 backdrop-blur-md border-b border-[rgba(244,243,238,0.14)]">
        <button
          type="button"
          onClick={() => handleLinkClick('hero')}
          aria-label="MC VIDHU Home"
        >
          <BrandMark size={30} withWordmark />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute signal audio' : 'Enable signal audio'}
            className={`w-11 h-11 flex items-center justify-center border ${
              soundEnabled
                ? 'border-[#D90429] text-[#D90429]'
                : 'border-[rgba(244,243,238,0.2)] text-[#F4F3EE]'
            }`}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="h-11 px-3.5 flex items-center gap-2 bg-[#D90429] text-[#F4F3EE] font-mono-meta text-[11px] font-bold"
          >
            <Menu size={16} />
            <span>MENU</span>
          </button>
        </div>
      </header>

      {/* Full-Screen Brutalist Index Overlay */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-[9500] bg-[#050506] text-[#F4F3EE] flex flex-col justify-between overflow-y-auto"
        >
          <div className="flex items-center justify-between px-5 lg:px-12 py-5 border-b border-[rgba(244,243,238,0.14)]">
            <BrandMark size={34} withWordmark />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className="h-11 px-4 flex items-center gap-2 border border-[rgba(244,243,238,0.28)] hover:bg-[#D90429] hover:border-[#D90429] transition-colors font-mono-meta text-[11px]"
            >
              <X size={16} />
              <span>CLOSE</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 px-5 lg:px-12 py-8 lg:py-12 gap-8 items-center">
            <nav className="lg:col-span-7 flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoverPreview(item.preview)}
                    onFocus={() => setHoverPreview(item.preview)}
                    onClick={() => handleLinkClick(item.id)}
                    className="group flex items-baseline gap-4 lg:gap-7 py-2 lg:py-3 text-left border-b border-[rgba(244,243,238,0.08)] hover:border-[#D90429] transition-colors"
                  >
                    <span className="font-mono-meta text-xs text-[#D90429]">
                      {item.index}
                    </span>
                    <span
                      className={`font-display text-4xl sm:text-6xl lg:text-7xl tracking-tight transition-transform duration-300 group-hover:translate-x-3 ${
                        isActive ? 'text-[#D90429]' : 'text-[#F4F3EE] group-hover:text-[#D90429]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Desktop Visual Preview Window */}
            <div className="hidden lg:flex lg:col-span-5 flex-col gap-4">
              <div className="relative aspect-[16/10] overflow-hidden border border-[rgba(244,243,238,0.2)] bg-[#0A0A0D]">
                <img
                  src={hoverPreview}
                  alt="Section preview"
                  className="w-full h-full object-cover opacity-85 transition-opacity duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050506]/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 flex items-center gap-2">
                  <span className="signal-dot" />
                  <span className="font-mono-meta text-[10px] text-[#F4F3EE]">
                    LIVE PREVIEW · {RELEASES.length} CATALOG ENTRIES
                  </span>
                </div>
              </div>
              <p className="font-mono-meta text-[10px] text-[#A1A1A8]">
                {ARTIST_IDENTITY.tagline}
              </p>
            </div>
          </div>

          {/* Bottom Social Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 lg:px-12 py-5 border-t border-[rgba(244,243,238,0.14)]">
            <div className="flex flex-wrap items-center gap-5">
              {ARTIST_IDENTITY.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target={s.url.startsWith('http') ? '_blank' : undefined}
                  rel={s.url.startsWith('http') ? 'noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] text-[#A1A1A8] hover:text-[#D90429] transition-colors"
                >
                  <span>{s.label}</span>
                  <ArrowUpRight size={13} />
                </a>
              ))}
            </div>
            <span className="font-mono-meta text-[10px] text-[#6E6E75]">
              {ARTIST_IDENTITY.domainPreference} · DEMO v1.0
            </span>
          </div>
        </div>
      )}
    </>
  );
};
