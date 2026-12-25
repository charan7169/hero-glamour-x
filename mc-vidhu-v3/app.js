const RELEASES = [
  { id: 'supreme', title: 'SUPREME', meta: '2026 · Debut · VA Records', art: './assets/releases/supreme/supreme-youtube-thumb.jpg', ytId: 'mm3ygIA1zTU', startSec: 20, cue: '0:20' },
  { id: 'soup', title: 'SOUP', meta: 'Prod. Yxung Miller · Kalpavrix', art: './assets/releases/soup/soup-youtube-thumb.jpg', ytId: '-vGcMlxfoPM', startSec: 42, cue: '0:42' },
  { id: 'yellinda-bande', title: 'YELLINDA BANDE', meta: 'MC VIDHU × Sattva · VA Records', art: './assets/releases/yellinda-bande/yellinda-bande-youtube-thumb.jpg', ytId: 'FZu8U7YO2to', startSec: 58, cue: '0:58' },
  { id: 'jalapeno', title: 'JALAPEÑO', meta: 'ft. Namitha Shetty · VA Records', art: './assets/releases/jalapeno/jalapeno-youtube-thumb.jpg', ytId: 'oWyrA6hYmKI', startSec: 34, cue: '0:34' },
  { id: 'samachara', title: 'SAMACHARA', meta: 'EP with Rhyzer · BENKI SHI', art: './assets/releases/samachara/samachara-square.jpg', ytId: 'gZsYha9pJqc', startSec: 26, cue: '0:26' },
  { id: 'stoned-asf', title: 'STONED ASF', meta: 'Prod. Rhyzer · Full Audio', art: './assets/releases/stoned-asf/stoned-asf-square.jpg', ytId: 'U6Oc0RkSxXo', startSec: 30, cue: '0:30' },
];

const VIDEOS = [
  { label: 'SUPREME · Official Video', yt: 'mm3ygIA1zTU', src: './assets/releases/supreme/supreme-youtube-thumb.jpg' },
  { label: 'SOUP · Official Video', yt: '-vGcMlxfoPM', src: './assets/releases/soup/soup-youtube-thumb.jpg' },
  { label: 'YELLINDA BANDE · Official Video', yt: 'FZu8U7YO2to', src: './assets/releases/yellinda-bande/yellinda-bande-youtube-thumb.jpg' },
  { label: 'YELLINDA BANDE · Teaser', yt: 'FIL1mCNQG4g', src: './assets/artist/real-stills/yellinda-teaser.jpg' },
  { label: 'SOUP · 4K Teaser', yt: 'NxVn6K8Mfm8', src: './assets/artist/real-stills/soup-teaser-4k.jpg' },
  { label: 'JALAPEÑO · Official Video', yt: 'oWyrA6hYmKI', src: './assets/releases/jalapeno/jalapeno-youtube-thumb.jpg' },
];

const COLLABS = [
  { name: 'VA RECORDS', role: 'Label / Studio Home', img: './assets/collaborators/mcvidhu-avatar.jpg', url: 'https://www.youtube.com/@mcvidhu' },
  { name: 'KALPAVRIX', role: 'Music Video Direction', img: './assets/collaborators/kalpavrix-avatar.jpg', url: 'https://www.youtube.com/@Kalpavrix' },
  { name: 'YXUNG MILLER', role: 'Music Producer', img: './assets/collaborators/yxungmiller-avatar.jpg', url: 'https://www.youtube.com/@YxungMiller' },
  { name: 'SATTVA', role: 'Artist / Collaborator', img: './assets/collaborators/sattva06-avatar.jpg', url: 'https://www.youtube.com/@Sattva06' },
  { name: 'RHYZER', role: 'Producer / Collaborator', img: './assets/collaborators/rhyzer2760-avatar.jpg', url: 'https://www.youtube.com/@rhyzer2760' },
  { name: 'NAMITHA SHETTY', role: 'Featured on JALAPEÑO', img: './assets/releases/jalapeno/jalapeno-youtube-thumb.jpg', url: 'https://www.youtube.com/watch?v=oWyrA6hYmKI' },
];

// Render Discography Grid
document.getElementById('discoGrid').innerHTML = RELEASES.map(
  (r) => `
  <article class="disco-card">
    <img src="${r.art}" alt="${r.title}" loading="lazy" />
    <div class="disco-meta">
      <h3>${r.title}</h3>
      <span>${r.meta}</span>
      <div class="disco-btns">
        <button class="d-play" data-id="${r.id}" type="button">▶ PLAY ${r.cue}</button>
        <a class="d-yt" href="https://www.youtube.com/watch?v=${r.ytId}&t=${r.startSec}s" target="_blank" rel="noreferrer">YT ↗</a>
      </div>
    </div>
  </article>
`
).join('');

