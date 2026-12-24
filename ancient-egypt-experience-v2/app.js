/**
 * KHEMET Interactive Experience Controller
 * - Organic wavy gold loader -> Enter Experience
 * - Continuous wheel / touch / keyboard camera fly-through (0.0 -> 3.0)
 * - Unboxed floating chapter titles + cursor prompts + bottom narration
 * - Translucent left-side Info & Archives drawer
 * - Procedural Web Audio desert wind & temple bronze drone synthesizer
 */
(function () {
  const CHAPTERS = [
    {
      kicker: "Chapter One",
      title: "The Seal of Obsidian",
      prompt: "Click & drag anywhere to shatter the gateway into swirling sand.",
      caption: "Before kingdoms had names, the stone remembered.",
    },
    {
      kicker: "Chapter Two",
      title: "The Eclipse Horizon",
      prompt: "Click & drag across the pyramids to scatter them into golden dust.",
      caption: "When sun surrenders to shadow, gold wakes inside the limestone.",
    },
    {
      kicker: "Chapter Three",
      title: "The Hypostyle Court",
      prompt: "Click & drag the Pharaoh to dissolve his silhouette into living sand.",
      caption: "A throne is not carved from basalt alone—it is bound by oath.",
    },
    {
      kicker: "Chapter Four",
      title: "Dusk Along the Nile",
      prompt: "Sweep and drag to tear the dusk market into a living sandstorm.",
      caption: "Walk among the builders, weavers, and keepers of memory.",
    },
  ];

  const wavyProgress = document.getElementById("wavy-progress");
  const loaderWrap = document.getElementById("loader-wrap");
  const entryContent = document.getElementById("entry-content");
  const entryOverlay = document.getElementById("entry-overlay");
  const enterBtn = document.getElementById("enter-btn");

  const titleOverlay = document.getElementById("chapter-title-overlay");
  const chKicker = document.getElementById("ch-kicker");
  const chTitle = document.getElementById("ch-title");
  const chPrompt = document.getElementById("ch-prompt");

  const bottomUi = document.getElementById("bottom-ui");
  const floatingCaption = document.getElementById("floating-caption");
  const progressFill = document.getElementById("bottom-progress-fill");
  const skipBtn = document.getElementById("skip-chapter-btn");
  const dots = Array.from(document.querySelectorAll(".ch-dot"));

  const infoBtn = document.getElementById("info-btn");
  const infoDrawer = document.getElementById("info-drawer");
  const closeDrawerBtn = document.getElementById("close-drawer-btn");
  const soundBtn = document.getElementById("sound-btn");
  const cursorHalo = document.getElementById("cursor-halo");
  const ambientVideo = document.getElementById("ambient-video");

  let entered = false;
  let activeChapter = 0;
  let titleTimeout = null;
  let targetP = 0;

  /* =========================================================
     1. ORGANIC WAVY LOADER REVEAL
     ========================================================= */
  requestAnimationFrame(() => {
    setTimeout(() => {
      if (wavyProgress) wavyProgress.style.strokeDashoffset = "0";
    }, 100);
    setTimeout(() => {
      loaderWrap?.classList.add("is-done");
      entryContent?.classList.add("is-ready");
    }, 1150);
  });

  /* =========================================================
     2. PROCEDURAL WEB AUDIO ENGINE (Zero external files)
     ========================================================= */
  let audioCtx = null;
  let masterGain = null;
  let soundOn = false;

  function initAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(audioCtx.destination);

    // Filtered desert wind
    const len = audioCtx.sampleRate * 3;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      d[i] = (last + 0.02 * white) / 1.02;
      last = d[i];
      d[i] *= 2.6;
    }
    const wind = audioCtx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    const lp = audioCtx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 240;
    const wg = audioCtx.createGain();
    wg.gain.value = 0.24;
    wind.connect(lp).connect(wg).connect(masterGain);
    wind.start();

    // Deep resonant temple drone (D1 + A1)
    [36.71, 55.0, 110.0].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      osc.type = i === 0 ? "sawtooth" : "sine";
      osc.frequency.value = freq;
      const f = audioCtx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 165;
      const g = audioCtx.createGain();
      g.gain.value = i === 0 ? 0.045 : 0.035;
      osc.connect(f).connect(g).connect(masterGain);
      osc.start();
    });
  }

  function playChamberSwell() {
    if (!audioCtx || !soundOn) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 1.6);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
    osc.connect(g).connect(masterGain);
    osc.start(now);
    osc.stop(now + 2.05);
  }

  function toggleSound() {
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    soundOn = !soundOn;
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(soundOn ? 0.65 : 0, audioCtx.currentTime + 0.6);
    soundBtn.setAttribute("aria-pressed", String(soundOn));
  }

  soundBtn.addEventListener("click", toggleSound);

  /* =========================================================
     3. CHAPTER TRANSITIONS & FLOATING TITLE FLASH
     ========================================================= */
  function flashChapterTitle(idx) {
    const ch = CHAPTERS[idx];
    if (!ch) return;
    chKicker.textContent = ch.kicker;
    chTitle.textContent = ch.title;
    chPrompt.textContent = ch.prompt;
    floatingCaption.textContent = ch.caption;

    dots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
    skipBtn.textContent = idx < CHAPTERS.length - 1 ? "Next Chamber →" : "Return to Seal ↺";

    titleOverlay.classList.add("is-visible");
    clearTimeout(titleTimeout);
    titleTimeout = setTimeout(() => {
      titleOverlay.classList.remove("is-visible");
    }, 3400);
  }

  function setProgress(next) {
    targetP = Math.max(0, Math.min(3, next));
    window.KhemetWorld?.setProgress(targetP);
    if (progressFill) {
      progressFill.style.width = `${(targetP / 3) * 100}%`;
    }
    const nearest = Math.round(targetP);
    if (nearest !== activeChapter) {
      activeChapter = nearest;
      if (entered) {
        flashChapterTitle(activeChapter);
        playChamberSwell();
      }
    }
  }

  enterBtn.addEventListener("click", () => {
    entered = true;
    entryOverlay.classList.add("is-entered");
    bottomUi.classList.add("is-visible");
    flashChapterTitle(0);
    playChamberSwell();
  });

  skipBtn.addEventListener("click", () => {
    const nextIdx = activeChapter < 3 ? activeChapter + 1 : 0;
    setProgress(nextIdx);
  });

  dots.forEach((dot) => {
    dot.addEventListener("click", () => setProgress(Number(dot.dataset.go || 0)));
  });

  /* =========================================================
     4. WHEEL / TOUCH / KEYBOARD FLY-THROUGH
     ========================================================= */
  window.addEventListener(
    "wheel",
    (e) => {
      if (!entered || infoDrawer.classList.contains("is-open")) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 8) return;
      const now = Date.now();
      if (now - (window.__khemetLastWheel || 0) < 620) return;
      window.__khemetLastWheel = now;
      const dir = e.deltaY > 0 ? 1 : -1;
      setProgress(Math.max(0, Math.min(3, activeChapter + dir)));
    },
    { passive: false }
  );

  // Bulletproof mobile swipe handler (prevents browser pull-to-refresh hijack)
  let touchStartX = null;
  let touchStartY = null;
  let touchLastY = null;
  let touchSwitched = false;
  window.addEventListener(
    "touchstart",
    (e) => {
      if (e.target.closest("button, a, .info-drawer")) return;
      touchStartX = e.touches[0]?.clientX ?? null;
      touchStartY = e.touches[0]?.clientY ?? null;
      touchLastY = touchStartY;
      touchSwitched = false;
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      if (!entered || infoDrawer.classList.contains("is-open")) return;
      if (e.target.closest(".info-drawer")) return;
      e.preventDefault();
      if (touchStartY === null || touchSwitched) return;
      const cx = e.touches[0]?.clientX ?? touchStartX;
      const cy = e.touches[0]?.clientY ?? touchStartY;
      touchLastY = cy;
      const dx = cx - touchStartX;
      const dy = touchStartY - cy;
      if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        touchSwitched = true;
        const now = Date.now();
        if (now - (window.__khemetLastWheel || 0) >= 480) {
          window.__khemetLastWheel = now;
          const dir = dy > 0 ? 1 : -1;
          setProgress(Math.max(0, Math.min(3, activeChapter + dir)));
        }
      }
    },
    { passive: false }
  );
  window.addEventListener("touchend", () => {
    if (entered && !touchSwitched && touchStartY !== null && touchLastY !== null && !infoDrawer.classList.contains("is-open")) {
      const dy = touchStartY - touchLastY;
      if (Math.abs(dy) > 42) {
        const now = Date.now();
        if (now - (window.__khemetLastWheel || 0) >= 480) {
          window.__khemetLastWheel = now;
          const dir = dy > 0 ? 1 : -1;
          setProgress(Math.max(0, Math.min(3, activeChapter + dir)));
        }
      }
    }
    touchStartX = null;
    touchStartY = null;
    touchLastY = null;
    touchSwitched = false;
  });

  // Let users drag freely on touch/mouse to shatter the image into sand
  // (Switch chambers with wheel, arrow keys, dots, or Next Chamber button)

  window.addEventListener("pointerdown", (e) => {
    if (cursorHalo && !e.target.closest("button, a, .info-drawer")) {
      cursorHalo.style.width = "120px";
      cursorHalo.style.height = "120px";
      cursorHalo.style.borderColor = "rgba(255, 232, 168, 0.72)";
    }
  });
  window.addEventListener("pointerup", () => {
    if (cursorHalo) {
      cursorHalo.style.width = "44px";
      cursorHalo.style.height = "44px";
      cursorHalo.style.borderColor = "rgba(244, 208, 132, 0.42)";
    }
  });

  window.addEventListener("keydown", (e) => {
    if (!entered) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") setProgress(activeChapter + 1);
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") setProgress(activeChapter - 1);
    if (e.key === "Escape") closeDrawer();
  });

  /* =========================================================
     5. TRANSLUCENT LEFT-SIDE DRAWER & CURSOR HALO
     ========================================================= */
  function openDrawer() {
    infoDrawer.classList.add("is-open");
    infoDrawer.setAttribute("aria-hidden", "false");
    infoBtn.setAttribute("aria-expanded", "true");
  }
  function closeDrawer() {
    infoDrawer.classList.remove("is-open");
    infoDrawer.setAttribute("aria-hidden", "true");
    infoBtn.setAttribute("aria-expanded", "false");
  }

  infoBtn.addEventListener("click", () => {
    infoDrawer.classList.contains("is-open") ? closeDrawer() : openDrawer();
  });
  closeDrawerBtn.addEventListener("click", closeDrawer);

  document.querySelectorAll("[data-jump-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!entered) {
        entered = true;
        entryOverlay.classList.add("is-entered");
        bottomUi.classList.add("is-visible");
      }
      setProgress(Number(btn.dataset.jumpDrawer || 0));
      closeDrawer();
    });
  });

  // Soft cursor halo tracking
  window.addEventListener("pointermove", (e) => {
    if (!cursorHalo) return;
    cursorHalo.style.opacity = "1";
    cursorHalo.style.left = `${e.clientX}px`;
    cursorHalo.style.top = `${e.clientY}px`;
  });
  window.addEventListener("pointerleave", () => {
    if (cursorHalo) cursorHalo.style.opacity = "0";
  });

  // Auto-enable ambient video layer if Wan2GP .mp4 exists
  if (ambientVideo) {
    ambientVideo.addEventListener("loadeddata", () => {
      ambientVideo.hidden = false;
      ambientVideo.play().catch(() => {});
    });
  }
})();
