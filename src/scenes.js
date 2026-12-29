export function setupScenes() {
  const host = document.querySelector("#scene-host");
  const canvas = host.querySelector("#terrain-canvas");
  const hero = document.querySelector("#hero-stage");
  const explorer = document.querySelector(".explorer");
  const urban = explorer.querySelector(".city");
  const modeButtons = [...explorer.querySelectorAll("[data-map-mode]")];
  const views = [...host.querySelectorAll("[data-view]")];
  const navigation = document.querySelector(".service-nav");
  const links = [...navigation.querySelectorAll("[data-service-nav]")];
  const chapters = links.map((link) => document.querySelector(link.hash));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const poster = host.querySelector(".scene-fallback");
  poster.dataset.src = new URL(
    "../assets/terrain-poster.webp",
    import.meta.url,
  ).href;
  let terrain, city, loadingCity, pending, active, selected;
  function choose(view) {
    selected = view;
    host.dataset.view = view;
    views.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.view === view)),
    );
    terrain?.setView(view);
  }
  choose(views[Math.floor(Math.random() * views.length)].dataset.view);
  for (const button of views)
    button.addEventListener("click", () => choose(button.dataset.view));
  function reset() {
    terrain?.reset();
    choose("satellite");
  }
  canvas.addEventListener("keydown", (event) => {
    if (event.key === "Home") reset();
  });
  function update() {
    pending = 0;
    const edge = navigation.getBoundingClientRect();
    const focus = Math.min(
      innerHeight * 0.8,
      edge.height +
        document.querySelector(".site-header").offsetHeight +
        innerHeight * 0.28,
    );
    const rects = chapters.map((chapter) => chapter.getBoundingClientRect());
    const current = rects.findIndex((r) => r.top <= focus && r.bottom > focus);
    if (current !== active) {
      active = current;
      links.forEach((link, i) => {
        if (i === current) {
          link.setAttribute("aria-current", "true");
          const rail = link.parentElement;
          if (rail.scrollWidth > rail.clientWidth) {
            rail.scrollTo({
              left: link.offsetLeft + (link.offsetWidth - rail.clientWidth) / 2,
              behavior: reduced.matches ? "instant" : "smooth",
            });
          }
        } else link.removeAttribute("aria-current");
      });
    }
    const box = hero.getBoundingClientRect();
    terrain?.updateScroll({
      progress: scrollY / Math.max(1, box.height),
      active: box.bottom > 0 && box.top < innerHeight && box.height > 0,
    });
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(update);
  }
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  reduced.addEventListener("change", schedule);
  new ResizeObserver(schedule).observe(
    document.querySelector("#service-chapters"),
  );
  async function showCity(mode) {
    explorer.dataset.mode = mode;
    modeButtons.forEach((item) =>
      item.setAttribute("aria-pressed", String(item.dataset.mapMode === mode)),
    );
    const legend = urban.querySelector(".urban-legend");
    try {
      if (!city) {
        legend.textContent = "Carregando a Avenida Paulista…";
        loadingCity ??= import("./urban.js").then((module) =>
          module.createCity(urban),
        );
        city = await loadingCity;
      }
      if (explorer.dataset.mode === mode) city.show(mode);
    } catch {
      loadingCity = null;
      legend.textContent = "Não foi possível carregar o mapa. Tente novamente.";
    }
  }
  const loadCity = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      loadCity.disconnect();
      showCity(explorer.dataset.mode);
    },
    { rootMargin: "180px 0px" },
  );
  loadCity.observe(urban);
  modeButtons.forEach((button) =>
    button.addEventListener("click", () => {
      loadCity.disconnect();
      showCity(button.dataset.mapMode);
    }),
  );
  update();
  import("./terrain-scene.js")
    .then((module) => module.createTerrainScene(canvas, host))
    .then((scene) => {
      terrain = scene;
      if (terrain) {
        choose(selected);
        update();
      }
    })
    .catch(() => {
      host.dataset.status = "fallback";
      poster.src = poster.dataset.src;
      host
        .querySelectorAll("button,input")
        .forEach((el) => (el.disabled = true));
      host.querySelector("#scene-error").hidden = false;
    });
}
