/* ==========================================================================
   AMAN TIWARI (@click_able_moments) — INTERACTIVE DARKROOM PORTFOLIO
   ========================================================================== */

const DEFAULT_PHOTOS = window.BEST_SHOT_PHOTOS || [];
const HIGHLIGHTS = window.BEST_SHOT_HIGHLIGHTS || [];
const HERO_PRIMARY = window.BEST_SHOT_HERO?.primary || "assets/photos/bs_112.jpg";
const HERO_SECONDARY = window.BEST_SHOT_HERO?.secondary || "assets/photos/bs_155.jpg";

const HERO_SLIDES = [
  { title: "Chasing the Horizon · Coast", gear: "Best Shot Archive · Frame 01 / 05" },
  { title: "Calm Before Thunder · Field", gear: "Shot on Xiaomi 14 · Frame 02 / 05" },
  { title: "Electric Rainbow · Storm Sky", gear: "Shot on Xiaomi 14 · Frame 03 / 05" },
  { title: "Harbor of Gold · Konkan", gear: "Shot on Xiaomi 14 · Frame 04 / 05" },
  { title: "Twilight Carnival · Dusk", gear: "Shot on Xiaomi 14 · Frame 05 / 05" }
];

// State
let photos = DEFAULT_PHOTOS.map((p) => ({ ...p }));
let activeFilter = "all";
let activeView = "editorial";
let currentLightboxIdx = 0;
let heroSlide = 0;
let heroTimer = null;
let visibleLimit = 10;
let toastTimer = null;

// Elements
const preloader = document.getElementById("preloader");
const preloaderBar = document.getElementById("preloaderBar");
const preloaderCount = document.getElementById("preloaderCount");
const siteHeader = document.getElementById("siteHeader");
const galleryContainer = document.getElementById("galleryContainer");
const filmstripWrapper = document.getElementById("filmstripWrapper");
const filmstripTrack = document.getElementById("filmstripTrack");
const highlightsTrack = document.getElementById("highlightsTrack");
const filterCount = document.getElementById("filterCount");
const lightbox = document.getElementById("lightbox");
const lbStage = document.getElementById("lbStage");
const lbImage = document.getElementById("lbImage");
const toast = document.getElementById("toast");

/* ---------- Toast ---------- */
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ---------- Preloader ---------- */
function runPreloader() {
  let pct = 0;
  const tick = setInterval(() => {
    pct += Math.floor(Math.random() * 14) + 8;
    if (pct >= 100) {
      pct = 100;
      clearInterval(tick);
      preloaderBar.style.width = "100%";
      preloaderCount.textContent = "100";
      setTimeout(() => {
        preloader.classList.add("hidden");
        document.body.classList.remove("loading");
        document.body.classList.add("ready");
      }, 280);
    } else {
      preloaderBar.style.width = `${pct}%`;
      preloaderCount.textContent = String(pct).padStart(2, "0");
    }
  }, 55);
}

/* ---------- Custom Cursor & Ambient Spotlight ---------- */
function initCursor() {
  const dot = document.getElementById("cursorDot");
  const ring = document.getElementById("cursorRing");
  const label = document.getElementById("cursorLabel");
  const glow = document.getElementById("ambientGlow");

  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = `${mouseX}px`;
    dot.style.top = `${mouseY}px`;
    glow.style.left = `${mouseX}px`;
    glow.style.top = `${mouseY}px`;
    glow.style.opacity = "1";

    const target = e.target.closest("[data-cursor]");
    if (target) {
      ring.classList.add("active");
      label.textContent = target.dataset.cursor;
    } else {
      ring.classList.remove("active");
      label.textContent = "";
    }
  });

  function loop() {
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    ring.style.left = `${ringX}px`;
    ring.style.top = `${ringY}px`;
    requestAnimationFrame(loop);
  }
  loop();
}

