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
    competenceModal.querySelector("[data-modal-category]").textContent =
      trigger.dataset.detailCategory || "";
    competenceModal.querySelector("[data-modal-title]").textContent =
      trigger.dataset.detailTitle || "";
    competenceModal.querySelector("[data-modal-document-title]").textContent =
      trigger.dataset.detailTitle || "";
    competenceModal.querySelector("[data-modal-content]").textContent =
      trigger.dataset.detail || "";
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
    if (!card) return;
    applyCompetenceFilter("all");
    card.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth", block: "center" });
    openCompetenceModal(card);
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
      img.addEventListener("click", () => openLightbox(index));
      img.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openLightbox(index);
        }
      });
    });

    if (ribbonClone) {
      ribbonClone.querySelectorAll("img").forEach((img, index) => {
        img.addEventListener("click", () => openLightbox(index));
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
     9. Copy Email Button (contact.html)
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
    { group: "Pages", title: "À propos", sub: "Profil, méthode de travail, valeurs et parcours", tag: "Page", path: "a-propos.html", keywords: "profil bio nature grenoble" },
    { group: "Pages", title: "Compétences & Projets", sub: "12 fiches techniques BTS SIO et 4 projets documentés", tag: "Page", path: "competences.html", keywords: "fiches skills projets realisation" },
    { group: "Pages", title: "Personnel", sub: "Projet après le BTS, photographie et dessin graphique", tag: "Page", path: "personnel.html", keywords: "passion loisirs supdecom" },
    { group: "Pages", title: "Mon futur", sub: "Projet professionnel : Sup de Com, marketing digital et événementiel", tag: "Page", path: "futur.html", keywords: "supdecom marketing communication evenementiel bachelor" },
    { group: "Pages", title: "Photographie & dessin", sub: "Approche visuelle, galerie ruban et matériel Nikon / iPad Pro", tag: "Page", path: "photos.html", keywords: "galerie nikon d5100 tamron kodak ipad pro instagram" },
    { group: "Pages", title: "Contact", sub: "Formulaire rapide, copie e-mail, téléphone et réseaux", tag: "Page", path: "contact.html", keywords: "email mail telephone linkedin instagram stage alternance" },

    // Projets
    { group: "Projets", title: "Création d’une machine Ubuntu", sub: "Cybersécurité · 2025 · VirtualBox, Ubuntu", tag: "Projet", path: "projets/cybersec-vm.html", keywords: "vm machine virtuelle linux virtualisation" },
    { group: "Projets", title: "Présentation d’une entreprise (Apple)", sub: "CEJM · 2025 · Dossier de présentation", tag: "Projet", path: "projets/cejm.html", keywords: "apple economie juridique management" },
    { group: "Projets", title: "Découverte du langage Rust", sub: "Développement · 2025 · Canva, recherche", tag: "Projet", path: "projets/cybersec-dev.html", keywords: "rust memoire securite performance" },
    { group: "Projets", title: "Les VPN et la cybersécurité", sub: "Veille · 2026 · Synthèse écrite et oral", tag: "Projet", path: "projets/cybersec.html", keywords: "vpn veille technologique reseau protection" },

    // Compétences (12 fiches)
    { group: "Compétences", title: "Réseaux", sub: "Adressage IP, topologies, routage et protocoles", tag: "Fiche 01", path: "competences.html#fiche-01", fiche: "01", keywords: "ip tcp routage reseaux" },
    { group: "Compétences", title: "Configuration Cisco", sub: "Routeurs, switches et VLAN dans Packet Tracer", tag: "Fiche 02", path: "competences.html#fiche-02", fiche: "02", keywords: "cisco vlan switch routeur packet tracer" },
    { group: "Compétences", title: "Linux / Shell", sub: "Administration Linux et automatisation de tâches", tag: "Fiche 03", path: "competences.html#fiche-03", fiche: "03", keywords: "linux ubuntu bash shell terminal" },
    { group: "Compétences", title: "Windows Server", sub: "Services et gestion d’un environnement serveur Windows", tag: "Fiche 04", path: "competences.html#fiche-04", fiche: "04", keywords: "windows server active directory administration" },
    { group: "Compétences", title: "Cybersécurité", sub: "Sécurisation des accès et des infrastructures", tag: "Fiche 05", path: "competences.html#fiche-05", fiche: "05", keywords: "securite pare-feu firewall protection" },
    { group: "Compétences", title: "Virtualisation", sub: "Machines virtuelles VirtualBox, VMware et Proxmox", tag: "Fiche 06", path: "competences.html#fiche-06", fiche: "06", keywords: "virtualbox vmware proxmox vm" },
    { group: "Compétences", title: "Services réseau", sub: "DNS, DHCP, FTP, serveurs web et bases de données", tag: "Fiche 07", path: "competences.html#fiche-07", fiche: "07", keywords: "dns dhcp ftp web serveur" },
    { group: "Compétences", title: "Support utilisateur", sub: "Diagnostic d’incident, explication et documentation", tag: "Fiche 08", path: "competences.html#fiche-08", fiche: "08", keywords: "support ticketing assistance incident" },
    { group: "Compétences", title: "Bases de données", sub: "Conception relationnelle et requêtes SQL", tag: "Fiche 09", path: "competences.html#fiche-09", fiche: "09", keywords: "sql bdd relationnel base" },
    { group: "Compétences", title: "Développement", sub: "HTML, CSS, scripts Bash ou Python", tag: "Fiche 10", path: "competences.html#fiche-10", fiche: "10", keywords: "html css bash python code" },
    { group: "Compétences", title: "Veille technologique", sub: "Rechercher, vérifier et synthétiser sur un sujet technique", tag: "Fiche 11", path: "competences.html#fiche-11", fiche: "11", keywords: "veille recherche synthese" },
    { group: "Compétences", title: "Documentation", sub: "Présenter clairement une démarche et un résultat", tag: "Fiche 12", path: "competences.html#fiche-12", fiche: "12", keywords: "doc redaction procedure" },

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
        <input class="cmd-input" type="search" placeholder="Rechercher une page, un projet, une compétence..." autocomplete="off" spellcheck="false" aria-label="Rechercher dans le portfolio">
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
    if (item.fiche && !isProjectSubpage && currentFile === "competences.html") {
      closeCmdPalette();
      const card = document.querySelector(`.competence-card[data-fiche="${item.fiche}"]`);
      if (card) {
        applyCompetenceFilter("all");
        card.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth", block: "center" });
        openCompetenceModal(card);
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

  /* Global Keyboard Shortcuts (Ctrl/Cmd + K and Escape) */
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
    closeCmdPalette();
    closeMenu();
    closeCompetenceModal();
    closeLightbox();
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
