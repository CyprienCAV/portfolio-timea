(() => {
  "use strict";

  const THEME_KEY = "portfolio-theme";
  const THEME_COLORS = {
    dark: "#0c1411",
    light: "#f6f2ea",
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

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

  syncThemeUI(getCurrentTheme());

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTheme = getCurrentTheme() === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch {
        // Ignore storage restrictions (e.g. private browsing / file://)
      }
      syncThemeUI(nextTheme);
    });
  });

  /* ------------------------------------------------------------------------
     2. Adaptive Floating Navbar & Reading Progress Bar (60fps rAF)
     ------------------------------------------------------------------------ */
  const header = document.querySelector(".site-header");
  let progressBar = document.querySelector(".scroll-progress");
  if (!progressBar) {
    progressBar = document.createElement("div");
    progressBar.className = "scroll-progress";
    progressBar.setAttribute("aria-hidden", "true");
    document.body.prepend(progressBar);
  }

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
    const path = window.location.pathname;
    const isProjectSubpage = /\/projets\/[^/]+$/i.test(path);
    const currentFile = path.split("/").pop() || "index.html";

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
     4. Cascading Scroll Reveals (IntersectionObserver)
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
      ".photo-grid > *",
    ].join(",");

    const targets = Array.from(document.querySelectorAll(revealSelector)).filter(
      (el) => !el.closest(".competence-modal")
    );

    if (!targets.length) return;

    // Assign cascading stagger per parent group
    const groupCounters = new WeakMap();
    targets.forEach((el) => {
      el.setAttribute("data-reveal", "");
      const parent = el.parentElement || document.body;
      const idx = groupCounters.get(parent) || 0;
      groupCounters.set(parent, idx + 1);
      el.style.setProperty("--reveal-delay", `${Math.min(idx * 60, 360)}ms`);
    });

    root.classList.add("js-reveal-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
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
  };

  initScrollReveals();

  /* ------------------------------------------------------------------------
     5. Mouse-Following Spotlight Halo on Bento Cards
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
     6. Competence Modal Viewer (competences.html)
     ------------------------------------------------------------------------ */
  const competenceModal = document.querySelector("#competence-modal");
  let lastFocusedTrigger = null;

  const closeCompetenceModal = () => {
    if (!competenceModal || competenceModal.hidden) return;
    competenceModal.hidden = true;
    document.body.classList.remove("modal-open");
    lastFocusedTrigger?.focus();
    lastFocusedTrigger = null;
  };

  document.querySelectorAll("[data-detail-trigger]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (!competenceModal) return;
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
    });
  });

  competenceModal?.querySelectorAll("[data-modal-close]").forEach((control) => {
    control.addEventListener("click", closeCompetenceModal);
  });

  /* ------------------------------------------------------------------------
     7. Infinite Photo Ribbon & Smooth Lightbox (photos.html / .photo-grid)
     ------------------------------------------------------------------------ */
  const ribbonTrack = document.querySelector(".photo-ribbon-track");
  let ribbonClone = null;

  if (ribbonTrack) {
    const primaryGroup = ribbonTrack.querySelector(".photo-ribbon-group");
    if (primaryGroup && ribbonTrack.querySelectorAll(".photo-ribbon-group").length === 1) {
      ribbonClone = primaryGroup.cloneNode(true);
      ribbonClone.setAttribute("aria-hidden", "true");
      ribbonClone.querySelectorAll("img").forEach((img) => {
        img.setAttribute("tabindex", "-1");
      });
      ribbonTrack.appendChild(ribbonClone);
    }
  }

  const galleryImages = Array.from(
    document.querySelectorAll(
      ".photo-grid img, .photo-ribbon-group:not([aria-hidden='true']) img, [data-lightbox]"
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
        <img class="lightbox-img" src="" alt="">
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
    const btnPrev = lightbox.querySelector(".lightbox-prev");
    const btnNext = lightbox.querySelector(".lightbox-next");
    const btnClose = lightbox.querySelector(".lightbox-close");

    const showLightboxImage = (index) => {
      lightboxIndex = (index + galleryImages.length) % galleryImages.length;
      const img = galleryImages[lightboxIndex];
      lbImg.src = img.dataset.full || img.currentSrc || img.src;
      lbImg.alt = img.alt || "";
      lbCaption.textContent = img.dataset.caption || img.alt || "";
      lbCounter.textContent = `${String(lightboxIndex + 1).padStart(2, "0")} / ${String(
        galleryImages.length
      ).padStart(2, "0")}`;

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

    // Make cloned marquee photos open the matching original slide in the lightbox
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

  /* Global Escape handler for drawer, modal, and lightbox */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeMenu();
    closeCompetenceModal();
    closeLightbox();
  });

  /* ------------------------------------------------------------------------
     8. Contact Form Mailto Handler (contact.html)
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
