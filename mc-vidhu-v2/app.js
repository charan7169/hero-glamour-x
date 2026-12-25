const RELEASES = [
  {
    id: 'supreme',
    title: 'SUPREME',
    meta: '2026 · DEBUT · VA RECORDS',
    art: './assets/releases/supreme/supreme-youtube-thumb.jpg',
    ytId: 'mm3ygIA1zTU',
    startSec: 20,
    cue: '0:20',
  },
  {
    id: 'soup',
    title: 'SOUP',
    meta: 'PROD. YXUNG MILLER · KALPAVRIX',
    art: './assets/releases/soup/soup-youtube-thumb.jpg',
    ytId: '-vGcMlxfoPM',
    startSec: 42,
    cue: '0:42',
  },
  {
    id: 'yellinda-bande',
    title: 'YELLINDA BANDE',
    meta: 'MC VIDHU × SATTVA · VA RECORDS',
    art: './assets/releases/yellinda-bande/yellinda-bande-youtube-thumb.jpg',
    ytId: 'FZu8U7YO2to',
    startSec: 58,
    cue: '0:58',
  },
  {
    id: 'jalapeno',
    title: 'JALAPEÑO',
    meta: 'FT. NAMITHA SHETTY · VA RECORDS',
    art: './assets/releases/jalapeno/jalapeno-youtube-thumb.jpg',
    ytId: 'oWyrA6hYmKI',
    startSec: 34,
    cue: '0:34',
  },
  {
    id: 'samachara',
    title: 'SAMACHARA',
    meta: 'EP WITH RHYZER · BENKI SHI',
    art: './assets/releases/samachara/samachara-square.jpg',
    ytId: 'gZsYha9pJqc',
    startSec: 26,
    cue: '0:26',
  },
  {
    id: 'stoned-asf',
    title: 'STONED ASF',
    meta: 'PROD. RHYZER · FULL AUDIO',
    art: './assets/releases/stoned-asf/stoned-asf-square.jpg',
    ytId: 'U6Oc0RkSxXo',
    startSec: 30,
    cue: '0:30',
  },
];

const TIMELINE = [
  {
    year: '2017',
    title: 'FIRST BARS ON PAPER',
    img: './assets/story/2017-notebook.jpg',
    body: 'Started writing in 2017, initially inspired by international music. No artist influenced the pen game—the voice developed independently from day one.',
  },
  {
    year: '2019–20',
    title: 'BEDROOM TRANSMISSIONS',
    img: './assets/story/2019-bedroom-studio.jpg',
    body: 'Began recording at home with basic equipment. Learning the craft behind closed doors—writing, recording, and shaping an unfiltered underground sound.',
  },
  {
    year: 'REELS',
    title: 'SIGNAL IN THE STATIC',
    img: './assets/artist/real-stills/yellinda-teaser.jpg',
    body: 'Shared rap performances through Reels before the official debut, pushing past self-doubt and realizing: “I’m my first audience. What I feel is what I feel.”',
  },
  {
    year: '2026',
    title: 'SUPREME DEBUT',
    img: './assets/artist/real-stills/supreme-frame-1.jpg',
    body: 'Released SUPREME on YouTube as the debut into the Kannada hip-hop scene—creating without waiting for validation.',
  },
  {
    year: 'NEXT',
    title: 'FRONT ROW VISION',
    img: './assets/story/horizon-front-row.jpg',
    body: 'Personal definition of success: performing at a major show with parents seated in the front row, hearing people tell them their son is a GOAT.',
  },
];

const VISUALS = [
  { src: './assets/artist/real-stills/yellinda-teaser.jpg', label: 'YELLINDA BANDE · TEASER', yt: 'FIL1mCNQG4g' },
  { src: './assets/artist/real-stills/soup-teaser-4k.jpg', label: 'SOUP · 4K TEASER', yt: 'NxVn6K8Mfm8' },
  { src: './assets/artist/real-stills/supreme-frame-1.jpg', label: 'SUPREME · VIDEO FRAME', yt: 'mm3ygIA1zTU' },
  { src: './assets/artist/real-stills/supreme-frame-2.jpg', label: 'SUPREME · PERFORMANCE', yt: 'mm3ygIA1zTU' },
  { src: './assets/releases/stoned-asf/stoned-asf-youtube-thumb.jpg', label: 'STONED AF · TEASER STILL', yt: 'TThalKJanXM' },
  { src: './assets/releases/jalapeno/jalapeno-youtube-thumb.jpg', label: 'JALAPEÑO · VIDEO STILL', yt: 'oWyrA6hYmKI' },
];

