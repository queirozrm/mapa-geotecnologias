function setupTheme(menuButton, navigation) {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const mobile = matchMedia("(max-width: 800px)");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const button = document.createElement("button");
  button.className = "theme-toggle";
  button.type = "button";
  button.setAttribute("aria-label", "Modo escuro");
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
    <path class="moon" d="M20.9 13.2A9 9 0 0 1 10.8 3.1a9 9 0 1 0 10.1 10.1Z"/>
    <g class="sun"><circle cx="12" cy="12" r="4.3"/><path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.57 4.57l1.77 1.77m11.32 11.32 1.77 1.77m0-14.86-1.77 1.77M6.34 17.66l-1.77 1.77"/></g>
  </svg>`;
  function position() {
    if (mobile.matches) menuButton.before(button);
    else navigation.querySelector(".header-contact").before(button);
  }
  let preference;
  try {
    preference = localStorage.getItem("mapa-theme");
  } catch {}
  function apply() {
    const dark = preference ? preference === "dark" : system.matches;
    root.dataset.theme = dark ? "dark" : "light";
    themeColor.content = dark ? "#101c21" : "#f5f7f6";
    button.setAttribute("aria-pressed", String(dark));
    button.title = dark ? "Ativar modo claro" : "Ativar modo escuro";
  }
  button.addEventListener("click", () => {
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    apply();
    try {
      localStorage.setItem("mapa-theme", preference);
    } catch {
      /* Navegação sem armazenamento. */
    }
  });
  window.addEventListener("storage", (event) => {
    if (event.key === "mapa-theme" || event.key === null) {
      preference = event.newValue;
      apply();
    }
  });
  mobile.addEventListener("change", position);
  system.addEventListener("change", apply);
  position();
  apply();
}

export function setupMenu() {
  const menuButton = document.querySelector(".menu-toggle"),
    navigation = document.querySelector("#navigation");
  setupTheme(menuButton, navigation);
  function setMenu(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    navigation.classList.toggle("menu-open", open);
  }
  menuButton.addEventListener("click", () =>
    setMenu(menuButton.getAttribute("aria-expanded") !== "true"),
  );
  navigation
    .querySelectorAll("a")
    .forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menuButton.getAttribute("aria-expanded") === "true"
    ) {
      setMenu(false);
      menuButton.focus();
    }
  });
  matchMedia("(max-width: 800px)").addEventListener("change", () =>
    setMenu(false),
  );
}