/* ---------- Header Scroll & Hero Parallax ---------- */
function initScrollEffects() {
  const heroMedia = document.getElementById("heroMediaLayer");
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    siteHeader.classList.toggle("scrolled", y > 40);
    if (y < window.innerHeight) {
      heroMedia.style.transform = `translateY(${y * 0.18}px)`;
    }
  }, { passive: true });
}

/* ---------- Hero Slide Rotation (5 Slides) ---------- */
function setHeroSlide(idx) {
  heroSlide = idx;
  const imgs = document.querySelectorAll(".hero-bg-img");
  const activeShot = document.getElementById("heroActiveShot");
  const activeGear = document.getElementById("heroActiveGear");
  imgs.forEach((img, i) => img.classList.toggle("active", i === idx));
  activeShot.textContent = HERO_SLIDES[idx].title;
  activeGear.textContent = HERO_SLIDES[idx].gear;
  document.querySelectorAll(".slide-dot").forEach((d, i) => {
    d.classList.toggle("active", i === idx);
  });
}

function resetHeroTimer() {
  clearInterval(heroTimer);
  heroTimer = setInterval(() => setHeroSlide((heroSlide + 1) % HERO_SLIDES.length), 5500);
}

function initHeroSlides() {
  document.querySelectorAll(".slide-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      setHeroSlide(Number(dot.dataset.slide));
      resetHeroTimer();
    });
  });
  resetHeroTimer();
}

/* ---------- Highlights ---------- */
function renderHighlights() {
  highlightsTrack.innerHTML = HIGHLIGHTS.map(
    (h) => `
      <button type="button" class="highlight-item" data-filter="${h.filter}" data-cursor="FILTER">
        <span class="highlight-ring">
          <span class="highlight-thumb">
            <img src="${h.img}" alt="${h.name} highlight" loading="lazy" />
          </span>
        </span>
        <span class="highlight-name">${h.name}</span>
      </button>
    `
  ).join("");

  highlightsTrack.querySelectorAll(".highlight-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.filter);
      document.getElementById("archive").scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* ---------- Gallery Filtering & Rendering ---------- */
function getFilteredPhotos() {
  return activeFilter === "all"
    ? photos
    : photos.filter((p) => p.category === activeFilter);
}

function getPhotoSrc(photo) {
  return photo.file;
}

const cardObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        cardObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
);

function renderGallery() {
  const fullList = getFilteredPhotos();
  const displayList = activeView === "filmstrip" ? fullList.slice(0, Math.max(visibleLimit, 12)) : fullList.slice(0, visibleLimit);
  const remaining = Math.max(0, fullList.length - displayList.length);

  filterCount.textContent =
    activeFilter === "all"
      ? `SHOWING ${String(displayList.length).padStart(2, "0")} / ${String(fullList.length).padStart(2, "0")}`
      : `SHOWING ${String(displayList.length).padStart(2, "0")} OF ${String(fullList.length).padStart(2, "0")} IN CATEGORY`;

  const loadMoreWrap = document.getElementById("loadMoreWrap");
  const loadMoreText = document.getElementById("loadMoreText");
  const loadMoreMeta = document.getElementById("loadMoreMeta");
  if (loadMoreWrap) {
    loadMoreWrap.hidden = activeView === "filmstrip" || remaining === 0;
    if (remaining > 0) {
      const nextBatch = Math.min(12, remaining);
      loadMoreText.textContent = `View More Photos (+${nextBatch})`;
      loadMoreMeta.textContent = `${remaining} MORE IN ${activeFilter === "all" ? "FULL ARCHIVE" : "THIS CATEGORY"}`;
    }
  }

  // Toggle view containers
  const isFilm = activeView === "filmstrip";
  galleryContainer.hidden = isFilm;
  filmstripWrapper.hidden = !isFilm;
  galleryContainer.className = `gallery-container view-${activeView === "grid" ? "grid" : "editorial"}`;

  if (!isFilm) {
    galleryContainer.innerHTML = displayList
      .map(
        (p) => `
        <article class="photo-card" data-id="${p.id}" data-cursor="VIEW" role="button" tabindex="0" aria-label="View ${p.title} — ${p.location}">
          <div class="photo-frame">
            <img src="${getPhotoSrc(p)}" alt="${p.title} — ${p.location}" loading="lazy" decoding="async" />
            <div class="photo-overlay">
              <div class="overlay-top">
                <span>FRAME ${p.frame}</span>
                <span>${p.device.toUpperCase()}</span>
              </div>
              <div class="overlay-bottom">
                <span class="overlay-caption">${p.title}</span>
                <span class="mono-dim">${p.location}</span>
              </div>
            </div>
          </div>
          <div class="photo-meta">
            <h3 class="photo-title">${p.title}</h3>
            <span class="photo-sub">${p.location} · ${p.frame}</span>
          </div>
        </article>
      `
      )
      .join("");

    galleryContainer.querySelectorAll(".photo-card").forEach((card, i) => {
      card.style.transitionDelay = `${Math.min(i * 55, 240)}ms`;
      cardObserver.observe(card);
      card.addEventListener("click", () => openLightboxById(card.dataset.id));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightboxById(card.dataset.id);
        }
      });
    });
  } else {
    filmstripTrack.innerHTML = displayList
      .map(
        (p) => `
        <article class="filmstrip-card" data-id="${p.id}" data-cursor="INSPECT" role="button" tabindex="0" aria-label="Inspect ${p.title} — ${p.location}">
          <div class="photo-frame">
            <img src="${getPhotoSrc(p)}" alt="${p.title} — ${p.location}" loading="lazy" decoding="async" />
            <div class="photo-overlay">
              <div class="overlay-top">
                <span>${p.frame}</span>
                <span>${p.device.toUpperCase()}</span>
              </div>
              <div class="overlay-bottom">
                <span class="overlay-caption">${p.title}</span>
              </div>
            </div>
          </div>
          <div class="photo-meta">
            <h3 class="photo-title">${p.title}</h3>
            <span class="photo-sub">${p.date}</span>
          </div>
        </article>
      `
      )
      .join("");

    filmstripTrack.querySelectorAll(".filmstrip-card").forEach((card) => {
      card.addEventListener("click", () => openLightboxById(card.dataset.id));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightboxById(card.dataset.id);
        }
      });
    });
  }
}

