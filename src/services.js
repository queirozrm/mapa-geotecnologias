import { startAnalysis } from "./workshops.js";

const icon = (paths, viewBox = "0 0 48 48") =>
  `<svg viewBox="${viewBox}" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${paths}</svg>`;
const arrow = icon('<path d="M3 12h17m-6-6 6 6-6 6"/>', "0 0 24 24");
const play = icon(
  '<path fill="currentColor" d="M7 4l13 8-13 8z"/>',
  "0 0 24 24",
);
const drawings = {
  box: '<path d="M9 4h20l10 10v30H9zM29 4v10h10M20 4v23m-5-17h10m-10 5h10m-10 5h10M17 27h6v7h-6z"/>',
  plug: '<path d="M15 15h18v8a9 9 0 0 1-18 0zM19 5v10M29 5v10M24 32v4c0 8-13 8-13 0"/>',
  chart: '<path d="M5 5v37h39M13 33V22h5v11zm10 0V14h5v19zm10 0V6h5v27z"/>',
};
function staircase(label, tile, steps) {
  return `<ol class="staircase" data-tile="${tile}" aria-label="${label}" style="--total: ${steps.length}">
    ${steps.map((name, i) => `<li style="--step: ${i}"><span aria-hidden="true">0${i + 1}</span><strong>${name}</strong></li>`).join("")}
  </ol>`;
}
const automation = [
  [
    "Visita e acompanhamento",
    "Acompanhamos a rotina de trabalho da sua equipe.",
    "people",
  ],
  [
    "Diagnóstico das atividades e oportunidades",
    "Identificamos tarefas repetidas e pontos de retrabalho.",
    "process",
  ],
  [
    "Geração de scripts e rotinas para a sua demanda",
    "Criamos e testamos a rotina com seus próprios dados.",
    "code",
  ],
];
const illustrations = {
  people:
    '<path d="M50 35V13l28-8 28 10 26-8v61l-26 8-28-9-28 8V57M78 5v62m28-52v61"/><path class="trace" d="M60 45q11-19 27-9t32-13"/><circle cx="119" cy="23" r="4"/><circle cx="28" cy="48" r="12"/><path d="M9 95V81q0-18 19-18h16l19-15q9-5 9 4L49 77H37v18M20 80v15M2 95h65"/>',
  process:
    '<rect x="8" y="10" width="43" height="25" rx="4"/><rect x="90" y="10" width="43" height="25" rx="4"/><path d="M51 23h39M29 35v19h38m44-19v11m-85 8v17M9 72h38v20H9zM20 21h19m62 0h19"/><circle cx="90" cy="65" r="26"/><path d="m109 83 18 15"/><path class="trace" d="m73 72 13-14 8 10 10-13"/>',
  code: '<rect x="11" y="8" width="118" height="75" rx="5"/><path d="M11 26h118M28 17h1m8 0h1m8 0h1M52 84v10m35-10v10M38 95h64"/><path class="trace" d="m50 42-15 12 15 12m18 5 8-34m15 5 15 12-15 12"/>',
};
function production() {
  return `<ol class="workflow production">${automation
    .map(
      ([name, hint, drawing], i) =>
        `<li class="step">
      <div class="step-icon">${icon(illustrations[drawing], "0 0 144 104")}</div>
      <div class="step-text"><strong>${name}</strong><p>${hint}</p></div>
      <span class="step-number" aria-hidden="true">0${i + 1}</span>
    </li>`,
    )
    .join("")}</ol>`;
}
function plugin() {
  return `<div class="plugin-demo" data-phase="idle">
    <ol class="pipeline">
    ${["Extensão .zip", "Conexão ao QGIS", "Run", "Análise pronta"]
      .map(
        (name, i) =>
          `<li>${i === 2 ? play : icon(drawings[["box", "plug", "", "chart"][i]])}<span>${name}</span></li>`,
      )
      .join("")}
    </ol>
    <div class="analysis-window">
      <div class="analysis-map">
        <img loading="lazy" src="./public/mapas/F3.png" alt="Recorte do relevo da Mantiqueira" width="640" height="640">
        <canvas width="256" height="256" aria-hidden="true"></canvas>
      </div>
      <div class="analysis-panel">
        <h3>Filtro de altitude</h3>
        <label>Selecionar áreas acima de
          <select aria-label="Altitude mínima"><option value="900">900 m</option><option value="1200" selected>1.200 m</option><option value="1800">1.800 m</option></select>
        </label>
        <button class="button run">${play}<span>Run</span></button>
        <output aria-live="polite">Escolha uma altitude e execute a análise.</output>
      </div>
    </div>
    <p class="figure-note">Simulação de um plugin sobre o relevo da Mantiqueira.</p>
  </div>`;
}
function webgis() {
  const modes = [
    ["buildings", "3D"],
    ["urban", "Urbano"],
    ["heat", "Mapa de calor"],
    ["routes", "Rotas"],
  ];
  return `<div class="explorer" data-mode="buildings">
    <div class="web-modes" role="group" aria-label="Camadas WebGIS">
      ${modes.map(([key, label], i) => `<button type="button" data-map-mode="${key}" aria-pressed="${i === 0}">${label}</button>`).join("")}
    </div>
    <div class="city">
      <div class="urban-frame">
        <canvas id="urban-canvas" role="img" aria-label="Mapa urbano da Avenida Paulista, São Paulo"></canvas>
      </div>
      <div class="urban-legend" aria-live="polite"></div>
      <p class="figure-note">Av. Paulista, São Paulo · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></p>
    </div>
  </div>`;
}
export function renderServices(services) {
  const visuals = {
    mapas: staircase("Etapas do mapeamento", "F3", [
      "Entendemos a demanda",
      "Definimos as bases de dados",
      "Geramos os mapas",
      "Validamos os mapas com você",
      "Entregamos o banco de dados",
    ]),
    plugins: plugin(),
    webgis: webgis(),
    automacoes: production(),
    treinamentos: staircase("Etapas da capacitação", "C4", [
      "Entendemos a rotina da equipe",
      "Criamos um plano de ensino",
      "Preparamos videoaulas ou treinamento presencial",
      "Oferecemos mentoria ao longo dos meses",
    ]),
  };
  document.querySelector("#service-chapters").innerHTML = services
    .map(
      ({ id, title, intro, body, links = [], detailTitle, detail, cta }) =>
        `<article class="service-chapter" id="${id}" aria-labelledby="title-${id}">
      <div class="container service-layout">
        <div class="service-copy">
          <h2 id="title-${id}">${title}</h2><p class="chapter-intro">${intro}</p><p class="chapter-body">${body}</p>
          ${
            links.length
              ? `<ul class="chapter-items">
            ${links.map(([name, url]) => `<li><a href="./${url}">${name}${arrow}</a></li>`).join("")}
          </ul>`
              : ""
          }
          <details class="chapter-detail"><summary>${detailTitle}</summary><p>${detail}</p></details>
          <button type="button" class="chapter-contact" data-contact-service="${id}">${cta}</button>
        </div>
        <div class="demonstration">${visuals[id]}</div>
      </div>
    </article>`,
    )
    .join("");
  const relief = new IntersectionObserver(
    (entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const url = new URL(
          `./public/mapas/${target.dataset.tile}.png`,
          document.baseURI,
        );
        target.style.setProperty("--relief", `url("${url.href}")`);
        observer.unobserve(target);
      }
    },
    { rootMargin: "450px 0px" },
  );
  document
    .querySelectorAll(".staircase")
    .forEach((list) => relief.observe(list));
  const enter = new IntersectionObserver(
    (entries) => {
      let delay = 0;
      for (const entry of entries) {
        const step = entry.target;
        if (
          entry.intersectionRatio >= 0.52 &&
          !step.classList.contains("reached")
        ) {
          step.style.setProperty("--delay", delay + "ms");
          step.classList.add("reached");
          delay += 620;
        } else if (!entry.isIntersecting) {
          step.classList.remove("reached");
        }
      }
    },
    { threshold: [0, 0.52], rootMargin: "-120px 0px -5%" },
  );
  document
    .querySelectorAll(".workflow .step")
    .forEach((step) => enter.observe(step));
  startAnalysis(document.querySelector(".plugin-demo"));
}
