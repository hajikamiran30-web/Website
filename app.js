const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#main-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Menü schließen" : "Menü öffnen");
  });
  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Menü öffnen");
    });
  });
}

document.querySelector("#year").textContent = new Date().getFullYear();

document.querySelectorAll("[data-plan]").forEach((link) => {
  link.addEventListener("click", () => {
    const select = document.querySelector("#plan");
    if (select) select.value = link.dataset.plan === "Starter" ? "Neue Website" : link.dataset.plan === "Business" ? "Neue Website" : "Sonstiges";
  });
});

const form = document.querySelector("#lead-form");
const status = document.querySelector("#form-status");
if (form && status) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = "Danke! Dies ist aktuell eine lokale Demo. Es wurden keine Daten übertragen oder gespeichert. Vor Livebetrieb muss ein sicherer, datenschutzkonformer Anfrage-Endpunkt eingerichtet und die Datenschutzerklärung ergänzt werden.";
    status.classList.add("status-notice");
  });
}