function updateFilterCounts() {
  const labels = {
    all: "Featured",
    atmosphere: "Atmosphere & Sky",
    nature: "Monsoon & Nature",
    street: "Street & Lines",
    portraits: "Portraits & Culture",
    conceptual: "Conceptual"
  };
  document.querySelectorAll(".filter-pill").forEach((pill) => {
    const f = pill.dataset.filter;
    const count = f === "all" ? 10 : photos.filter((p) => p.category === f).length;
    pill.textContent = `${labels[f]} (${count})`;
  });
}

function applyFilter(filter) {
  activeFilter = filter;
  visibleLimit = filter === "all" ? 10 : 12;
  document.querySelectorAll(".filter-pill").forEach((pill) => {
    const isActive = pill.dataset.filter === filter;
    pill.classList.toggle("active", isActive);
    pill.setAttribute("aria-selected", String(isActive));
  });
  renderGallery();
}

function applyView(view) {
  activeView = view;
  document.querySelectorAll(".view-btn").forEach((btn) => {
    const isActive = btn.dataset.view === view;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  renderGallery();
}

/* ---------- Lightbox ---------- */
function openLightboxById(id) {
  const list = getFilteredPhotos();
  const idx = list.findIndex((p) => p.id === id);
  currentLightboxIdx = idx >= 0 ? idx : 0;
  updateLightboxContent();
  lightbox.hidden = false;
  document.body.classList.add("modal-open");
}

function closeLightbox() {
  lightbox.hidden = true;
  lbStage.classList.remove("zoomed");
  document.getElementById("lbZoomText").textContent = "Zoom +";
  document.body.classList.remove("modal-open");
}

function updateLightboxContent() {
  const list = getFilteredPhotos();
  if (!list.length) return;
  const p = list[currentLightboxIdx];

  lbStage.classList.remove("zoomed");
  document.getElementById("lbZoomText").textContent = "Zoom +";
  lbImage.src = getPhotoSrc(p);
  lbImage.alt = `${p.title} — ${p.location}`;
  document.getElementById("lbIndex").textContent = String(currentLightboxIdx + 1).padStart(2, "0");
  document.getElementById("lbTotal").textContent = String(list.length).padStart(2, "0");
  document.getElementById("lbCategory").textContent = p.categoryLabel;
  document.getElementById("lbDate").textContent = p.date;
  document.getElementById("lbTitle").textContent = p.title;
  document.getElementById("lbCaption").textContent = p.caption;
  document.getElementById("lbDevice").textContent = p.device;
  document.getElementById("lbLocation").textContent = p.location;
  document.getElementById("lbIgLink").href = p.igUrl;

  document.getElementById("lbPalette").innerHTML = p.palette
    .map((hex) => `<span class="swatch" style="background:${hex}" title="${hex}"></span>`)
    .join("");

  document.getElementById("lbTags").innerHTML = p.tags
    .map((tag) => `<span>${tag}</span>`)
    .join("");
}

function stepLightbox(dir) {
  const list = getFilteredPhotos();
  currentLightboxIdx = (currentLightboxIdx + dir + list.length) % list.length;
  updateLightboxContent();
}

/* ---------- Wire Events ---------- */
function initEvents() {
  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => applyFilter(pill.dataset.filter));
  });

  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyView(btn.dataset.view));
  });

  const loadMoreBtn = document.getElementById("loadMoreBtn");
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", () => {
      visibleLimit += 12;
      renderGallery();
    });
  }

  document.getElementById("heroFilmstripBtn").addEventListener("click", () => {
    applyView("filmstrip");
    document.getElementById("archive").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("stripPrev").addEventListener("click", () => {
    filmstripTrack.scrollBy({ left: -420, behavior: "smooth" });
  });
  document.getElementById("stripNext").addEventListener("click", () => {
    filmstripTrack.scrollBy({ left: 420, behavior: "smooth" });
  });

  // Lightbox
  document.getElementById("lbCloseBtn").addEventListener("click", closeLightbox);
  document.getElementById("lightboxBackdrop").addEventListener("click", closeLightbox);
  document.getElementById("lbPrevBtn").addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lbNextBtn").addEventListener("click", () => stepLightbox(1));

  document.getElementById("lbZoomBtn").addEventListener("click", () => {
    const zoomed = lbStage.classList.toggle("zoomed");
    document.getElementById("lbZoomText").textContent = zoomed ? "Zoom −" : "Zoom +";
  });
  lbImage.addEventListener("click", () => {
    const zoomed = lbStage.classList.toggle("zoomed");
    document.getElementById("lbZoomText").textContent = zoomed ? "Zoom −" : "Zoom +";
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (!lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key.toLowerCase() === "z") {
        const zoomed = lbStage.classList.toggle("zoomed");
        document.getElementById("lbZoomText").textContent = zoomed ? "Zoom −" : "Zoom +";
      }
    }
  });

  // Copy handle
  document.getElementById("copyHandleBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("@click_able_moments");
      document.getElementById("copyHandleLabel").textContent = "Copied @click_able_moments ✓";
      showToast("Copied @click_able_moments to clipboard");
      setTimeout(() => {
        document.getElementById("copyHandleLabel").textContent = "Copy @click_able_moments";
      }, 2200);
    } catch {
      showToast("@click_able_moments");
    }
  });
}

/* ---------- Boot ---------- */
renderHighlights();
updateFilterCounts();
renderGallery();
initCursor();
initScrollEffects();
initHeroSlides();
initEvents();
runPreloader();