const COLLABS = [
  { name: 'VA RECORDS', role: 'Label / Studio Home', img: './assets/collaborators/mcvidhu-avatar.jpg', url: 'https://www.youtube.com/@mcvidhu' },
  { name: 'KALPAVRIX', role: 'Music Video Direction', img: './assets/collaborators/kalpavrix-avatar.jpg', url: 'https://www.youtube.com/@Kalpavrix' },
  { name: 'YXUNG MILLER', role: 'Music Producer', img: './assets/collaborators/yxungmiller-avatar.jpg', url: 'https://www.youtube.com/@YxungMiller' },
  { name: 'SATTVA', role: 'Artist / Collaborator', img: './assets/collaborators/sattva06-avatar.jpg', url: 'https://www.youtube.com/@Sattva06' },
  { name: 'RHYZER', role: 'Producer / Collaborator', img: './assets/collaborators/rhyzer2760-avatar.jpg', url: 'https://www.youtube.com/@rhyzer2760' },
  { name: 'NAMITHA SHETTY', role: 'Featured on JALAPEÑO', img: './assets/releases/jalapeno/jalapeno-youtube-thumb.jpg', url: 'https://www.youtube.com/watch?v=oWyrA6hYmKI' },
];

// Render Postcard Discography
const postcardGrid = document.getElementById('postcardGrid');
postcardGrid.innerHTML = RELEASES.map(
  (r, i) => `
  <article class="album-card">
    <div class="album-art">
      <img src="${r.art}" alt="${r.title} artwork" loading="lazy" />
      <span class="album-badge">0${i + 1} · CUE ${r.cue}</span>
    </div>
    <div class="album-body">
      <h3 class="album-title">${r.title}</h3>
      <p class="album-sub">${r.meta}</p>
      <div class="album-actions">
        <button class="card-play" data-id="${r.id}" type="button">▶ PLAY ${r.cue}</button>
        <a class="card-yt" href="https://www.youtube.com/watch?v=${r.ytId}&t=${r.startSec}s" target="_blank" rel="noreferrer">YT ↗</a>
      </div>
    </div>
  </article>
`
).join('');

// Render Timeline
const timelineEntries = document.getElementById('timelineEntries');
timelineEntries.innerHTML = TIMELINE.map(
  (t, i) => `
  <article class="era-card" data-year="${t.year}" data-title="${t.title}" data-pct="${((i + 1) / TIMELINE.length) * 100}">
    <img src="${t.img}" alt="${t.title}" loading="lazy" />
    <div class="era-card-body">
      <span class="era-chip">ERA 0${i + 1} // ${t.year}</span>
      <h3>${t.title}</h3>
      <p>${t.body}</p>
    </div>
  </article>
`
).join('');

// Render Visuals
document.getElementById('visualsGrid').innerHTML = VISUALS.map(
  (v) => `
  <a class="visual-tile" href="https://www.youtube.com/watch?v=${v.yt}" target="_blank" rel="noreferrer" data-yt="${v.yt}" data-label="${v.label}">
    <img src="${v.src}" alt="${v.label}" loading="lazy" />
    <div class="visual-caption"><span>${v.label}</span><span>WATCH ↗</span></div>
  </a>
`
).join('');

// Render Collaborator Stamps
document.getElementById('stampGrid').innerHTML = COLLABS.map(
  (c) => `
  <a class="stamp-card" href="${c.url}" target="_blank" rel="noreferrer">
    <img src="${c.img}" alt="${c.name}" loading="lazy" />
    <div><h3>${c.name}</h3><span>${c.role}</span></div>
  </a>
`
).join('');

// Entry Overlay
const entryScreen = document.getElementById('entryScreen');
const dismissEntry = () => {
  entryScreen.classList.add('hidden');
  try { sessionStorage.setItem('mcvidhu_v2_entered', '1'); } catch {}
};
if (sessionStorage.getItem('mcvidhu_v2_entered')) entryScreen.classList.add('hidden');
document.getElementById('enterBtn').addEventListener('click', dismissEntry);
document.getElementById('skipBtn').addEventListener('click', dismissEntry);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    dismissEntry();
    closeVideoModal();
    mobileDrawer.classList.remove('open');
  }
});

// Mobile Drawer
const mobileDrawer = document.getElementById('mobileDrawer');
document.getElementById('menuToggle').addEventListener('click', () => mobileDrawer.classList.add('open'));
document.getElementById('drawerClose').addEventListener('click', () => mobileDrawer.classList.remove('open'));
mobileDrawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => mobileDrawer.classList.remove('open')));

// Mini-Player + Audio Cue Engine (no autoplay!)
let currentIdx = 0;
let isPlaying = false;
const audioSink = document.getElementById('audioSink');
const mpArt = document.getElementById('mpArt');
const mpTitle = document.getElementById('mpTitle');
const mpStatus = document.getElementById('mpStatus');
const mpPlay = document.getElementById('mpPlay');
const mpYt = document.getElementById('mpYt');

function syncUI() {
  const r = RELEASES[currentIdx];
  mpArt.src = r.art;
  mpTitle.textContent = r.title;
  mpStatus.textContent = isPlaying ? `● PLAYING · ${r.cue}` : 'STANDBY';
  mpPlay.textContent = isPlaying ? '❚❚' : '▶';
  mpYt.href = `https://www.youtube.com/watch?v=${r.ytId}&t=${r.startSec}s`;

  document.querySelectorAll('.card-play').forEach((btn) => {
    const active = isPlaying && btn.dataset.id === r.id;
    const item = RELEASES.find((x) => x.id === btn.dataset.id);
    btn.classList.toggle('playing', active);
    btn.textContent = active ? '❚❚ PAUSE' : `▶ PLAY ${item.cue}`;
  });
}

