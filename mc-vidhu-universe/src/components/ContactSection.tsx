import React, { useState } from 'react';
import { ArrowUpRight, Mail, FileText, MessageCircle, Check } from 'lucide-react';
import { ARTIST_IDENTITY } from '../data/catalog';
import { BrandMark } from './BrandMark';

const INQUIRY_CATEGORIES = [
  'Bookings',
  'Collaborations / Features',
  'Production',
  'Business',
  'Press / Media',
] as const;

export const ContactSection: React.FC = () => {
  const [category, setCategory] = useState<string>(INQUIRY_CATEGORIES[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <footer
      id="contact"
      aria-labelledby="contact-heading"
      className="relative bg-[#050506]/65 backdrop-blur-[3px] text-[#F4F3EE] pt-24 lg:pt-32 pb-28"
    >
      <div className="w-full px-5 lg:px-12 xl:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 pb-20 border-b border-[rgba(244,243,238,0.14)]">
          {/* Left Column: Signal, EPK & WhatsApp */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-10">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="font-mono-meta text-[11px] text-[#D90429]">07 / CONNECT</span>
                <span className="w-12 h-[1px] bg-[#D90429]" />
              </div>
              <h2
                id="contact-heading"
                className="font-display text-[#F4F3EE] leading-[0.88]"
                style={{ fontSize: 'clamp(3rem, 7vw, 6.2rem)' }}
              >
                BOOK THE <span className="text-[#D90429]">SIGNAL</span>
              </h2>
              <p className="text-sm lg:text-base text-[#C8C8CE] mt-4 max-w-lg leading-relaxed">
                For live bookings, features, production, business inquiries, or press/media. Direct email and clean social links — no live social feed embeds.
              </p>
            </div>

            {/* Direct Actions */}
            <div className="flex flex-col gap-3">
              <a
                href={`mailto:${ARTIST_IDENTITY.contactEmail}`}
                className="flex items-center justify-between p-4 border border-[rgba(244,243,238,0.18)] hover:border-[#D90429] transition-colors group"
              >
                <span className="inline-flex items-center gap-3 font-mono-meta text-xs text-[#F4F3EE]">
                  <Mail size={16} className="text-[#D90429]" />
                  {ARTIST_IDENTITY.contactEmail}
                </span>
                <ArrowUpRight size={15} className="text-[#6E6E75] group-hover:text-[#D90429]" />
              </a>

              <a
                id="whatsapp-placeholder"
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  alert('Placeholder: Artist WhatsApp opt-in / fan updates channel link will be inserted once provided by MC VIDHU.');
                }}
                className="flex items-center justify-between p-4 border border-[rgba(244,243,238,0.18)] hover:border-[#D90429] transition-colors group"
              >
                <span className="inline-flex items-center gap-3 font-mono-meta text-xs text-[#F4F3EE]">
                  <MessageCircle size={16} className="text-[#D90429]" />
                  WHATSAPP FAN UPDATES (LINK PENDING)
                </span>
                <ArrowUpRight size={15} className="text-[#6E6E75] group-hover:text-[#D90429]" />
              </a>

              <div className="flex items-center justify-between p-4 border border-[rgba(244,243,238,0.14)] bg-[#0A0A0D]/80 backdrop-blur-sm">
                <span className="inline-flex items-center gap-3 font-mono-meta text-xs text-[#A1A1A8]">
                  <FileText size={16} className="text-[#D90429]" />
                  INTERACTIVE EPK &amp; PDF (FULL BUILD)
                </span>
                <span className="font-mono-meta text-[9px] text-[#6E6E75]">
                  PHASE 02
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-4 border border-[rgba(244,243,238,0.14)] bg-[#050506]/70 backdrop-blur-sm">
                  <span className="font-mono-meta text-[9px] text-[#D90429] block mb-1">
                    SIGNAL STATUS
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono-meta text-[11px] text-[#F4F3EE]">
                    <span className="signal-dot" />
                    OPEN FOR BOOKINGS
                  </span>
                </div>
                <div className="p-4 border border-[rgba(244,243,238,0.14)] bg-[#050506]/70 backdrop-blur-sm">
                  <span className="font-mono-meta text-[9px] text-[#D90429] block mb-1">
                    DOMAIN / BASE
                  </span>
                  <span className="font-mono-meta text-[11px] text-[#F4F3EE]">
                    {ARTIST_IDENTITY.domainPreference}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form with 5 Required PDF Categories */}
          <div className="lg:col-span-7 border border-[rgba(244,243,238,0.2)] bg-[#0A0A0D]/90 backdrop-blur-sm p-6 sm:p-10 lg:p-12">
            {submitted ? (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center gap-5">
                <div className="w-14 h-14 rounded-full bg-[#D90429] flex items-center justify-center text-[#F4F3EE]">
                  <Check size={26} />
                </div>
                <h3 className="font-display text-4xl text-[#F4F3EE]">
                  TRANSMISSION QUEUED
                </h3>
                <p className="text-sm text-[#A1A1A8] max-w-md">
                  Demo preview only: your <span className="text-[#F4F3EE]">{category}</span> message from{' '}
                  <span className="text-[#F4F3EE]">{name}</span> was validated client-side. Production build connects directly to protected form delivery with spam protection.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="btn-brutal"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div>
                  <label className="font-mono-meta text-[10px] text-[#D90429] block mb-3">
                    INQUIRY CATEGORY
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {INQUIRY_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`px-3.5 py-2 font-mono-meta text-[10px] border transition-colors ${
                          category === cat
                            ? 'bg-[#D90429] border-[#D90429] text-[#F4F3EE]'
                            : 'border-[rgba(244,243,238,0.2)] text-[#A1A1A8] hover:border-[#F4F3EE] hover:text-[#F4F3EE]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="font-mono-meta text-[10px] text-[#A1A1A8] block mb-2"
                    >
                      Name / Organization *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full bg-[#050506] border border-[rgba(244,243,238,0.2)] focus:border-[#D90429] outline-none px-4 py-3 text-sm text-[#F4F3EE]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="font-mono-meta text-[10px] text-[#A1A1A8] block mb-2"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full bg-[#050506] border border-[rgba(244,243,238,0.2)] focus:border-[#D90429] outline-none px-4 py-3 text-sm text-[#F4F3EE]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="font-mono-meta text-[10px] text-[#A1A1A8] block mb-2"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Tell us about your ${category.toLowerCase()} inquiry...`}
                    className="w-full bg-[#050506] border border-[rgba(244,243,238,0.2)] focus:border-[#D90429] outline-none px-4 py-3 text-sm text-[#F4F3EE] resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button type="submit" className="btn-crimson">
                    <span>Transmit Inquiry</span>
                    <ArrowUpRight size={15} />
                  </button>
                  <span className="font-mono-meta text-[9px] text-[#6E6E75]">
                    DEMO FORM · CLIENT-SIDE PREVIEW
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Brand & Minimal Social Row */}
        <div className="pt-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <BrandMark size={32} withWordmark />

          <div className="flex flex-wrap items-center gap-6">
            {ARTIST_IDENTITY.socials
              .filter((s) => s.url.startsWith('http'))
              .map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] text-[#A1A1A8] hover:text-[#D90429] transition-colors"
                >
                  <span>{s.label}</span>
                  <ArrowUpRight size={13} />
                </a>
              ))}
          </div>

          <span className="font-mono-meta text-[10px] text-[#6E6E75]">
            © {new Date().getFullYear()} {ARTIST_IDENTITY.stageName} · {ARTIST_IDENTITY.domainPreference}
          </span>
        </div>
      </div>
    </footer>
  );
};
