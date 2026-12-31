(() => {
  "use strict";

  const THEME_KEY = "portfolio-theme";
  const THEME_COLORS = {
    dark: "#0c1411",
    light: "#dfe3d8",
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  const currentPath = window.location.pathname;
  const isProjectSubpage = /\/projets\/[^/]*$/i.test(currentPath);
  const currentFile = currentPath.split("/").pop() || "index.html";
  const basePrefix = isProjectSubpage ? "../" : "";

  /* ------------------------------------------------------------------------
     0. Micro-Toast Helper & Clipboard Copy
     ------------------------------------------------------------------------ */
  let toastEl = null;
  let toastTimer = 0;

  const showToast = (message) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "micro-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl?.classList.remove("is-visible");
    }, 2200);
  };

  const copyTextToClipboard = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };

  /* ------------------------------------------------------------------------
     1. Theme Toggle & Persistence
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  const themeButtons = document.querySelectorAll(".theme-toggle");

  const getCurrentTheme = () =>
    root.getAttribute("data-theme") === "light" ? "light" : "dark";

  const syncThemeUI = (theme) => {
    root.setAttribute("data-theme", theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", THEME_COLORS[theme] || THEME_COLORS.dark);
    }

    const isLight = theme === "light";
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isLight));
      btn.setAttribute(
        "aria-label",
        isLight ? "Activer le thème sombre forêt nocturne" : "Activer le thème clair organique"
      );
      btn.setAttribute(
        "title",
        isLight ? "Passer en mode sombre" : "Passer en mode clair"
      );
    });
  };

  const toggleTheme = () => {
    const nextTheme = getCurrentTheme() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, nextTheme);
    } catch {
      // Ignore storage restrictions (e.g. private browsing / file://)
    }
    syncThemeUI(nextTheme);
  };

  syncThemeUI(getCurrentTheme());

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", toggleTheme);
  });

  /* ------------------------------------------------------------------------
     2. Adaptive Floating Navbar, Reading Progress, Back-to-Top & Journey Track
     ------------------------------------------------------------------------ */
  const header = document.querySelector(".site-header");
  let progressBar = document.querySelector(".scroll-progress");
  if (!progressBar) {
    progressBar = document.createElement("div");
    progressBar.className = "scroll-progress";
    progressBar.setAttribute("aria-hidden", "true");
    document.body.prepend(progressBar);
  }

  let backToTopBtn = document.querySelector(".back-to-top");
  if (!backToTopBtn) {
    backToTopBtn = document.createElement("button");
    backToTopBtn.type = "button";
    backToTopBtn.className = "back-to-top";
    backToTopBtn.setAttribute("aria-label", "Retour en haut de page");
    backToTopBtn.setAttribute("title", "Retour en haut");
    backToTopBtn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"></path></svg>';
    document.body.appendChild(backToTopBtn);
  }

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion.matches ? "auto" : "smooth",
    });
  });

  const journeyTracks = Array.from(document.querySelectorAll("[data-journey]"));

  const updateJourneyTracks = () => {
    if (!journeyTracks.length) return;
    const vh = window.innerHeight || 800;
    const triggerY = vh * 0.62;

    journeyTracks.forEach((track) => {
      const steps = Array.from(track.querySelectorAll(".journey-step"));
      if (prefersReducedMotion.matches) {
        track.style.setProperty("--journey-progress", "1");
        steps.forEach((step) => step.classList.add("is-lit"));
        return;
      }

      const rail = track.querySelector(".journey-rail");
      const railRect = rail ? rail.getBoundingClientRect() : track.getBoundingClientRect();
      const railHeight = Math.max(railRect.height, 1);
      const rawProgress = (triggerY - railRect.top) / railHeight;
      const progress = Math.min(Math.max(rawProgress, 0), 1);
      track.style.setProperty("--journey-progress", progress.toFixed(4));

      const fillTipY = railRect.top + railHeight * progress;
      steps.forEach((step) => {
        const node = step.querySelector(".journey-node") || step;
        const nodeRect = node.getBoundingClientRect();
        const nodeCenterY = nodeRect.top + nodeRect.height / 2;
        step.classList.toggle("is-lit", nodeCenterY <= fillTipY + 14);
      });
    });
  };

  let scrollTicking = false;
  const updateScrollUI = () => {
    scrollTicking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;

    progressBar.style.setProperty("--scroll-progress", progress.toFixed(4));
    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 24);
    }
    if (backToTopBtn) {
      backToTopBtn.classList.toggle("is-visible", scrollY > 360);
    }
    updateJourneyTracks();
  };

  const onScroll = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------------
     3. Active Navigation Highlight & Mobile Menu
     ------------------------------------------------------------------------ */
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".site-nav");

  const closeMenu = () => {
    if (!navigation) return;
    navigation.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
  };

  menuButton?.addEventListener("click", () => {
    if (!navigation) return;
    const isOpen = navigation.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  navigation?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (event) => {
    if (!navigation?.classList.contains("is-open")) return;
    if (header && !header.contains(event.target)) {
      closeMenu();
    }
  });

  if (navigation) {
    navigation.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href") || "";
      if (href.startsWith("mailto:") || href.startsWith("http")) return;
      const targetFile = href.split("#")[0].split("/").pop();
      const matches =
        (isProjectSubpage && targetFile === "competences.html") ||
        (!isProjectSubpage && targetFile === currentFile);

      if (matches) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Cascading Scroll Reveals & Fraunces Masked Headline Reveal
     ------------------------------------------------------------------------ */
  const initScrollReveals = () => {
    if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    const revealSelector = [
      ".home-focus-card",
      ".skill-card",
      ".project-row",
      ".facts > div",
      ".competence-card",
      ".tool-card",
      ".about-value-card",
      ".about-timeline-item",
      ".bts-stats > div",
      ".bts-option-card",
      ".bts-domain-card",
      ".bts-program-grid article",
      ".bts-after-card",
      ".contact-info-card",
      ".meta-list > div",
      ".contact-banner",
      ".bts-source-banner",
      ".about-cta",
      ".prose-grid",
      ".section-heading",
      ".project-summary-bar",
    ].join(",");

    const targets = Array.from(document.querySelectorAll(revealSelector)).filter(
      (el) => !el.closest(".competence-modal") && !el.closest(".cmd-palette")
    );

    const headlines = Array.from(document.querySelectorAll("main h1, main h2")).filter(
      (el) => !el.closest(".competence-modal") && !el.closest(".cmd-palette")
    );

    if (!targets.length && !headlines.length) return;

    const groupCounters = new WeakMap();
    targets.forEach((el) => {
      el.setAttribute("data-reveal", "");
      const parent = el.parentElement || document.body;
      const idx = groupCounters.get(parent) || 0;
      groupCounters.set(parent, idx + 1);
      el.style.setProperty("--reveal-delay", `${Math.min(idx * 60, 360)}ms`);
    });

    headlines.forEach((el) => {
      el.setAttribute("data-headline-reveal", "");
    });

    root.classList.add("js-reveal-ready");

    const unrevealedHeadlines = new Set(headlines);

    const checkHeadlines = () => {
      if (!unrevealedHeadlines.size) return;
      const vh = window.innerHeight || 800;
      unrevealedHeadlines.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 24 && rect.bottom >= -24) {
          el.classList.add("is-revealed");
          unrevealedHeadlines.delete(el);
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            entry.target.querySelectorAll("[data-headline-reveal]").forEach((h) => {
              h.classList.add("is-revealed");
              unrevealedHeadlines.delete(h);
            });
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    targets.forEach((el) => observer.observe(el));

    headlines.forEach((el) => {
      if (el.tagName === "H1") {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            el.classList.add("is-revealed");
            unrevealedHeadlines.delete(el);
          });
        });
      }
    });

    window.addEventListener("scroll", checkHeadlines, { passive: true });
    window.addEventListener("resize", checkHeadlines, { passive: true });
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(checkHeadlines);
    });
  };

  initScrollReveals();

  /* ------------------------------------------------------------------------
     5. Subtle 3D Tilt on Home Hero Card (pointer: fine only, max 2.5 deg)
     ------------------------------------------------------------------------ */
  const initHeroTilt = () => {
    if (prefersReducedMotion.matches || !canHover.matches) return;
    const heroMedia = document.querySelector(".hero-media");
    const heroFrame = heroMedia?.querySelector(".hero-photo-frame");
    if (!heroMedia || !heroFrame) return;

    const MAX_TILT = 2.5;
    let tiltRaf = 0;
    let px = 0;
    let py = 0;

    heroMedia.addEventListener(
      "pointerenter",
      () => {
        heroMedia.classList.add("is-tilting");
      },
      { passive: true }
    );

    heroMedia.addEventListener(
      "pointermove",
      (event) => {
        px = event.clientX;
        py = event.clientY;
        if (tiltRaf) return;
        tiltRaf = window.requestAnimationFrame(() => {
          tiltRaf = 0;
          const rect = heroFrame.getBoundingClientRect();
          const nx = Math.min(Math.max((px - rect.left) / rect.width, 0), 1);
          const ny = Math.min(Math.max((py - rect.top) / rect.height, 0), 1);
          const rotY = (nx - 0.5) * (MAX_TILT * 2);
          const rotX = (0.5 - ny) * (MAX_TILT * 2);
          heroFrame.style.setProperty("--tilt-rx", `${rotX.toFixed(2)}deg`);
          heroFrame.style.setProperty("--tilt-ry", `${rotY.toFixed(2)}deg`);
          heroFrame.style.setProperty("--sheen-x", `${(nx * 100).toFixed(1)}%`);
          heroFrame.style.setProperty("--sheen-y", `${(ny * 100).toFixed(1)}%`);
        });
      },
      { passive: true }
    );

    heroMedia.addEventListener(
      "pointerleave",
      () => {
        if (tiltRaf) {
          window.cancelAnimationFrame(tiltRaf);
          tiltRaf = 0;
        }
        heroMedia.classList.remove("is-tilting");
        heroFrame.style.setProperty("--tilt-rx", "0deg");
        heroFrame.style.setProperty("--tilt-ry", "0deg");
      },
      { passive: true }
    );
  };

  initHeroTilt();

  /* ------------------------------------------------------------------------
     6. Mouse-Following Spotlight Halo on Bento Cards
     ------------------------------------------------------------------------ */
  const initCardSpotlight = () => {
    if (prefersReducedMotion.matches || !canHover.matches) return;

    const cardSelector = [
      ".home-focus-card",
      ".skill-card",
      ".competence-card",
      ".tool-card",
      ".contact-info-card",
      ".about-value-card",
      ".bts-option-card",
      ".bts-domain-card",
      ".bts-after-card",
      ".bts-program-grid article",
    ].join(",");

    document.querySelectorAll(cardSelector).forEach((card) => {
      let frameId = 0;
      let latestX = 0;
      let latestY = 0;

      card.addEventListener(
        "pointermove",
        (event) => {
          latestX = event.clientX;
          latestY = event.clientY;
          if (frameId) return;

          frameId = window.requestAnimationFrame(() => {
            frameId = 0;
            const rect = card.getBoundingClientRect();
            card.style.setProperty("--mx", `${(latestX - rect.left).toFixed(1)}px`);
            card.style.setProperty("--my", `${(latestY - rect.top).toFixed(1)}px`);
          });
        },
        { passive: true }
      );
    });
  };

  initCardSpotlight();

  /* ------------------------------------------------------------------------
     7. Competence Filters & Modal Viewer (competences.html)
     ------------------------------------------------------------------------ */
  const competenceModal = document.querySelector("#competence-modal");
  let lastFocusedTrigger = null;

  const openCompetenceModal = (trigger) => {
    if (!competenceModal || !trigger) return;
    lastFocusedTrigger = trigger;
    const setField = (selector, value) => {
      const el = competenceModal.querySelector(selector);
      if (el) el.textContent = value || "";
    };
    setField("[data-modal-category]", trigger.dataset.detailCategory);
    setField("[data-modal-title]", trigger.dataset.detailTitle);
    setField("[data-modal-document-title]", trigger.dataset.detailTitle);
    setField("[data-modal-period]", trigger.dataset.detailPeriod);
    setField("[data-modal-context]", trigger.dataset.detailContext);
    setField("[data-modal-problem]", trigger.dataset.detailProblem);
    setField("[data-modal-solution]", trigger.dataset.detailSolution);
    setField("[data-modal-resolution]", trigger.dataset.detailResolution);
    setField("[data-modal-conclusion]", trigger.dataset.detailConclusion);
    setField("[data-modal-skills]", trigger.dataset.detailSkills);

    const pdfPath = trigger.dataset.detailPdf || "";
    const viewLink = competenceModal.querySelector("[data-modal-view]");
    const dlLink = competenceModal.querySelector("[data-modal-download]");
    if (viewLink) {
      viewLink.href = pdfPath || "#";
      viewLink.dataset.pdfViewer = "";
      viewLink.dataset.pdfTitle = trigger.dataset.detailTitle || "Fiche PDF";
      viewLink.dataset.pdfDownload = trigger.dataset.detailDownload || "";
      viewLink.hidden = !pdfPath;
    }
    if (dlLink) {
      dlLink.href = pdfPath || "#";
      dlLink.setAttribute("download", trigger.dataset.detailDownload || "");
      dlLink.hidden = !pdfPath;
    }

    competenceModal.hidden = false;
    document.body.classList.add("modal-open");
    competenceModal.querySelector(".modal-close")?.focus();
  };

  const closeCompetenceModal = () => {
    if (!competenceModal || competenceModal.hidden) return;
    competenceModal.hidden = true;
    document.body.classList.remove("modal-open");
    lastFocusedTrigger?.focus();
    lastFocusedTrigger = null;
  };

  document.querySelectorAll("[data-detail-trigger]").forEach((trigger) => {
    trigger.addEventListener("click", () => openCompetenceModal(trigger));
  });

  competenceModal?.querySelectorAll("[data-modal-close]").forEach((control) => {
    control.addEventListener("click", closeCompetenceModal);
  });

  const filterBar = document.querySelector(".competence-filters");
  const competenceCards = Array.from(document.querySelectorAll(".competence-grid .competence-card"));
  const filterStatus = document.querySelector(".filter-status");

  const applyCompetenceFilter = (category) => {
    if (!filterBar || !competenceCards.length) return;
    filterBar.querySelectorAll("[data-filter]").forEach((btn) => {
      const active = btn.dataset.filter === category;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    let visibleCount = 0;
    competenceCards.forEach((card) => {
      const match = category === "all" || card.dataset.category === category;
      card.classList.toggle("is-filtered-out", !match);
      card.hidden = !match;
      if (match) {
        visibleCount += 1;
        card.classList.add("is-visible");
        if (!prefersReducedMotion.matches) {
          card.classList.remove("is-filter-enter");
          // Force reflow for smooth re-entry
          void card.offsetWidth;
          card.style.animationDelay = `${Math.min((visibleCount - 1) * 35, 210)}ms`;
          card.classList.add("is-filter-enter");
        }
      }
    });

    if (filterStatus) {
      filterStatus.textContent = `${visibleCount} fiche${visibleCount > 1 ? "s" : ""} affichée${
        visibleCount > 1 ? "s" : ""
      }`;
    }
  };

  if (filterBar) {
    filterBar.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyCompetenceFilter(btn.dataset.filter || "all");
      });
    });
  }

  const openFicheFromHash = () => {
    if (!competenceModal) return;
    const match = /^#fiche-(\d{2})$/.exec(window.location.hash);
    if (!match) return;
    const card = document.querySelector(`.competence-card[data-fiche="${match[1]}"]`);
    const trigger = card?.querySelector("[data-detail-trigger]") || card;
    if (!card || !trigger) return;
    applyCompetenceFilter("all");
    card.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth", block: "center" });
    openCompetenceModal(trigger);
  };

  openFicheFromHash();
  window.addEventListener("hashchange", openFicheFromHash);

  /* ------------------------------------------------------------------------
     8. Infinite Photo Ribbon, Reflex Viewfinder & Smooth Lightbox (photos.html)
     ------------------------------------------------------------------------ */
  const ribbonTrack = document.querySelector(".photo-ribbon-track");
  let ribbonClone = null;

  if (ribbonTrack) {
    const primaryGroup = ribbonTrack.querySelector(".photo-ribbon-group");
    if (primaryGroup) {
      const cards = Array.from(primaryGroup.querySelectorAll(".ribbon-card"));
      const total = cards.length;
      cards.forEach((card, idx) => {
        if (card.querySelector(".viewfinder")) return;
        const vf = document.createElement("span");
        vf.className = "viewfinder";
        vf.setAttribute("aria-hidden", "true");
        vf.innerHTML = `
          <span class="vf-corner vf-corner--tl"></span>
          <span class="vf-corner vf-corner--tr"></span>
          <span class="vf-corner vf-corner--bl"></span>
          <span class="vf-corner vf-corner--br"></span>
          <span class="vf-crosshair"></span>
          <span class="vf-counter">${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}</span>
        `;
        card.appendChild(vf);
      });

      if (ribbonTrack.querySelectorAll(".photo-ribbon-group").length === 1) {
        ribbonClone = primaryGroup.cloneNode(true);
        ribbonClone.setAttribute("aria-hidden", "true");
        ribbonClone.querySelectorAll("img").forEach((img) => {
          img.setAttribute("tabindex", "-1");
        });
        ribbonTrack.appendChild(ribbonClone);
      }

      const calibrateRibbonSpeed = () => {
        const groupWidth = primaryGroup.getBoundingClientRect().width;
        if (groupWidth < 100) return;
        const pxPerSecond = window.matchMedia("(max-width: 720px)").matches ? 58 : 72;
        const durationSec = Math.max(28, Math.round((groupWidth / pxPerSecond) * 10) / 10);
        ribbonTrack.style.setProperty("--ribbon-duration", `${durationSec}s`);
      };

      calibrateRibbonSpeed();
      window.addEventListener("load", calibrateRibbonSpeed, { once: true });
      let ribbonResizeTimer = 0;
      window.addEventListener("resize", () => {
        window.clearTimeout(ribbonResizeTimer);
        ribbonResizeTimer = window.setTimeout(calibrateRibbonSpeed, 200);
      }, { passive: true });
    }
  }

  const galleryImages = Array.from(
    document.querySelectorAll(
      ".photo-ribbon-group:not([aria-hidden='true']) img, [data-lightbox]"
    )
  );

  let lightbox = null;
  let lightboxIndex = 0;

  const closeLightbox = () => {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  };

  if (galleryImages.length) {
    lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-hidden", "true");
    lightbox.setAttribute("aria-label", "Galerie photo en plein écran");
    lightbox.innerHTML = `
      <button class="lightbox-btn lightbox-close" type="button" aria-label="Fermer">×</button>
      <button class="lightbox-btn lightbox-prev" type="button" aria-label="Photo précédente">←</button>
      <div class="lightbox-stage">
        <div class="lightbox-frame">
          <img class="lightbox-img" src="" alt="">
          <span class="viewfinder viewfinder--lightbox" aria-hidden="true">
            <span class="vf-corner vf-corner--tl"></span>
            <span class="vf-corner vf-corner--tr"></span>
            <span class="vf-corner vf-corner--bl"></span>
            <span class="vf-corner vf-corner--br"></span>
            <span class="vf-hud">VISÉE · 01 / 06</span>
          </span>
        </div>
        <div class="lightbox-meta">
          <span class="lightbox-caption"></span>
          <span class="lightbox-counter"></span>
        </div>
      </div>
      <button class="lightbox-btn lightbox-next" type="button" aria-label="Photo suivante">→</button>
    `;
    document.body.appendChild(lightbox);

    const lbImg = lightbox.querySelector(".lightbox-img");
    const lbCaption = lightbox.querySelector(".lightbox-caption");
    const lbCounter = lightbox.querySelector(".lightbox-counter");
    const lbHud = lightbox.querySelector(".vf-hud");
    const btnPrev = lightbox.querySelector(".lightbox-prev");
    const btnNext = lightbox.querySelector(".lightbox-next");
    const btnClose = lightbox.querySelector(".lightbox-close");

    const showLightboxImage = (index) => {
      lightboxIndex = (index + galleryImages.length) % galleryImages.length;
      const img = galleryImages[lightboxIndex];
      const countLabel = `${String(lightboxIndex + 1).padStart(2, "0")} / ${String(
        galleryImages.length
      ).padStart(2, "0")}`;
      lbImg.src = img.dataset.full || img.currentSrc || img.src;
      lbImg.alt = img.alt || "";
      lbCaption.textContent = img.dataset.caption || img.alt || "";
      lbCounter.textContent = countLabel;
      if (lbHud) {
        lbHud.textContent = `VISÉE · ${countLabel}`;
      }

      const hasMultiple = galleryImages.length > 1;
      btnPrev.hidden = !hasMultiple;
      btnNext.hidden = !hasMultiple;
    };

    const openLightbox = (index) => {
      showLightboxImage(index);
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      btnClose.focus();
    };

    galleryImages.forEach((img, index) => {
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      const card = img.closest(".ribbon-card");
      if (card) {
        card.addEventListener("click", (event) => {
          if (event.target === img) return;
          openLightbox(index);
        });
      }
      img.addEventListener("click", () => openLightbox(index));
      img.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openLightbox(index);
        }
      });
    });

    if (ribbonClone) {
      ribbonClone.querySelectorAll(".ribbon-card").forEach((card, index) => {
        card.addEventListener("click", () => openLightbox(index));
      });
    }

    btnClose.addEventListener("click", closeLightbox);
    btnPrev.addEventListener("click", () => showLightboxImage(lightboxIndex - 1));
    btnNext.addEventListener("click", () => showLightboxImage(lightboxIndex + 1));

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (event.key === "ArrowLeft") showLightboxImage(lightboxIndex - 1);
      if (event.key === "ArrowRight") showLightboxImage(lightboxIndex + 1);
    });
  }

  /* ------------------------------------------------------------------------
     9. Copy Email Button & Custom PDF.js Canvas Viewer
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const email = btn.dataset.copyEmail || "timeadambra@gmail.com";
      const ok = await copyTextToClipboard(email);
      if (ok) {
        btn.classList.add("is-copied");
        const icon = btn.querySelector(".copy-icon");
        if (icon) icon.textContent = "✓";
        showToast("Copié");
        window.setTimeout(() => {
          btn.classList.remove("is-copied");
          if (icon) icon.textContent = "⧉";
        }, 1800);
      }
    });
  });

  const PDFJS_CDNS = [
    {
      script: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
      worker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
    },
    {
      script: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js",
      worker: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js",
    },
  ];

  let pdfjsPromise = null;
  const pdfDocCache = new Map();

  const loadScriptOnce = (src) =>
    new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-pdfjs-src="${src}"]`);
      if (existing) {
        if (window.pdfjsLib) return resolve(window.pdfjsLib);
        existing.addEventListener("load", () => resolve(window.pdfjsLib), { once: true });
        existing.addEventListener("error", () => reject(new Error("Script load failed")), { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.dataset.pdfjsSrc = src;
      s.addEventListener("load", () => {
        if (window.pdfjsLib) resolve(window.pdfjsLib);
        else {
          s.remove();
          reject(new Error("pdfjsLib missing after load"));
        }
      }, { once: true });
      s.addEventListener("error", () => {
        s.remove();
        reject(new Error(`Failed to load ${src}`));
      }, { once: true });
      document.head.appendChild(s);
    });

  const loadPdfJs = () => {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsPromise) return pdfjsPromise;

    pdfjsPromise = (async () => {
      let lastError = null;
      for (const cdn of PDFJS_CDNS) {
        try {
          const lib = await loadScriptOnce(cdn.script);
          lib.GlobalWorkerOptions.workerSrc = cdn.worker;
          return lib;
        } catch (err) {
          lastError = err;
        }
      }
      pdfjsPromise = null;
      throw lastError || new Error("Impossible de charger PDF.js");
    })();

    return pdfjsPromise;
  };

  const resolvePdfUrl = (rawUrl) => {
    try {
      return new URL(rawUrl, window.location.href).href;
    } catch {
      return rawUrl;
    }
  };

  const getPdfDocument = (rawUrl) => {
    const cleanUrl = resolvePdfUrl(String(rawUrl || "").split("#")[0]);
    if (pdfDocCache.has(cleanUrl)) return pdfDocCache.get(cleanUrl);
    const promise = loadPdfJs()
      .then((lib) => lib.getDocument({ url: cleanUrl }).promise)
      .catch((err) => {
        pdfDocCache.delete(cleanUrl);
        throw err;
      });
    pdfDocCache.set(cleanUrl, promise);
    return promise;
  };

  const inferPdfTitle = (trigger, fallbackUrl) => {
    if (trigger?.dataset?.pdfTitle) return trigger.dataset.pdfTitle;
    if (trigger?.dataset?.detailTitle) return trigger.dataset.detailTitle;
    const cardTitle = trigger?.closest(".doc-card, .competence-card, .bts-dossier-card, .cv-card")?.querySelector("h3, h2");
    if (cardTitle?.textContent?.trim()) return cardTitle.textContent.trim();
    const rawName = String(fallbackUrl || "").split("#")[0].split("?")[0].split("/").pop() || "Document PDF";
    return rawName.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ");
  };

  const inferPdfDownloadName = (trigger, url) => {
    if (trigger?.dataset?.pdfDownload) return trigger.dataset.pdfDownload;
    if (trigger?.dataset?.detailDownload) return trigger.dataset.detailDownload;
    const siblingDl = trigger?.parentElement?.querySelector("a[download]");
    if (siblingDl?.getAttribute("download")) return siblingDl.getAttribute("download");
    return String(url || "").split("#")[0].split("?")[0].split("/").pop() || "document.pdf";
  };

  // Build custom PDF.js modal viewer DOM once
  const pdfViewerModal = document.createElement("div");
  pdfViewerModal.id = "pdf-viewer-modal";
  pdfViewerModal.className = "pdf-viewer-modal";
  pdfViewerModal.hidden = true;
  pdfViewerModal.innerHTML = `
    <div class="pdf-viewer-backdrop" data-pdf-close></div>
    <section class="pdf-viewer-window" role="dialog" aria-modal="true" aria-labelledby="pdf-viewer-title">
      <header class="pdf-viewer-bar">
        <div class="pdf-viewer-heading">
          <span class="pdf-viewer-kicker">PDF · Aperçu</span>
          <h2 id="pdf-viewer-title" class="pdf-viewer-title">Document</h2>
        </div>
        <div class="pdf-viewer-controls" aria-label="Contrôles du document">
          <span class="pdf-viewer-page-counter" data-pdf-counter aria-live="polite">— / —</span>
          <div class="pdf-viewer-zoom-group" role="group" aria-label="Zoom">
            <button type="button" class="pdf-tool-btn" data-pdf-zoom="out" aria-label="Zoom arrière" title="Zoom arrière">−</button>
            <button type="button" class="pdf-tool-btn pdf-tool-btn--fit" data-pdf-zoom="fit" aria-label="Ajuster à la largeur" title="Ajuster à la largeur">Ajuster</button>
            <button type="button" class="pdf-tool-btn" data-pdf-zoom="in" aria-label="Zoom avant" title="Zoom avant">+</button>
          </div>
          <a class="pdf-tool-btn pdf-tool-btn--dl" data-pdf-dl href="#" download title="Télécharger le PDF" aria-label="Télécharger le PDF">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"></path></svg>
            <span class="pdf-dl-label">Télécharger</span>
          </a>
          <button type="button" class="pdf-tool-btn pdf-tool-btn--close" data-pdf-close aria-label="Fermer la visionneuse" title="Fermer (Échap)">×</button>
        </div>
      </header>
      <div class="pdf-viewer-body" data-pdf-body tabindex="0">
        <div class="pdf-viewer-state" data-pdf-state>
          <div class="pdf-spinner" aria-hidden="true"></div>
          <p class="pdf-state-text">Chargement du document…</p>
        </div>
        <div class="pdf-viewer-pages" data-pdf-pages></div>
      </div>
    </section>
  `;
  document.body.appendChild(pdfViewerModal);

  const pdfTitleEl = pdfViewerModal.querySelector("#pdf-viewer-title");
  const pdfCounterEl = pdfViewerModal.querySelector("[data-pdf-counter]");
  const pdfDlLink = pdfViewerModal.querySelector("[data-pdf-dl]");
  const pdfBodyEl = pdfViewerModal.querySelector("[data-pdf-body]");
  const pdfStateEl = pdfViewerModal.querySelector("[data-pdf-state]");
  const pdfPagesEl = pdfViewerModal.querySelector("[data-pdf-pages]");
  const btnZoomOut = pdfViewerModal.querySelector('[data-pdf-zoom="out"]');
  const btnZoomFit = pdfViewerModal.querySelector('[data-pdf-zoom="fit"]');
  const btnZoomIn = pdfViewerModal.querySelector('[data-pdf-zoom="in"]');

  const MIN_ZOOM = 0.6;
  const MAX_ZOOM = 2.4;
  const ZOOM_STEP = 0.2;

  let pdfLastFocus = null;
  let pdfActiveDoc = null;
  let pdfZoomFactor = 1;
  let pdfRenderToken = 0;
  let pdfActiveTasks = [];
  let pdfScrollRaf = 0;
  let pdfResizeTimer = 0;
  let pdfLastViewportWidth = 0;

  const cancelPdfRenderTasks = () => {
    pdfActiveTasks.forEach((task) => {
      try {
        task.cancel();
      } catch {
        // Ignore already cancelled tasks
      }
    });
    pdfActiveTasks = [];
  };

  const syncPdfZoomButtons = () => {
    pdfViewerModal.dataset.zoomFit = pdfZoomFactor <= 1.001 ? "true" : "false";
    if (btnZoomOut) btnZoomOut.disabled = !pdfActiveDoc || pdfZoomFactor <= MIN_ZOOM + 0.001;
    if (btnZoomIn) btnZoomIn.disabled = !pdfActiveDoc || pdfZoomFactor >= MAX_ZOOM - 0.001;
    if (btnZoomFit) {
      btnZoomFit.disabled = !pdfActiveDoc;
      btnZoomFit.textContent = Math.abs(pdfZoomFactor - 1) < 0.01 ? "Ajuster" : `${Math.round(pdfZoomFactor * 100)}%`;
    }
  };

  const showPdfLoading = (message = "Chargement du document…") => {
    pdfStateEl.hidden = false;
    pdfStateEl.innerHTML = `
      <div class="pdf-spinner" aria-hidden="true"></div>
      <p class="pdf-state-text"></p>
    `;
    pdfStateEl.querySelector(".pdf-state-text").textContent = message;
  };

  const showPdfFallback = (url, downloadName) => {
    pdfPagesEl.innerHTML = "";
    pdfCounterEl.textContent = "— / —";
    pdfStateEl.hidden = false;
    pdfStateEl.innerHTML = `
      <div class="pdf-fallback-card">
        <strong>Aperçu indisponible</strong>
        <p>Le moteur d’affichage PDF n’a pas pu être chargé depuis le CDN. Vous pouvez ouvrir ou télécharger le fichier directement.</p>
        <div class="pdf-fallback-actions">
          <a class="button button-primary" data-fallback-open href="#" target="_blank" rel="noopener">Ouvrir le PDF <span>↗</span></a>
          <a class="doc-action-secondary" data-fallback-dl href="#" download>Télécharger <span>↓</span></a>
        </div>
      </div>
    `;
    const openLink = pdfStateEl.querySelector("[data-fallback-open]");
    const dlLink = pdfStateEl.querySelector("[data-fallback-dl]");
    if (openLink) openLink.href = url;
    if (dlLink) {
      dlLink.href = url;
      dlLink.setAttribute("download", downloadName || "document.pdf");
    }
  };

  const updatePdfPageCounter = () => {
    pdfScrollRaf = 0;
    if (!pdfActiveDoc || pdfViewerModal.hidden) return;
    const sheets = Array.from(pdfPagesEl.querySelectorAll(".pdf-page-sheet"));
    if (!sheets.length) return;
    const bodyRect = pdfBodyEl.getBoundingClientRect();
    const probeY = bodyRect.top + Math.min(bodyRect.height * 0.35, 220);
    let current = 1;
    for (let i = 0; i < sheets.length; i += 1) {
      const r = sheets[i].getBoundingClientRect();
      if (r.top <= probeY) {
        current = i + 1;
      } else {
        break;
      }
    }
    pdfCounterEl.textContent = `${current} / ${pdfActiveDoc.numPages}`;
  };

  pdfBodyEl.addEventListener("scroll", () => {
    if (!pdfScrollRaf) {
      pdfScrollRaf = window.requestAnimationFrame(updatePdfPageCounter);
    }
  }, { passive: true });

  const renderPdfAllPages = async (doc, preserveScrollRatio = false) => {
    cancelPdfRenderTasks();
    const token = ++pdfRenderToken;
    const scrollRatio =
      preserveScrollRatio && pdfBodyEl.scrollHeight > pdfBodyEl.clientHeight
        ? pdfBodyEl.scrollTop / (pdfBodyEl.scrollHeight - pdfBodyEl.clientHeight)
        : 0;

    syncPdfZoomButtons();
    const total = doc.numPages;
    pdfCounterEl.textContent = `1 / ${total}`;

    const firstPage = await doc.getPage(1);
    if (token !== pdfRenderToken) return;

    const baseViewport = firstPage.getViewport({ scale: 1 });
    const bodyStyle = window.getComputedStyle(pdfBodyEl);
    const padX = (parseFloat(bodyStyle.paddingLeft) || 24) + (parseFloat(bodyStyle.paddingRight) || 24);
    const availWidth = Math.max(pdfBodyEl.clientWidth - padX - 2, 220);
    const maxFitWidth = Math.min(availWidth, 940);
    const fitScale = maxFitWidth / baseViewport.width;
    const targetScale = fitScale * pdfZoomFactor;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    pdfLastViewportWidth = pdfBodyEl.clientWidth;

    pdfPagesEl.innerHTML = "";
    const sheetRefs = [];
    for (let p = 1; p <= total; p += 1) {
      const sheet = document.createElement("div");
      sheet.className = "pdf-page-sheet is-loading";
      sheet.dataset.page = String(p);
      sheet.style.width = `${Math.floor(baseViewport.width * targetScale)}px`;
      sheet.style.height = `${Math.floor(baseViewport.height * targetScale)}px`;

      const canvas = document.createElement("canvas");
      const badge = document.createElement("span");
      badge.className = "pdf-page-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = `${p} / ${total}`;

      sheet.append(canvas, badge);
      pdfPagesEl.appendChild(sheet);
      sheetRefs.push({ sheet, canvas, pageNum: p });
    }

    pdfStateEl.hidden = true;
    if (preserveScrollRatio) {
      pdfBodyEl.scrollTop = Math.round(
        scrollRatio * Math.max(0, pdfBodyEl.scrollHeight - pdfBodyEl.clientHeight)
      );
    } else {
      pdfBodyEl.scrollTop = 0;
    }

    for (const item of sheetRefs) {
      if (token !== pdfRenderToken) return;
      try {
        const page = item.pageNum === 1 ? firstPage : await doc.getPage(item.pageNum);
        if (token !== pdfRenderToken) return;

        const vp = page.getViewport({ scale: targetScale });
        const cssW = Math.floor(vp.width);
        const cssH = Math.floor(vp.height);
        item.sheet.style.width = `${cssW}px`;
        item.sheet.style.height = `${cssH}px`;
        item.canvas.width = Math.floor(vp.width * dpr);
        item.canvas.height = Math.floor(vp.height * dpr);
        item.canvas.style.width = `${cssW}px`;
        item.canvas.style.height = `${cssH}px`;

        const ctx = item.canvas.getContext("2d", { alpha: false });
        if (!ctx) continue;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, vp.width, vp.height);

        const renderTask = page.render({ canvasContext: ctx, viewport: vp });
        pdfActiveTasks.push(renderTask);
        await renderTask.promise;
        item.sheet.classList.remove("is-loading");
      } catch (err) {
        if (err && err.name === "RenderingCancelledException") return;
        item.sheet.classList.remove("is-loading");
      }
    }

    updatePdfPageCounter();
  };

  const closePdfViewer = () => {
    if (pdfViewerModal.hidden) return;
    cancelPdfRenderTasks();
    pdfRenderToken += 1;
    pdfViewerModal.hidden = true;
    pdfActiveDoc = null;
    if (
      (!competenceModal || competenceModal.hidden) &&
      (!lightbox || !lightbox.classList.contains("is-open")) &&
      (!cmdPalette || cmdPalette.hidden)
    ) {
      document.body.classList.remove("modal-open");
    }
    pdfLastFocus?.focus();
    pdfLastFocus = null;
  };

  const openPdfViewer = async (rawUrl, title, downloadName) => {
    if (!rawUrl) return;
    const resolvedUrl = resolvePdfUrl(String(rawUrl).split("#")[0]);
    const finalDownload = downloadName || String(resolvedUrl).split("/").pop() || "document.pdf";

    pdfLastFocus = document.activeElement;
    pdfActiveDoc = null;
    pdfZoomFactor = 1;
    pdfViewerModal.dataset.zoomFit = "true";

    pdfTitleEl.textContent = title || "Document PDF";
    pdfCounterEl.textContent = "— / —";
    pdfDlLink.href = resolvedUrl;
    pdfDlLink.setAttribute("download", finalDownload);
    pdfPagesEl.innerHTML = "";
    syncPdfZoomButtons();
    showPdfLoading("Chargement du document…");

    pdfViewerModal.hidden = false;
    document.body.classList.add("modal-open");
    pdfViewerModal.querySelector("[data-pdf-close].pdf-tool-btn--close")?.focus();

    const token = ++pdfRenderToken;
    try {
      const doc = await getPdfDocument(resolvedUrl);
      if (token !== pdfRenderToken || pdfViewerModal.hidden) return;
      pdfActiveDoc = doc;
      await renderPdfAllPages(doc, false);
    } catch {
      if (token !== pdfRenderToken || pdfViewerModal.hidden) return;
      showPdfFallback(resolvedUrl, finalDownload);
    }
  };

  pdfViewerModal.querySelectorAll("[data-pdf-close]").forEach((el) => {
    el.addEventListener("click", closePdfViewer);
  });

  btnZoomOut?.addEventListener("click", () => {
    if (!pdfActiveDoc) return;
    pdfZoomFactor = Math.max(MIN_ZOOM, Math.round((pdfZoomFactor - ZOOM_STEP) * 10) / 10);
    renderPdfAllPages(pdfActiveDoc, true);
  });

  btnZoomIn?.addEventListener("click", () => {
    if (!pdfActiveDoc) return;
    pdfZoomFactor = Math.min(MAX_ZOOM, Math.round((pdfZoomFactor + ZOOM_STEP) * 10) / 10);
    renderPdfAllPages(pdfActiveDoc, true);
  });

  btnZoomFit?.addEventListener("click", () => {
    if (!pdfActiveDoc) return;
    pdfZoomFactor = 1;
    renderPdfAllPages(pdfActiveDoc, true);
  });

  // Inline CV Canvas Preview (a-propos.html & contact.html) — lazy via IntersectionObserver
  const cvCanvasCards = Array.from(document.querySelectorAll("[data-cv-canvas-card]"));

  const renderInlineCvCard = async (card) => {
    if (!card || card.dataset.cvRendering === "1") return;
    const rawSrc = card.dataset.pdfSrc;
    const canvas = card.querySelector(".cv-preview-canvas");
    if (!rawSrc || !canvas) return;

    const shell = card.closest(".cv-preview-shell");
    if (shell && shell.hidden) return;

    const targetWidth = Math.max(Math.floor(card.clientWidth || 720), 260);
    const renderedWidth = Number(card.dataset.cvRenderedWidth || 0);
    if (card.classList.contains("is-ready") && Math.abs(targetWidth - renderedWidth) < 28) {
      return;
    }

    card.dataset.cvRendering = "1";
    try {
      const doc = await getPdfDocument(rawSrc);
      const page = await doc.getPage(1);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = targetWidth / baseVp.width;
      const vp = page.getViewport({ scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      canvas.width = Math.floor(vp.width * dpr);
      canvas.height = Math.floor(vp.height * dpr);
      canvas.style.width = `${Math.floor(vp.width)}px`;
      canvas.style.height = `${Math.floor(vp.height)}px`;

      const ctx = canvas.getContext("2d", { alpha: false });
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      }
      card.dataset.cvRenderedWidth = String(targetWidth);
      card.classList.remove("is-error");
      card.classList.add("is-ready");
    } catch {
      card.classList.add("is-error");
      if (!card.querySelector(".cv-canvas-fallback")) {
        const resolvedUrl = resolvePdfUrl(rawSrc);
        const dlName = card.dataset.pdfDownload || "CV-Timea-Dambra.pdf";
        const fb = document.createElement("div");
        fb.className = "cv-canvas-fallback";
        fb.innerHTML = `
          <p>L’aperçu PDF n’a pas pu être chargé depuis le CDN.</p>
          <div class="pdf-fallback-actions">
            <a class="button button-primary" href="${resolvedUrl}" target="_blank" rel="noopener">Ouvrir le CV <span>↗</span></a>
            <a class="doc-action-secondary" href="${resolvedUrl}" download="${dlName}">Télécharger <span>↓</span></a>
          </div>
        `;
        card.appendChild(fb);
      }
    } finally {
      card.dataset.cvRendering = "0";
    }
  };

  if (cvCanvasCards.length) {
    if ("IntersectionObserver" in window) {
      const cvObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              renderInlineCvCard(entry.target);
              cvObserver.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "280px 0px" }
      );
      cvCanvasCards.forEach((card) => cvObserver.observe(card));
    } else {
      cvCanvasCards.forEach((card) => renderInlineCvCard(card));
    }

    cvCanvasCards.forEach((card) => {
      card.addEventListener("click", (event) => {
        if (event.target.closest("a")) return;
        openPdfViewer(
          card.dataset.pdfSrc,
          card.dataset.pdfTitle || "CV — Timéa D’ambra",
          card.dataset.pdfDownload || "CV-Timea-Dambra.pdf"
        );
      });
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPdfViewer(
            card.dataset.pdfSrc,
            card.dataset.pdfTitle || "CV — Timéa D’ambra",
            card.dataset.pdfDownload || "CV-Timea-Dambra.pdf"
          );
        }
      });
    });
  }

  document.querySelectorAll("[data-cv-preview-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.cvPreviewToggle;
      const shell = targetId ? document.getElementById(targetId) : null;
      if (!shell) return;
      const willOpen = shell.hidden;
      shell.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
      btn.textContent = willOpen ? "Masquer l’aperçu" : "Aperçu intégré";
      if (willOpen) {
        const card = shell.querySelector("[data-cv-canvas-card]");
        if (card) window.requestAnimationFrame(() => renderInlineCvCard(card));
      }
    });
  });

  // Global resize handler for active PDF modal & visible inline CV canvases
  window.addEventListener("resize", () => {
    window.clearTimeout(pdfResizeTimer);
    pdfResizeTimer = window.setTimeout(() => {
      if (
        !pdfViewerModal.hidden &&
        pdfActiveDoc &&
        Math.abs(pdfBodyEl.clientWidth - pdfLastViewportWidth) > 36
      ) {
        renderPdfAllPages(pdfActiveDoc, true);
      }
      cvCanvasCards.forEach((card) => {
        if (card.classList.contains("is-ready")) renderInlineCvCard(card);
      });
    }, 180);
  }, { passive: true });

  // Unified click interceptor for every PDF preview link (never native browser tab)
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const anchor = event.target.closest("a[href]");
    if (!anchor) return;
    if (anchor.hasAttribute("download")) return;
    if (anchor.closest("[data-pdf-state]") || anchor.closest(".cv-canvas-fallback")) return;

    const rawHref = anchor.getAttribute("href") || "";
    const isPdf = anchor.hasAttribute("data-pdf-viewer") || /\.pdf(?:$|[?#])/i.test(rawHref);
    if (!isPdf || rawHref === "#") return;

    event.preventDefault();
    openPdfViewer(
      rawHref,
      inferPdfTitle(anchor, rawHref),
      inferPdfDownloadName(anchor, rawHref)
    );
  });

  /* ------------------------------------------------------------------------
     10. Quick Command Palette (Ctrl + K / Cmd + K)
     ------------------------------------------------------------------------ */
  const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
  if (isMac) {
    document.querySelectorAll(".cmd-trigger kbd").forEach((el) => {
      el.textContent = "⌘ K";
    });
  }

  const normalizeText = (str) =>
    String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const CMD_ITEMS = [
    // Pages
    { group: "Pages", title: "Accueil", sub: "Vue d’ensemble, parcours, compétences et sélection", tag: "Page", path: "index.html", keywords: "home portfolio timea dambra" },
    { group: "Pages", title: "BTS SIO — Option SISR", sub: "Formation au lycée Louise Michel à Grenoble, options SISR & SLAM", tag: "Page", path: "bts-sio.html", keywords: "formation diplome sisr slam programme stage" },
    { group: "Pages", title: "À propos & Expériences", sub: "Profil, expériences professionnelles (SPIE ICS, Castorama...) et CV", tag: "Page", path: "a-propos.html", keywords: "profil bio nature grenoble experiences spie castorama cv" },
    { group: "Pages", title: "Compétences & Projets", sub: "12 fiches E6 (SIO-FRP-01 à 12) et projets documentés en PDF", tag: "Page", path: "competences.html", keywords: "fiches frp skills projets realisation e6" },
    { group: "Pages", title: "Personnel", sub: "Projet après le BTS, photographie et dessin graphique", tag: "Page", path: "personnel.html", keywords: "passion loisirs supdecom" },
    { group: "Pages", title: "Mon futur", sub: "Projet professionnel : Sup de Com, marketing digital et événementiel", tag: "Page", path: "futur.html", keywords: "supdecom marketing communication evenementiel bachelor" },
    { group: "Pages", title: "Photographie & dessin", sub: "Approche visuelle, galerie ruban et matériel Nikon / iPad Pro", tag: "Page", path: "photos.html", keywords: "galerie nikon d5100 tamron kodak ipad pro instagram" },
    { group: "Pages", title: "Contact", sub: "Formulaire rapide, copie e-mail, téléphone, CV et réseaux", tag: "Page", path: "contact.html", keywords: "email mail telephone linkedin instagram stage alternance cv" },

    // CV
    { group: "CV & Documents", title: "Voir le CV de Timéa D’ambra (PDF)", sub: "Curriculum vitae complet (1 page) — BTS SIO SISR, SPIE ICS, Castorama", tag: "CV · PDF", path: "docs/cv/cv-timea-dambra.pdf", viewer: true, downloadName: "CV-Timea-Dambra.pdf", keywords: "cv curriculum vitae resume pdf telecharger" },
    { group: "CV & Documents", title: "Télécharger le CV (PDF)", sub: "CV-Timea-Dambra.pdf", tag: "Télécharger", path: "docs/cv/cv-timea-dambra.pdf", download: "CV-Timea-Dambra.pdf", keywords: "cv download telecharger pdf" },

    // Projets & PDF Projets
    { group: "Projets", title: "Machine virtuelle Ubuntu & TP virus.sh", sub: "Cybersécurité · BTS SIO 1 · VirtualBox, Ubuntu, auth.log, virus.sh", tag: "Projet", path: "projets/cybersec-vm.html", keywords: "vm machine virtuelle linux virtualisation ubuntu virus" },
    { group: "Projets", title: "Présentation d’une entreprise (Apple)", sub: "CEJM · 2025 · Dossier de présentation", tag: "Projet", path: "projets/cejm.html", keywords: "apple economie juridique management" },
    { group: "Projets", title: "Découverte du langage Rust", sub: "Développement · 2025 · Ownership, sécurité mémoire, Cargo", tag: "Projet", path: "projets/cybersec-dev.html", keywords: "rust memoire securite performance cargo mozilla" },
    { group: "Projets", title: "Les VPN et la cybersécurité", sub: "Veille · 2026 · Chiffrement, tunnelisation, WireGuard, oral", tag: "Projet", path: "projets/cybersec.html", keywords: "vpn veille technologique reseau protection nordvpn protonvpn" },
    { group: "Projets", title: "PDF — Compte rendu VM Ubuntu (18 p.)", sub: "Installation VirtualBox, partitionnement manuel, ping, nmap", tag: "PDF", path: "docs/projets/cr-ubuntu.pdf", viewer: true, downloadName: "Compte-Rendu-Ubuntu-Timea-Dambra.pdf", keywords: "pdf ubuntu virtualbox compte rendu cr-ubuntu" },
    { group: "Projets", title: "PDF — TP Cybersécurité Ubuntu & virus.sh (11 p.)", sub: "Commandes Linux, répertoires, sudo, auth.log et script virus.sh", tag: "PDF", path: "docs/projets/tp-virus-ubuntu.pdf", viewer: true, downloadName: "TP-Virus-Ubuntu-Timea-Dambra.pdf", keywords: "pdf virus ubuntu tp cybersecurite bash shell" },
    { group: "Projets", title: "PDF — Présentation Langage Rust (7 p.)", sub: "Origines Mozilla, performances, sécurité mémoire, Cargo", tag: "PDF", path: "docs/projets/rust.pdf", viewer: true, downloadName: "Presentation-Rust-Timea-Dambra.pdf", keywords: "pdf rust presentation" },
    { group: "Projets", title: "PDF — Configurations PC GSB (14 p.)", sub: "Renouvellement 18 postes (1 000 €/poste) : Bureautique, Dev, Graphisme", tag: "PDF", path: "docs/projets/configurations-pc.pdf", viewer: true, downloadName: "Configurations-PC-GSB-Timea-Dambra.pdf", keywords: "pdf configurations pc materiel gsb ryzen rtx" },
    { group: "Projets", title: "PDF — Veille technologique VPN (9 p.)", sub: "Méthodologie de veille, chiffrement, limites VPN et oral", tag: "PDF", path: "docs/projets/veille-technologique.pdf", viewer: true, downloadName: "Veille-Technologique-VPN-Timea-Dambra.pdf", keywords: "pdf veille technologique vpn cybersecurite" },

    // Fiches de réalisation professionnelle (12 FRP)
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-01 — Script Split Excel (Node.js)", sub: "Découpage d’un classeur de 47 onglets avec SheetJS (SPIE ICS)", tag: "FRP 01", path: "competences.html#fiche-01", fiche: "01", keywords: "excel xlsx sheetjs nodejs split script spie frp 01 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-02 — Caméra Genetec", sub: "Récupération d’accès Windows 10 embarqué, SMART & sfc /scannow", tag: "FRP 02", path: "competences.html#fiche-02", fiche: "02", keywords: "camera genetec hiren bootcd smart sfc spie surete frp 02 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-03 — Windows Server 2022", sub: "Paramétrage iDRAC, installation, activation et plan IP client", tag: "FRP 03", path: "competences.html#fiche-03", fiche: "03", keywords: "windows server 2022 idrac datacenter ad frp 03 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-04 — Création d’un portfolio", sub: "Portfolio web E6 en HTML/CSS/JS et démarche hybride IA", tag: "FRP 04", path: "competences.html#fiche-04", fiche: "04", keywords: "portfolio web html css js e6 frp 04 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-05 — Récupération d’accès Windows", sub: "Rétablissement hors ligne de compte local via Hiren’s BootCD PE", tag: "FRP 05", path: "competences.html#fiche-05", fiche: "05", keywords: "mdp mot de passe recuperation hiren bootcd windows frp 05 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-06 — Sauvegarde Hasleo", sub: "Sauvegarde planifiée et test de restauration (Hasleo Backup Suite)", tag: "FRP 06", path: "competences.html#fiche-06", fiche: "06", keywords: "sauvegarde backup hasleo restauration windows frp 06 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-07 — Virtualisation (VirtualBox)", sub: "Création et paramétrage VM Windows 11 (4 Go RAM, 32 Go)", tag: "FRP 07", path: "competences.html#fiche-07", fiche: "07", keywords: "vm virtualbox vmware machine virtuelle windows 11 frp 07 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-08 — Supervision Zabbix", sub: "Installation et configuration d’un agent Zabbix sur Windows 11", tag: "FRP 08", path: "competences.html#fiche-08", fiche: "08", keywords: "zabbix supervision monitoring agent alertes frp 08 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-09 — Proxmox (Debian)", sub: "Déploiement d’une machine virtuelle de test Debian sous Proxmox", tag: "FRP 09", path: "competences.html#fiche-09", fiche: "09", keywords: "proxmox debian virtualisation hyperviseur vm frp 09 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-10 — Quotas FSRM", sub: "Gestionnaire de ressources du serveur de fichiers Windows Server", tag: "FRP 10", path: "competences.html#fiche-10", fiche: "10", keywords: "fsrm quotas disque stockage windows server frp 10 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-11 — Shadow Copies", sub: "Clichés instantanés Windows Server pour restauration rapide (GSB)", tag: "FRP 11", path: "competences.html#fiche-11", fiche: "11", keywords: "shadow copie copies cliches instantanes gsb restauration frp 11 pdf" },
    { group: "Fiches E6 (FRP)", title: "SIO-FRP-12 — WireGuard / OPNsense", sub: "Tunnel VPN WireGuard sur pare-feu OPNsense et règles WAN/LAN (GSB)", tag: "FRP 12", path: "competences.html#fiche-12", fiche: "12", keywords: "wireguard opnsense vpn pare-feu firewall gsb frp 12 pdf" },

    // Actions rapides
    { group: "Actions", title: "Changer de thème (Sombre / Clair)", sub: "Basculer entre Forêt Nocturne et Sous-Bois & Pierre", tag: "Action", action: "theme", keywords: "dark light mode theme clair sombre" },
    { group: "Actions", title: "Copier l’adresse e-mail", sub: "timeadambra@gmail.com dans le presse-papiers", tag: "Action", action: "copy-email", keywords: "copier mail contact email" },
  ];

  const cmdPalette = document.createElement("div");
  cmdPalette.id = "cmd-palette";
  cmdPalette.className = "cmd-palette";
  cmdPalette.hidden = true;
  cmdPalette.innerHTML = `
    <div class="cmd-backdrop" data-cmd-close></div>
    <section class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Recherche rapide dans le portfolio">
      <div class="cmd-search-row">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.8-3.8"></path></svg>
        <input class="cmd-input" type="search" placeholder="Rechercher une page, un projet, une fiche FRP, le CV..." autocomplete="off" spellcheck="false" aria-label="Rechercher dans le portfolio">
        <button class="cmd-esc" type="button" data-cmd-close>Échap</button>
      </div>
      <div class="cmd-results" role="listbox" aria-label="Résultats de recherche"></div>
      <div class="cmd-footer">
        <div class="cmd-footer-hints">
          <span><kbd>↑</kbd> <kbd>↓</kbd> Naviguer</span>
          <span><kbd>↵</kbd> Ouvrir</span>
          <span><kbd>Échap</kbd> Fermer</span>
        </div>
        <span class="cmd-count"></span>
      </div>
    </section>
  `;
  document.body.appendChild(cmdPalette);

  const cmdInput = cmdPalette.querySelector(".cmd-input");
  const cmdResults = cmdPalette.querySelector(".cmd-results");
  const cmdCount = cmdPalette.querySelector(".cmd-count");

  let cmdFiltered = [];
  let cmdActiveIndex = 0;
  let cmdLastFocus = null;

  const closeCmdPalette = () => {
    if (cmdPalette.hidden) return;
    cmdPalette.hidden = true;
    document.body.classList.remove("modal-open");
    cmdLastFocus?.focus();
    cmdLastFocus = null;
  };

  const executeCmdItem = async (item) => {
    if (!item) return;
    if (item.action === "theme") {
      toggleTheme();
      closeCmdPalette();
      return;
    }
    if (item.action === "copy-email") {
      closeCmdPalette();
      const ok = await copyTextToClipboard("timeadambra@gmail.com");
      if (ok) showToast("Copié");
      return;
    }
    if (item.download) {
      closeCmdPalette();
      const link = document.createElement("a");
      link.href = `${basePrefix}${item.path}`;
      link.download = item.download;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
    if (item.viewer) {
      closeCmdPalette();
      openPdfViewer(`${basePrefix}${item.path}`, item.title, item.downloadName);
      return;
    }
    if (item.newTab) {
      closeCmdPalette();
      window.open(`${basePrefix}${item.path}`, "_blank", "noopener");
      return;
    }
    if (item.fiche && !isProjectSubpage && currentFile === "competences.html") {
      closeCmdPalette();
      const card = document.querySelector(`.competence-card[data-fiche="${item.fiche}"]`);
      const trigger = card?.querySelector("[data-detail-trigger]") || card;
      if (card && trigger) {
        applyCompetenceFilter("all");
        card.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth", block: "center" });
        openCompetenceModal(trigger);
        return;
      }
    }
    window.location.href = `${basePrefix}${item.path}`;
  };

  const updateCmdSelection = () => {
    const buttons = Array.from(cmdResults.querySelectorAll(".cmd-item"));
    buttons.forEach((btn, i) => {
      const selected = i === cmdActiveIndex;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-selected", String(selected));
      if (selected) {
        btn.scrollIntoView({ block: "nearest" });
      }
    });
  };

  const renderCmdResults = (query) => {
    const q = normalizeText(query).trim();
    const tokens = q ? q.split(/\s+/) : [];

    cmdFiltered = CMD_ITEMS.filter((item) => {
      if (!tokens.length) return true;
      const haystack = normalizeText(`${item.title} ${item.sub} ${item.tag} ${item.group} ${item.keywords}`);
      return tokens.every((tok) => haystack.includes(tok));
    });

    cmdActiveIndex = 0;
    cmdResults.innerHTML = "";

    if (!cmdFiltered.length) {
      const empty = document.createElement("div");
      empty.className = "cmd-empty";
      empty.textContent = "Aucun résultat pour cette recherche.";
      cmdResults.appendChild(empty);
      cmdCount.textContent = "0 résultat";
      return;
    }

    let lastGroup = "";
    cmdFiltered.forEach((item, index) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const label = document.createElement("div");
        label.className = "cmd-group-label";
        label.textContent = item.group;
        cmdResults.appendChild(label);
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-item";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(index === 0));
      if (index === 0) btn.classList.add("is-selected");

      const main = document.createElement("span");
      main.className = "cmd-item-main";
      const title = document.createElement("span");
      title.className = "cmd-item-title";
      title.textContent = item.title;
      const sub = document.createElement("span");
      sub.className = "cmd-item-sub";
      sub.textContent = item.sub;
      main.append(title, sub);

      const tag = document.createElement("span");
      tag.className = "cmd-item-tag";
      tag.textContent = item.tag;

      btn.append(main, tag);
      btn.addEventListener("mouseenter", () => {
        cmdActiveIndex = index;
        updateCmdSelection();
      });
      btn.addEventListener("click", () => executeCmdItem(item));
      cmdResults.appendChild(btn);
    });

    cmdCount.textContent = `${cmdFiltered.length} résultat${cmdFiltered.length > 1 ? "s" : ""}`;
  };

  const openCmdPalette = () => {
    closeMenu();
    closePdfViewer();
    closeCompetenceModal();
    closeLightbox();
    cmdLastFocus = document.activeElement;
    cmdPalette.hidden = false;
    document.body.classList.add("modal-open");
    cmdInput.value = "";
    renderCmdResults("");
    window.requestAnimationFrame(() => cmdInput.focus());
  };

  document.querySelectorAll(".cmd-trigger, [data-cmd-open]").forEach((trigger) => {
    trigger.addEventListener("click", openCmdPalette);
  });

  cmdPalette.querySelectorAll("[data-cmd-close]").forEach((el) => {
    el.addEventListener("click", closeCmdPalette);
  });

  cmdInput.addEventListener("input", () => {
    renderCmdResults(cmdInput.value);
  });

  cmdInput.addEventListener("keydown", (event) => {
    if (!cmdFiltered.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      cmdActiveIndex = (cmdActiveIndex + 1) % cmdFiltered.length;
      updateCmdSelection();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      cmdActiveIndex = (cmdActiveIndex - 1 + cmdFiltered.length) % cmdFiltered.length;
      updateCmdSelection();
    } else if (event.key === "Enter") {
      event.preventDefault();
      executeCmdItem(cmdFiltered[cmdActiveIndex]);
    }
  });

  /* Global Keyboard Shortcuts (Ctrl/Cmd + K and prioritized Escape) */
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (cmdPalette.hidden) {
        openCmdPalette();
      } else {
        closeCmdPalette();
      }
      return;
    }

    if (event.key !== "Escape") return;
    if (!cmdPalette.hidden) {
      closeCmdPalette();
    } else if (!pdfViewerModal.hidden) {
      closePdfViewer();
    } else if (lightbox && lightbox.classList.contains("is-open")) {
      closeLightbox();
    } else if (competenceModal && !competenceModal.hidden) {
      closeCompetenceModal();
    } else {
      closeMenu();
    }
  });

  /* ------------------------------------------------------------------------
     11. Contact Form Mailto Handler (contact.html)
     ------------------------------------------------------------------------ */
  const contactForm = document.querySelector("#contact-form");

  contactForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const subject = encodeURIComponent(`Message depuis le portfolio de Timéa - ${name}`);
    const body = encodeURIComponent(`Nom : ${name}\nEmail : ${email}\n\n${message}`);

    window.location.href = `mailto:timeadambra@gmail.com?subject=${subject}&body=${body}`;
  });
})();