// Render Videos Strip
document.getElementById('videosStrip').innerHTML = VIDEOS.map(
  (v) => `
  <button class="v-card" type="button" data-yt="${v.yt}" data-label="${v.label}">
    <img src="${v.src}" alt="${v.label}" loading="lazy" />
    <span>▶ ${v.label}</span>
  </button>
`
).join('');

// Render Collaborators
document.getElementById('networkGrid').innerHTML = COLLABS.map(
  (c) => `
  <a class="net-card" href="${c.url}" target="_blank" rel="noreferrer">
    <img src="${c.img}" alt="${c.name}" loading="lazy" />
    <div><h3>${c.name}</h3><span>${c.role}</span></div>
  </a>
`
).join('');

// Render Listen Modal List
document.getElementById('listenList').innerHTML = RELEASES.map(
  (r) => `
  <a class="sheet-item" href="https://www.youtube.com/watch?v=${r.ytId}" target="_blank" rel="noreferrer">
    <strong>${r.title}</strong>
    <span>— PLAY ↗</span>
  </a>
`
).join('');

// ================================================================
// ENTRY GATE PRELOADER
// ================================================================
const entryGate = document.getElementById('entryGate');
const entryPct = document.getElementById('entryPct');
let pct = 0;
const pctTimer = setInterval(() => {
  pct = Math.min(100, pct + 8);
  entryPct.textContent = `${String(pct).padStart(2, '0')}%`;
  if (pct >= 100) clearInterval(pctTimer);
}, 55);

const dismissGate = () => {
  entryGate.classList.add('entered');
  try { sessionStorage.setItem('mcvidhu_v3_entered', '1'); } catch {}
};
if (sessionStorage.getItem('mcvidhu_v3_entered')) entryGate.classList.add('entered');
document.getElementById('entryEnter').addEventListener('click', dismissGate);
document.getElementById('entrySkip').addEventListener('click', dismissGate);

// ================================================================
// CURTAIN MENU TOGGLE
// ================================================================
const curtainMenu = document.getElementById('curtainMenu');
const menuToggle = document.getElementById('menuToggle');
const toggleMenu = (force) => {
  const open = typeof force === 'boolean' ? force : !curtainMenu.classList.contains('open');
  curtainMenu.classList.toggle('open', open);
  curtainMenu.setAttribute('aria-hidden', String(!open));
  menuToggle.textContent = open ? 'CLOSE' : 'MENU';
  menuToggle.setAttribute('aria-expanded', String(open));
};
menuToggle.addEventListener('click', () => toggleMenu());
curtainMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => toggleMenu(false)));

// ================================================================
// MODALS (LISTEN + VIDEO LIGHTBOX)
// ================================================================
const listenModal = document.getElementById('listenModal');
const videoLightbox = document.getElementById('videoLightbox');
const lightboxStage = document.getElementById('lightboxStage');
const lightboxTitle = document.getElementById('lightboxTitle');

const openListen = () => { toggleMenu(false); listenModal.showModal(); };
document.getElementById('openListenNav').addEventListener('click', openListen);
document.getElementById('heroListenBtn').addEventListener('click', openListen);
document.getElementById('footerListenBtn').addEventListener('click', openListen);
document.getElementById('menuListenBtn').addEventListener('click', openListen);
document.getElementById('closeListenModal').addEventListener('click', () => listenModal.close());