function stopAudio() {
  isPlaying = false;
  audioSink.innerHTML = '';
  syncUI();
}

function playRelease(idx) {
  if (isPlaying && currentIdx === idx) {
    stopAudio();
    return;
  }
  currentIdx = idx;
  isPlaying = true;
  const r = RELEASES[currentIdx];
  audioSink.innerHTML = `<iframe title="${r.title} audio" src="https://www.youtube-nocookie.com/embed/${r.ytId}?autoplay=1&start=${r.startSec}&rel=0" allow="autoplay; encrypted-media"></iframe>`;
  syncUI();
}

document.querySelectorAll('.card-play').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = RELEASES.findIndex((r) => r.id === btn.dataset.id);
    playRelease(idx);
  });
});
document.getElementById('supremeAudioCue').addEventListener('click', () => playRelease(0));
mpPlay.addEventListener('click', () => playRelease(currentIdx));
document.getElementById('mpNext').addEventListener('click', () => {
  currentIdx = (currentIdx + 1) % RELEASES.length;
  if (isPlaying) {
    isPlaying = false;
    playRelease(currentIdx);
  } else {
    syncUI();
  }
});

// Video Lightbox (auto-pauses audio so zero collisions!)
const videoModal = document.getElementById('videoModal');
const videoModalFrame = document.getElementById('videoModalFrame');
const videoModalTitle = document.getElementById('videoModalTitle');

function openVideoModal(ytId, startSec, title) {
  stopAudio();
  videoModalTitle.textContent = title;
  videoModalFrame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&start=${startSec}&rel=0" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>`;
  videoModal.classList.add('open');
  videoModal.setAttribute('aria-hidden', 'false');
}

function closeVideoModal() {
  videoModal.classList.remove('open');
  videoModal.setAttribute('aria-hidden', 'true');
  videoModalFrame.innerHTML = '';
}

document.getElementById('supremePlayBtn').addEventListener('click', () => openVideoModal('mm3ygIA1zTU', 0, 'SUPREME — OFFICIAL MUSIC VIDEO'));
document.getElementById('videoModalClose').addEventListener('click', closeVideoModal);
document.querySelectorAll('.visual-tile').forEach((tile) => {
  tile.addEventListener('click', (e) => {
    e.preventDefault();
    openVideoModal(tile.dataset.yt, 0, tile.dataset.label);
  });
});

// Contact Form
document.querySelectorAll('.cat-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
  });
});
document.getElementById('whatsappBtn').addEventListener('click', (e) => {
  e.preventDefault();
  alert('Placeholder: Official MC VIDHU WhatsApp opt-in link will be connected once supplied.');
});
document.getElementById('dispatchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('formStatus').textContent = 'DISPATCH QUEUED (DEMO PREVIEW — CONNECT BACKEND IN PRODUCTION).';
});

// Custom Desktop Cursor
const cDot = document.getElementById('cursorDot');
const cRing = document.getElementById('cursorRing');
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  window.addEventListener('mousemove', (e) => {
    cDot.style.left = `${e.clientX}px`;
    cDot.style.top = `${e.clientY}px`;
    cRing.style.left = `${e.clientX}px`;
    cRing.style.top = `${e.clientY}px`;
    const interactive = e.target.closest('a, button, input, textarea');
    cRing.classList.toggle('active', Boolean(interactive));
  }, { passive: true });
}

// Lenis Smooth Inertia Scrolling + GSAP ScrollTrigger Choreography
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReduced && window.Lenis) {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  if (window.ScrollTrigger) {
    lenis.on('scroll', ScrollTrigger.update);
  }
}

if (!prefersReduced && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  gsap.from('.line-reveal span', { yPercent: 105, stagger: 0.12, duration: 0.9, ease: 'power4.out', delay: 0.2 });

  gsap.utils.toArray('.parallax-box').forEach((box) => {
    gsap.to(box, {
      yPercent: -8,
      ease: 'none',
      scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Rolling Year Column Sync
  const rollingYear = document.getElementById('rollingYear');
  const rollingTitle = document.getElementById('rollingTitle');
  const timelineBar = document.getElementById('timelineBar');

  gsap.utils.toArray('.era-card').forEach((card) => {
    ScrollTrigger.create({
      trigger: card,
      start: 'top 55%',
      end: 'bottom 45%',
      onEnter: () => {
        rollingYear.textContent = card.dataset.year;
        rollingTitle.textContent = card.dataset.title;
        timelineBar.style.width = `${card.dataset.pct}%`;
      },
      onEnterBack: () => {
        rollingYear.textContent = card.dataset.year;
        rollingTitle.textContent = card.dataset.title;
        timelineBar.style.width = `${card.dataset.pct}%`;
      },
    });
  });
}

syncUI();
