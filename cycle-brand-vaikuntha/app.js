/**
 * Cycle Brand — Vaikuntha Dwara Darshanam Interactive Controller
 */
(function () {
  "use strict";

  const TOTAL_CINEMA_FRAMES = 240;

  // Single source of truth for the 9 scroll-injected visual chapters
  const CHAPTERS = [
    {
      id: "prayer",
      kicker: "CHAPTER 01 · DAWN SANKALPAM",
      title: "The Morning <em>Prayer</em>",
      copy: "Before the sun crests the eastern hills, ordinary citizens gather in quiet reverence. Palms folded, eyes closed, a single heartfelt prayer begins the journey.",
      img: "assets/images/01-prayer.jpg",
      label: "Dawn Prayer",
      center: false,
    },
    {
      id: "ascent",
      kicker: "CHAPTER 02 · THE ASCENT",
      title: "Prayers Rise as <em>Smoke</em>",
      copy: "Carried upward on luminous ribbons of sacred incense and warm lamp embers, every whispered wish drifts beyond the granite pillars toward the silent sky.",
      img: "assets/images/02-ascent.jpg",
      label: "Sacred Ascent",
      center: false,
    },
    {
      id: "seven-doors",
      kicker: "CHAPTER 03 · VAIKUNTHA DWARA",
      title: "The <em>Seven Doors</em> Part",
      copy: "Scroll forward slowly as each gilded threshold of Vaikuntham yields one by one — releasing golden sanctum light and inviting the devotee inward.",
      img: "assets/images/03-seven-doors.jpg",
      label: "Seven Doors",
      center: true,
    },
    {
      id: "darshanam",
      kicker: "CHAPTER 04 · SUPREME BLESSING",
      title: "Vaikuntha Vara <em>Darshanam</em>",
      copy: "Beyond the seventh door stands Lord Venkateswara — radiant in gold, jasmine, and tulsi — granting serene grace, protection, and auspicious beginnings.",
      img: "assets/images/04-darshanam.jpg",
      label: "Darshanam",
      center: true,
    },
    {
      id: "altar",
      kicker: "CHAPTER 05 · SANCTUM TO HOME",
      title: "Blessings at Your <em>Altar</em>",
      copy: "The same stillness returns to your home pooja room — brass urlis, floating jasmine, and the Cycle Brand fragrance that turns every dusk into a temple.",
      img: "assets/images/05-altar.jpg",
      label: "Home Altar",
      center: false,
    },
    {
      id: "agarbatti",
      kicker: "CHAPTER 06 · CYCLE PURE AGARBATTI",
      title: "Hand-Rolled <em>Agarbatti</em>",
      copy: "Crafted from pure sandalwood dust, natural resins, and aromatic botanicals for a serene, steady burn that fills the sanctum with devotion.",
      img: "assets/images/06-agarbatti.jpg",
      label: "Pure Agarbatti",
      center: false,
      productId: "cycle-three-in-one",
    },
    {
      id: "dhoopa",
      kicker: "CHAPTER 07 · RESIN & SAMBRANI",
      title: "Sacred <em>Dhoopa</em> &amp; Cups",
      copy: "Rich, grounding plumes of loban and sambrani purify the morning air, anchoring meditation and echoing the sanctum atmosphere of ancient temples.",
      img: "assets/images/07-dhoopa.jpg",
      label: "Dhoopa & Cups",
      center: false,
      productId: "sambrani-dhoopa",
    },
    {
      id: "karpoor",
      kicker: "CHAPTER 08 · PURE CAMPHOR",
      title: "Luminous <em>Karpoor</em>",
      copy: "Crystalline camphor that burns bright and vanishes completely without ash — a timeless symbol of humility and dissolving the ego in divine light.",
      img: "assets/images/08-karpoor.jpg",
      label: "Pure Karpoor",
      center: false,
      productId: "bhimseni-karpoor",
    },
    {
      id: "samagri",
      kicker: "CHAPTER 09 · COMPLETE OFFERING",
      title: "Sacred <em>Pooja Samagri</em>",
      copy: "Kumkum, turmeric, vibhuti, cotton wicks, brass deepams, and curated fragrances gathered into one harmonious offering for daily and festive worship.",
      img: "assets/images/09-samagri.jpg",
      label: "Pooja Samagri",
      center: true,
      productId: "vaikuntha-samagri",
    },
  ];

  const DOOR_NAMES = [
    "Threshold of Quiet Mind",
    "Gate of Pure Intent",
    "Gate of Humility",
    "Gate of Devotion",
    "Gate of Surrender",
    "Gate of Grace",
    "Inner Sanctum — Darshanam",
  ];

  const PRODUCTS = [
    {
      id: "cycle-three-in-one",
      name: "Cycle Three in One Agarbatti",
      category: "agarbatti",
      tag: "Signature",
      subtitle: "Sandalwood · Floral Bouquet · Classic Musk",
      price: 110,
      img: "assets/images/06-agarbatti.jpg",
      notes: "Mysore Sandal, Rose, Lily & Sacred Woods",
      duration: "45 mins / stick",
      pack: "100 Sticks · Eco Pack",
      ritual: "Daily Morning & Evening Aarti",
      desc: "An iconic trio of three complementary fragrances in a single pack, thoughtfully balanced so every day's prayer welcomes a fresh yet familiar temple aroma.",
      usage: "Light the coated tip until glowing, gently extinguish the flame, and place upright in a brass agarbatti stand on a heat-safe surface.",
    },
    {
      id: "mysore-sandal-sticks",
      name: "Heritage Sandal Masala Sticks",
      category: "agarbatti",
      tag: "Masala",
      subtitle: "Warm Mysore Sandalwood & Natural Resins",
      price: 165,
      img: "assets/images/05-altar.jpg",
      notes: "Aged Sandalwood, Vetiver, Honeyed Resin",
      duration: "50 mins / stick",
      pack: "60 Hand-Rolled Sticks",
      ritual: "Meditation & Suprabhatam",
      desc: "Slow-burning masala sticks blended with rich woody aromatics and natural binding resins for a lingering, serene fragrance reminiscent of South Indian sanctums.",
      usage: "Ideal before sunrise prayers and quiet japa meditation. Keep doors partially open for gentle airflow.",
    },
    {
      id: "sambrani-dhoopa",
      name: "Pure Sambrani Dhoopa Cones",
      category: "dhoopa",
      tag: "Purifying",
      subtitle: "Deep Benzoin Resin & Temple Bark",
      price: 145,
      img: "assets/images/07-dhoopa.jpg",
      notes: "Loban, Benzoin Tears, Warm Cedar",
      duration: "35 mins / cone",
      pack: "40 Cones + Brass Plate",
      ritual: "Evening Sandhya & Purification",
      desc: "Dense, aromatic resin cones formulated to release comforting golden plumes that purify living spaces and evoke the solemn warmth of evening temple rituals.",
      usage: "Light the tapered tip in a brass dhupadani or ceramic dish. Let the ember smolder calmly away from drafts.",
    },
    {
      id: "loban-cups",
      name: "Sacred Loban Sambrani Cups",
      category: "dhoopa",
      tag: "Resin Cups",
      subtitle: "Ready-to-Light Charcoal-Free Cups",
      price: 195,
      img: "assets/images/02-ascent.jpg",
      notes: "Raw Loban, Frankincense, Guggal",
      duration: "25 mins / cup",
      pack: "12 Filled Cups",
      ritual: "Fridays, Festivals & Ekadashi",
      desc: "Pre-filled sambrani cups crafted for effortless traditional dhoop offering during auspicious days, housewarmings, and weekly deep purification.",
      usage: "Hold the cup rim with tongs, ignite the outer edge evenly, and rest on the included ceramic saucer.",
    },
    {
      id: "bhimseni-karpoor",
      name: "Pure Bhimseni Karpoor",
      category: "karpoor",
      tag: "100% Pure",
      subtitle: "Crystalline Pine-Derived Camphor",
      price: 220,
      img: "assets/images/08-karpoor.jpg",
      notes: "Crisp Camphor, Cooling Pine Resin",
      duration: "Clean Zero-Ash Flame",
      pack: "100 g Airtight Jar",
      ritual: "Karpoor Harati & Concluding Aarti",
      desc: "Translucent, intensely pure karpoor crystals that ignite effortlessly and burn cleanly without leaving black soot or residue on your brass aarti spoon.",
      usage: "Place 1–2 small crystals in a brass karpoor harati lamp during the final wave of aarti. Seal the jar tightly after use to preserve aroma.",
    },
    {
      id: "vaikuntha-samagri",
      name: "Vaikuntha Complete Pooja Kit",
      category: "samagri",
      tag: "Curated Set",
      subtitle: "Everything Required for Auspicious Worship",
      price: 540,
      img: "assets/images/09-samagri.jpg",
      notes: "Kumkum, Haldi, Vibhuti, Agarbatti, Karpoor",
      duration: "30+ Daily Rituals",
      pack: "9-Piece Keepsake Box",
      ritual: "Vaikuntha Ekadashi & Home Sankalpam",
      desc: "A thoughtfully assembled samagri collection featuring pure turmeric, vermilion kumkum, sacred vibhuti ash, hand-spun cotton wicks, agarbatti, dhoopa cones, and camphor.",
      usage: "Arrange offerings cleanly on a brass thali facing east. Begin with the deepam, followed by agarbatti, dhoopa, flowers, and concluding karpoor harati.",
    },
  ];

  // State
  const THALI_KEY = "cycle_vaikuntha_thali_v1";
  let thali = {};
  try {
    const saved = localStorage.getItem(THALI_KEY);
    if (saved) thali = JSON.parse(saved) || {};
  } catch (_) {}

  let activeFilter = "all";
  let activeModalProductId = null;

  // DOM refs
  const header = document.getElementById("site-header");
  const scrollStage = document.getElementById("scroll-stage");
  const storyHud = document.getElementById("story-hud");
  const chapterRail = document.getElementById("chapter-rail");
  const archiveGrid = document.getElementById("archive-grid");
  const archiveOverlay = document.getElementById("cosmos-archive");
  const archiveToggle = document.getElementById("archive-toggle");
  const archiveClose = document.getElementById("archive-close");
  const doorLayer = document.getElementById("vaikuntha-doors");
  const divineShowcase = document.getElementById("divine-showcase");
  const divineCardsRow = document.getElementById("divine-cards-row");
  const doorIndicator = document.getElementById("door-indicator");
  const doorNum = document.getElementById("door-num");
  const doorName = document.getElementById("door-name");
  const darshanRays = document.getElementById("darshan-rays");
  const frameReadout = document.getElementById("frame-readout");
  const chapterReadout = document.getElementById("chapter-readout");
  const scrubberFill = document.getElementById("scrubber-fill");
  const scrollCue = document.getElementById("scroll-cue");
  const scrollCueText = document.getElementById("scroll-cue-text");
  const productGrid = document.getElementById("product-grid");
  const filterPills = Array.from(document.querySelectorAll(".filter-pill"));
  const headerThaliCount = document.getElementById("header-thali-count");
  const builderItemsList = document.getElementById("builder-items-list");
  const builderItemCount = document.getElementById("builder-item-count");
  const builderTotalPrice = document.getElementById("builder-total-price");
  const builderFeedback = document.getElementById("builder-feedback");
  const drawerItems = document.getElementById("drawer-items");
  const drawerTotal = document.getElementById("drawer-total");
  const thaliDrawer = document.getElementById("thali-drawer");
  const productModal = document.getElementById("product-modal");
  const toastEl = document.getElementById("toast");

  const TOTAL = CHAPTERS.length;

  // Preload & eagerly decode all 7 progressive door assets so mobile never flashes black
  const doorSrcs = Array.from({ length: 7 }, (_, i) => `assets/images/doors/door-0${i + 1}.jpg`);
  doorSrcs.forEach((src) => {
    const pre = new Image();
    pre.src = src;
    if (pre.decode) pre.decode().catch(() => {});
  });

  // Build 7 Progressive Photo-Asset Vaikuntha Dwara Doors (aspect-ratio-safe full-viewport img split down the center seam)
  const doorFrames = doorSrcs.map((imgSrc, i) => {
    const richness = (i / 6).toFixed(2);
    const frame = document.createElement("div");
    frame.className = "door-frame";
    frame.setAttribute("data-door", String(i));
    frame.style.setProperty("--door-rich", richness);
    frame.innerHTML = `
      <div class="door-lintel"></div>
      <div class="door-panel door-left">
        <img class="door-photo" src="${imgSrc}" alt="" loading="eager" decoding="sync" />
        <span class="door-badge">DWARA 0${i + 1}</span>
      </div>
      <div class="door-panel door-right">
        <img class="door-photo" src="${imgSrc}" alt="" loading="eager" decoding="sync" />
        <span class="door-badge">${i === 6 ? "GARBHAGRIHA" : "VAIKUNTHAM"}</span>
      </div>
      <div class="door-seam-glow"></div>
    `;
    doorLayer.appendChild(frame);
    return frame;
  });

  // Build Horizontal 4-Product Divine Emergence Row (appears right after Darshanam)
  const FOUR_OFFERINGS = [
    "cycle-three-in-one",
    "sambrani-dhoopa",
    "bhimseni-karpoor",
    "vaikuntha-samagri",
  ]
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter(Boolean);

  const divineCards = FOUR_OFFERINGS.map((p, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "divine-card";
    card.setAttribute("data-open-product", p.id);
    card.innerHTML = `
      <div class="divine-card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy" />
        <span class="divine-card-idx">0${idx + 1} · ${p.category.toUpperCase()}</span>
      </div>
      <div class="divine-card-body">
        <h3 class="divine-card-title">${p.name}</h3>
        <p class="divine-card-sub">${p.subtitle}</p>
        <div class="divine-card-foot">
          <span>₹${p.price}</span>
          <span>Inspect →</span>
        </div>
      </div>
    `;
    divineCardsRow.appendChild(card);
    return card;
  });

  // Update the Horizontal 4-Product Divine Emergence right after Venkateswara Darshanam
  function updateDivineShowcase(frameFloat) {
    // Active right after Darshanam (chapter 3) from frame 3.38 to 4.95
    const active = frameFloat >= 3.35 && frameFloat <= 5.05;
    if (!active) {
      divineShowcase.classList.remove("is-visible");
      divineShowcase.style.opacity = "0";
      return;
    }

    const fadeIn = Math.max(0, Math.min(1, (frameFloat - 3.35) / 0.24));
    const fadeOut = Math.max(0, Math.min(1, (5.05 - frameFloat) / 0.28));
    divineShowcase.classList.add("is-visible");
    divineShowcase.style.opacity = String(Math.min(fadeIn, fadeOut).toFixed(3));

    // Normalized emergence progress [0..1] across frames 3.45 -> 4.65
    const t = Math.max(0, Math.min(1, (frameFloat - 3.45) / 1.2));
    divineCards.forEach((card, i) => {
      const start = i * 0.2;
      const local = Math.max(0, Math.min(1, (t - start) / 0.32));
      const eased = 1 - Math.pow(1 - local, 3);
      const scale = 0.84 + eased * 0.16;
      const ty = (1 - eased) * 56;
      const shimmerPass = Math.max(0, Math.min(1, (t - start - 0.08) / 0.3));
      const shimmerOp = Math.sin(shimmerPass * Math.PI);

      card.style.opacity = String(eased.toFixed(3));
      card.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      card.style.setProperty("--divine-glow", String(shimmerOp.toFixed(3)));
      card.style.setProperty("--shimmer-x", `${(shimmerPass * 340).toFixed(0)}%`);
      card.style.setProperty("--shimmer-op", String((shimmerOp * 0.9).toFixed(3)));
    });
  }

  // Build Story HUD cards, Chapter Rail, and Cosmos Archive tiles from CHAPTERS
  const chapterCards = CHAPTERS.map((ch, idx) => {
    const card = document.createElement("article");
    card.className = `chapter-card${ch.center ? " is-center" : ""}${idx === 0 ? " is-active" : ""}`;
    card.innerHTML = `
      <div class="chapter-eyebrow">
        <span class="mono-kicker">${ch.kicker}</span>
      </div>
      <h1 class="chapter-title">${ch.title}</h1>
      <p class="chapter-copy">${ch.copy}</p>
      ${
        ch.productId
          ? `<button type="button" class="chapter-popout" data-open-product="${ch.productId}">
              <span>Inspect Offering</span>
              <span aria-hidden="true">→</span>
             </button>`
          : ""
      }
    `;
    storyHud.appendChild(card);
    return card;
  });

  const railDots = CHAPTERS.map((ch, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `rail-dot${idx === 0 ? " is-active" : ""}`;
    btn.setAttribute("aria-label", `Jump to ${ch.label}`);
    btn.addEventListener("click", () => jumpToChapter(idx));
    chapterRail.appendChild(btn);
    return btn;
  });

  CHAPTERS.forEach((ch, idx) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "archive-tile";
    tile.innerHTML = `
      <img src="${ch.img}" alt="${ch.label}" loading="lazy" />
      <div class="archive-tile-meta">
        <span>0${idx + 1}</span>
        <span>${ch.label}</span>
      </div>
    `;
    tile.addEventListener("click", () => {
      toggleArchive(false);
      jumpToChapter(idx);
    });
    archiveGrid.appendChild(tile);
  });

  // Initialize WebGL Frame Engine
  const engine = window.VaikunthaGL(
    CHAPTERS.map((c) => c.img),
    {}
  );

  // Pre-compute scroll stage metrics (no getBoundingClientRect inside scroll listener!)
  let stageTop = 0;
  let stageScrollable = 1;

  function measureStage() {
    stageTop = scrollStage.offsetTop;
    stageScrollable = Math.max(1, scrollStage.offsetHeight - window.innerHeight);
  }
  measureStage();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(measureStage).observe(scrollStage);
  }
  window.addEventListener("resize", measureStage);

  // Jump helper
  function jumpToChapter(idx) {
    const frac = Math.max(0, Math.min(1, idx / Math.max(1, TOTAL - 1)));
    const targetY = stageTop + frac * stageScrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }

  document.querySelectorAll("[data-jump-chapter]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const idx = Number(el.getAttribute("data-jump-chapter")) || 0;
      closeMobileMenu();
      jumpToChapter(idx);
    });
  });

  // Scroll & Pointer state
  let targetProgress = 0;
  let currentProgress = 0;
  let lastFrameIndex = -1;
  let lastDoorBucket = -1;

  function onScroll() {
    const y = window.scrollY;
    targetProgress = Math.max(0, Math.min(1, (y - stageTop) / stageScrollable));
    header.classList.toggle("is-scrolled", y > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Tactile mouse / touch pointer feeding the GLSL shader
  window.addEventListener("pointermove", (e) => {
    engine.setPointer(e.clientX / window.innerWidth, e.clientY / window.innerHeight, true);
  });
  window.addEventListener("pointerleave", () => {
    engine.setPointer(0.5, 0.5, false);
  });

  // Scroll Cue button advances to next chapter
  scrollCue.addEventListener("click", () => {
    const currentIdx = Math.round(currentProgress * (TOTAL - 1));
    if (currentIdx < TOTAL - 1) {
      jumpToChapter(currentIdx + 1);
    } else {
      document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
    }
  });

  // Update the 7 Doors of Vaikuntham strictly from scroll progress
  function updateSevenDoors(frameFloat) {
    // Doors live between frame 1.55 (entering corridor) and 3.15 (revealed Darshanam)
    const active = frameFloat >= 1.48 && frameFloat <= 3.35;
    if (!active) {
      doorLayer.style.opacity = "0";
      doorLayer.style.visibility = "hidden";
      doorIndicator.classList.remove("is-visible");
      return;
    }

    const fadeIn = Math.max(0, Math.min(1, (frameFloat - 1.48) / 0.25));
    const fadeOut = Math.max(0, Math.min(1, (3.35 - frameFloat) / 0.25));
    doorLayer.style.visibility = "visible";
    doorLayer.style.opacity = String(Math.min(fadeIn, fadeOut));

    // Normalized door journey [0..1] across frames 1.72 -> 3.05
    const doorT = Math.max(0, Math.min(1, (frameFloat - 1.72) / 1.33));
    const doorCount = doorFrames.length;
    const openFloat = doorT * doorCount;

    doorFrames.forEach((frame, i) => {
      const local = Math.max(0, Math.min(1, openFloat - i));
      // Only composite the current opening door and the door directly behind it
      // (prevents mobile GPU tile exhaustion that causes black frames)
      const isVisible = i >= Math.floor(openFloat) && i <= Math.floor(openFloat) + 1;
      if (!isVisible || local >= 0.995) {
        frame.style.visibility = "hidden";
        frame.style.opacity = "0";
        return;
      }

      frame.style.visibility = "visible";
      const eased = local * local * (3 - 2 * local);
      const scale = 1 + local * 0.14;
      const opacity = 1 - local * 0.35;
      const leftPanel = frame.querySelector(".door-left");
      const rightPanel = frame.querySelector(".door-right");
      const seamGlow = frame.querySelector(".door-seam-glow");

      frame.style.zIndex = String(doorCount - i);
      frame.style.opacity = String(opacity.toFixed(3));
      frame.style.transform = `scale(${scale.toFixed(3)})`;
      leftPanel.style.transform = `translate3d(${(-eased * 102).toFixed(2)}%, 0, 0)`;
      rightPanel.style.transform = `translate3d(${(eased * 102).toFixed(2)}%, 0, 0)`;
      seamGlow.style.opacity = String(Math.max(0, 1 - eased * 1.45).toFixed(3));
    });

    const bucket = Math.min(6, Math.floor(doorT * 7));
    if (bucket !== lastDoorBucket) {
      lastDoorBucket = bucket;
      doorNum.textContent = String(bucket + 1).padStart(2, "0");
      doorName.textContent = DOOR_NAMES[bucket];
      if (audioEnabled && bucket > 0) playTempleBell(520 + bucket * 42);
    }
    doorIndicator.classList.toggle("is-visible", frameFloat >= 1.65 && frameFloat <= 3.12);
  }

  // Main requestAnimationFrame loop for buttery 60fps scroll-scrubbing
  let lastT = performance.now();
  function animate(now) {
    const t = now * 0.001;
    const dt = Math.min(0.05, (now - lastT) * 0.001);
    lastT = now;

    const prevP = currentProgress;
    currentProgress += (targetProgress - currentProgress) * Math.min(1, dt * 8.5 + 0.04);
    const scrollVel = (currentProgress - prevP) * 100;

    const frameFloat = currentProgress * (TOTAL - 1);

    // Compute radial Darshan bloom peaking around Lord Venkateswara (chapter 3)
    const darshanDist = Math.abs(frameFloat - 3.0);
    const darshanBloom = Math.max(0, 1 - darshanDist * 0.75);
    const altarBloom = Math.max(0, 1 - Math.abs(frameFloat - 7.0) * 0.9) * 0.35;
    const totalBloom = Math.min(1, darshanBloom + altarBloom);

    darshanRays.style.opacity = String((darshanBloom * 0.55).toFixed(3));
    darshanRays.style.transform = `rotate(${(t * 2.2).toFixed(2)}deg) scale(${(1 + darshanBloom * 0.14).toFixed(3)})`;

    engine.render(frameFloat, t, totalBloom, scrollVel);
    updateSevenDoors(frameFloat);
    updateDivineShowcase(frameFloat);

    // Update HUD readouts
    const frameNum = Math.max(1, Math.min(TOTAL_CINEMA_FRAMES, Math.round(currentProgress * (TOTAL_CINEMA_FRAMES - 1)) + 1));
    frameReadout.textContent = `FRAME ${String(frameNum).padStart(3, "0")} / ${TOTAL_CINEMA_FRAMES}`;
    scrubberFill.style.width = `${(currentProgress * 100).toFixed(2)}%`;

    const activeIdx = Math.max(0, Math.min(TOTAL - 1, Math.round(frameFloat)));
    if (activeIdx !== lastFrameIndex) {
      lastFrameIndex = activeIdx;
      chapterReadout.textContent = `${String(activeIdx + 1).padStart(2, "0")} / ${String(TOTAL).padStart(2, "0")}`;
      chapterCards.forEach((c, i) => {
        const hideForShowcase = i === 4;
        c.classList.toggle("is-active", i === activeIdx && !hideForShowcase);
      });
      railDots.forEach((d, i) => d.classList.toggle("is-active", i === activeIdx));
      scrollCueText.textContent = activeIdx === TOTAL - 1 ? "Explore pooja collection" : "Scroll to continue";
    }

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  // =========================================================
  // COSMOS ARCHIVE & MOBILE MENU
  // =========================================================
  function toggleArchive(open) {
    archiveOverlay.hidden = !open;
    archiveToggle.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }
  archiveToggle.addEventListener("click", () => toggleArchive(archiveOverlay.hidden));
  archiveClose.addEventListener("click", () => toggleArchive(false));

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  function closeMobileMenu() {
    mobileDrawer.hidden = true;
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  }
  mobileMenuBtn.addEventListener("click", () => {
    const isOpen = !mobileDrawer.hidden;
    mobileDrawer.hidden = isOpen;
    mobileMenuBtn.setAttribute("aria-expanded", String(!isOpen));
  });
  mobileDrawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMobileMenu));

  // =========================================================
  // PRODUCTS GRID, FILTERING & POP-OUT MODAL
  // =========================================================
  function renderProducts() {
    const list = activeFilter === "all" ? PRODUCTS : PRODUCTS.filter((p) => p.category === activeFilter);
    productGrid.innerHTML = list
      .map(
        (p) => `
      <article class="product-card">
        <div class="product-card-media" data-open-product="${p.id}">
          <img src="${p.img}" alt="${p.name}" loading="lazy" />
          <span class="product-card-tag">${p.tag}</span>
        </div>
        <div class="product-card-body">
          <h3 class="product-card-title">${p.name}</h3>
          <p class="product-card-notes">${p.subtitle}</p>
          <p class="product-card-desc">${p.desc}</p>
          <div class="product-card-foot">
            <span class="product-price">₹${p.price}</span>
            <div class="product-actions">
              <button type="button" class="text-btn" data-open-product="${p.id}">Details</button>
              <button type="button" class="add-btn" data-add-product="${p.id}">+ Thali</button>
            </div>
          </div>
        </div>
      </article>`
      )
      .join("");
  }
  renderProducts();

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.getAttribute("data-filter");
      filterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-selected", String(active));
      });
      renderProducts();
    });
  });

  function openProductModal(id) {
    const p = PRODUCTS.find((item) => item.id === id);
    if (!p) return;
    activeModalProductId = id;
    document.getElementById("modal-img").src = p.img;
    document.getElementById("modal-img").alt = p.name;
    document.getElementById("modal-category").textContent = `CYCLE BRAND · ${p.category.toUpperCase()}`;
    document.getElementById("modal-title").textContent = p.name;
    document.getElementById("modal-subtitle").textContent = p.subtitle;
    document.getElementById("modal-desc").textContent = p.desc;
    document.getElementById("modal-notes").textContent = p.notes;
    document.getElementById("modal-duration").textContent = p.duration;
    document.getElementById("modal-pack").textContent = p.pack;
    document.getElementById("modal-ritual").textContent = p.ritual;
    document.getElementById("modal-usage").textContent = p.usage;
    document.getElementById("modal-price").textContent = `₹${p.price}`;
    productModal.hidden = false;
  }

  function closeProductModal() {
    productModal.hidden = true;
    activeModalProductId = null;
  }

  document.getElementById("modal-close").addEventListener("click", closeProductModal);
  productModal.addEventListener("click", (e) => {
    if (e.target === productModal) closeProductModal();
  });
  document.getElementById("modal-add-btn").addEventListener("click", () => {
    if (activeModalProductId) {
      addToThali(activeModalProductId);
      closeProductModal();
    }
  });

  // Event delegation for product detail & add buttons across HUD + grid
  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open-product]");
    if (openBtn) {
      openProductModal(openBtn.getAttribute("data-open-product"));
      return;
    }
    const addBtn = e.target.closest("[data-add-product]");
    if (addBtn) {
      addToThali(addBtn.getAttribute("data-add-product"));
      return;
    }
    const incBtn = e.target.closest("[data-qty-inc]");
    if (incBtn) {
      updateQty(incBtn.getAttribute("data-qty-inc"), 1);
      return;
    }
    const decBtn = e.target.closest("[data-qty-dec]");
    if (decBtn) {
      updateQty(decBtn.getAttribute("data-qty-dec"), -1);
    }
  });

  // =========================================================
  // THALI BUILDER (localStorage persisted)
  // =========================================================
  function saveThali() {
    try {
      localStorage.setItem(THALI_KEY, JSON.stringify(thali));
    } catch (_) {}
    renderThali();
  }

  function addToThali(id) {
    thali[id] = (thali[id] || 0) + 1;
    saveThali();
    const p = PRODUCTS.find((x) => x.id === id);
    if (p) showToast(`Added ${p.name} to Pooja Thali`);
  }

  function updateQty(id, delta) {
    const next = (thali[id] || 0) + delta;
    if (next <= 0) delete thali[id];
    else thali[id] = next;
    saveThali();
  }

  function renderThali() {
    const entries = Object.entries(thali)
      .map(([id, qty]) => ({ product: PRODUCTS.find((p) => p.id === id), qty }))
      .filter((e) => e.product && e.qty > 0);

    const totalCount = entries.reduce((s, e) => s + e.qty, 0);
    const totalPrice = entries.reduce((s, e) => s + e.product.price * e.qty, 0);

    headerThaliCount.textContent = String(totalCount);
    builderItemCount.textContent = String(totalCount);
    builderTotalPrice.textContent = `₹${totalPrice}`;
    drawerTotal.textContent = `₹${totalPrice}`;

    const markup =
      entries.length === 0
        ? `<div class="empty-thali">Your Pooja Thali is empty. Select offerings above or choose a ritual preset.</div>`
        : entries
            .map(
              ({ product, qty }) => `
            <div class="thali-row">
              <div class="thali-row-info">
                <strong>${product.name}</strong>
                <span>₹${product.price} × ${qty} = ₹${product.price * qty}</span>
              </div>
              <div class="qty-ctrl">
                <button type="button" class="qty-btn" data-qty-dec="${product.id}" aria-label="Decrease quantity">−</button>
                <span>${qty}</span>
                <button type="button" class="qty-btn" data-qty-inc="${product.id}" aria-label="Increase quantity">+</button>
              </div>
            </div>`
            )
            .join("");

    builderItemsList.innerHTML = markup;
    drawerItems.innerHTML = markup;
  }
  renderThali();

  document.getElementById("preset-daily").addEventListener("click", () => {
    thali = { "cycle-three-in-one": 1, "sambrani-dhoopa": 1, "bhimseni-karpoor": 1 };
    saveThali();
    showToast("Loaded Daily Morning Pooja Kit");
  });

  document.getElementById("preset-ekadashi").addEventListener("click", () => {
    thali = { "mysore-sandal-sticks": 1, "loban-cups": 1, "bhimseni-karpoor": 1, "vaikuntha-samagri": 1 };
    saveThali();
    showToast("Loaded Vaikuntha Ekadashi Kit");
  });

  document.getElementById("preset-clear").addEventListener("click", () => {
    thali = {};
    builderFeedback.textContent = "";
    saveThali();
  });

  document.getElementById("reserve-thali-btn").addEventListener("click", () => {
    const count = Object.values(thali).reduce((a, b) => a + b, 0);
    if (count === 0) {
      builderFeedback.textContent = "Please add at least one sacred offering to reserve your thali.";
      return;
    }
    builderFeedback.textContent = `Concept reservation noted for ${count} item(s). May your prayers be blessed.`;
    showToast("Pooja Thali reservation saved (concept demo)");
  });

  document.getElementById("thali-open-btn").addEventListener("click", () => {
    thaliDrawer.hidden = false;
  });
  document.getElementById("thali-close-btn").addEventListener("click", () => {
    thaliDrawer.hidden = true;
  });
  document.getElementById("drawer-goto-builder").addEventListener("click", () => {
    thaliDrawer.hidden = true;
  });

  // Escape key closes overlays
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProductModal();
      toggleArchive(false);
      thaliDrawer.hidden = true;
      closeMobileMenu();
    }
  });

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  // =========================================================
  // PROCEDURAL SACRED AUDIO (Tanpura Drone + Temple Bell)
  // =========================================================
  const audioBtn = document.getElementById("audio-toggle");
  let audioCtx = null;
  let audioGain = null;
  let audioEnabled = false;

  function startAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      audioGain = audioCtx.createGain();
      audioGain.gain.value = 0.0;
      audioGain.connect(audioCtx.destination);

      // Warm fifth tanpura-like drone (Sa - Pa)
      [130.81, 196.0, 261.63].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();
        osc.type = i === 1 ? "triangle" : "sine";
        osc.frequency.value = freq;
        filter.type = "lowpass";
        filter.frequency.value = 420;
        g.gain.value = i === 0 ? 0.14 : 0.07;
        osc.connect(filter);
        filter.connect(g);
        g.connect(audioGain);
        osc.start();
      });
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    audioGain.gain.cancelScheduledValues(audioCtx.currentTime);
    audioGain.gain.linearRampToValueAtTime(0.28, audioCtx.currentTime + 1.2);
    playTempleBell(528);
  }

  function stopAudio() {
    if (audioGain && audioCtx) {
      audioGain.gain.cancelScheduledValues(audioCtx.currentTime);
      audioGain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.5);
    }
  }

  function playTempleBell(freq) {
    if (!audioCtx || !audioEnabled) return;
    const now = audioCtx.currentTime;
    [1, 2.02, 2.98].forEach((mult, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      g.gain.setValueAtTime(0.09 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4 / (idx + 1));
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    });
  }

  audioBtn.addEventListener("click", () => {
    audioEnabled = !audioEnabled;
    audioBtn.setAttribute("aria-pressed", String(audioEnabled));
    if (audioEnabled) {
      startAudio();
      showToast("Sacred ambient audio enabled");
    } else {
      stopAudio();
    }
  });
})();
