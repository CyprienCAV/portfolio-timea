const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");

menuButton?.addEventListener("click", () => {
  const isOpen = navigation.classList.toggle("is-open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navigation.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

const contactForm = document.querySelector("#contact-form");

const competenceModal = document.querySelector("#competence-modal");

document.querySelectorAll("[data-detail-trigger]").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    if (!competenceModal) return;
    competenceModal.querySelector("[data-modal-category]").textContent = trigger.dataset.detailCategory || "";
    competenceModal.querySelector("[data-modal-title]").textContent = trigger.dataset.detailTitle || "";
    competenceModal.querySelector("[data-modal-document-title]").textContent = trigger.dataset.detailTitle || "";
    competenceModal.querySelector("[data-modal-content]").textContent = trigger.dataset.detail || "";
    competenceModal.hidden = false;
    document.body.classList.add("modal-open");
  });
});

competenceModal?.querySelectorAll("[data-modal-close]").forEach((control) => {
  control.addEventListener("click", () => {
    competenceModal.hidden = true;
    document.body.classList.remove("modal-open");
  });
});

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