document.getElementById('openDispatchNav').addEventListener('click', () => {
  document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('menuDispatchBtn').addEventListener('click', () => {
  toggleMenu(false);
  document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
});

// ================================================================
// AUDIO MINI-PLAYER ENGINE (no autoplay; auto-pauses when video opens!)
// ================================================================
let currentIdx = 0;
let isPlaying = false;
const audioSink = document.getElementById('audioSink');
const eqBars = document.getElementById('eqBars');
const mpCueLabel = document.getElementById('mpCueLabel');
const mpTrackName = document.getElementById('mpTrackName');

function syncAudioUI() {
  const r = RELEASES[currentIdx];
  mpTrackName.textContent = r.title;
  mpCueLabel.textContent = isPlaying ? `PLAYING · ${r.cue}` : 'STANDBY';
  eqBars.classList.toggle('on', isPlaying);
  document.querySelectorAll('.d-play').forEach((btn) => {
    const active = isPlaying && btn.dataset.id === r.id;
    const item = RELEASES.find((x) => x.id === btn.dataset.id);
    btn.classList.toggle('active', active);
    btn.textContent = active ? '❚❚ PAUSE' : `▶ PLAY ${item.cue}`;
  });
}

function stopAudio() {
  isPlaying = false;
  audioSink.innerHTML = '';
  syncAudioUI();
}

function playTrack(idx) {
  if (isPlaying && currentIdx === idx) { stopAudio(); return; }
  currentIdx = idx;
  isPlaying = true;
  const r = RELEASES[currentIdx];
  audioSink.innerHTML = `<iframe title="${r.title}" src="https://www.youtube-nocookie.com/embed/${r.ytId}?autoplay=1&start=${r.startSec}&rel=0" allow="autoplay; encrypted-media"></iframe>`;
  syncAudioUI();
}

document.querySelectorAll('.d-play').forEach((btn) => {
  btn.addEventListener('click', () => playTrack(RELEASES.findIndex((x) => x.id === btn.dataset.id)));
});
document.getElementById('mpPlayBtn').addEventListener('click', () => playTrack(currentIdx));
document.getElementById('mpNextBtn').addEventListener('click', () => {
  currentIdx = (currentIdx + 1) % RELEASES.length;
  if (isPlaying) { isPlaying = false; playTrack(currentIdx); } else { syncAudioUI(); }
});

document.querySelectorAll('.v-card').forEach((card) => {
  card.addEventListener('click', () => {
    stopAudio();
    lightboxTitle.textContent = card.dataset.label;
    lightboxStage.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${card.dataset.yt}?autoplay=1&rel=0" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>`;
    videoLightbox.showModal();
  });
});
document.getElementById('closeLightbox').addEventListener('click', () => {
  lightboxStage.innerHTML = '';
  videoLightbox.close();
});

// Contact form
document.querySelectorAll('.pill').forEach((p) => p.addEventListener('click', () => {
  document.querySelectorAll('.pill').forEach((x) => x.classList.remove('active'));
  p.classList.add('active');
}));
document.getElementById('dispatchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('formMsg').textContent = 'DISPATCH QUEUED (DEMO PREVIEW).';
});
['whatsappFooterBtn', 'menuWhatsapp'].forEach((id) => {
  document.getElementById(id).addEventListener('click', (e) => {
    e.preventDefault();
    alert('Placeholder: Official MC VIDHU WhatsApp opt-in link will be connected once provided.');
  });
});

// ================================================================
// ODOMETER YEAR ROLLER (true vertical digit-strip scrubbing!)
// ================================================================
const rollers = document.querySelectorAll('#odometer1 .odo-roller');
function setOdometer(yearStr) {
  const digits = yearStr.padStart(4, '0').split('');
  rollers.forEach((roller, idx) => {
    const d = parseInt(digits[idx], 10) || 0;
    roller.style.transform = `translateY(-${d}em)`;
  });
}
setOdometer('2017');

// ================================================================
// DYNAMIC NAV POLARITY (auto-flips light/dark ink under top bar!)
// ================================================================
const siteNav = document.getElementById('siteNav');
const polaritySections = document.querySelectorAll('[data-nav-polarity]');
function updatePolarity() {
  let polarity = 'light';
  polaritySections.forEach((sec) => {
    const r = sec.getBoundingClientRect();
    if (r.top <= 42 && r.bottom >= 42) polarity = sec.dataset.navPolarity;
  });
  siteNav.setAttribute('data-polarity', polarity);
}
window.addEventListener('scroll', updatePolarity, { passive: true });
updatePolarity();

// ================================================================
// LENIS + GSAP SCROLLTRIGGER CHOREOGRAPHY
// ================================================================
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReduced && window.Lenis) {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
}

if (!prefersReduced && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  // Hero shrink-into-crimson-frame on scroll
  gsap.to('#heroPinStage .hero-inner-frame', {
    scale: 0.91,
    borderWidth: '6px',
    ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  // Flanking MC / VIDHU wordmark parts horizontally on scroll
  gsap.to('#flankLeft', {
    xPercent: -35,
    ease: 'none',
    scrollTrigger: { trigger: '#portrait', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.to('#flankRight', {
    xPercent: 35,
    ease: 'none',
    scrollTrigger: { trigger: '#portrait', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Parallax images inside sketch frames & full-bleed breaks
  gsap.utils.toArray('.parallax-img').forEach((el) => {
    gsap.to(el, {
      yPercent: -10,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  gsap.to('.fb-parallax-img', {
    yPercent: 18,
    ease: 'none',
    scrollTrigger: { trigger: '.fb-parallax', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Odometer Year Triggers
  document.querySelectorAll('.tl-entry').forEach((entry) => {
    ScrollTrigger.create({
      trigger: entry,
      start: 'top 58%',
      end: 'bottom 42%',
      onEnter: () => setOdometer(entry.dataset.odo),
      onEnterBack: () => setOdometer(entry.dataset.odo),
    });
  });
}

syncAudioUI();
