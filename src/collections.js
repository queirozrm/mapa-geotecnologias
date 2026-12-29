import { setupMenu } from "./navigation.js";
setupMenu();
const arrow =
  '<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><path d="M4 20 20 4M6 4h14v14"/></svg>';

function atlas() {
  const grid = document.querySelector("#atlas-grid");
  const placeholder = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="4" y="5" width="24" height="22" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="m5 24 7-7 5 5 4-4 6 6"/></svg>`;
  grid.innerHTML = Array.from(
    { length: 81 },
    (_, index) =>
      `<div class="atlas-placeholder" role="img" aria-label="Mapa ${index + 1}: imagem em breve">${placeholder}</div>`,
  ).join("");
}

const plugins = [
  ["Geração de mapas temáticos em série", "series"],
  ["Geração do diagrama unifilar", "diagram"],
];
// Preencha os dois caminhos quando os demais plugins estiverem disponíveis.
const pluginFiles = {
  land: { manual: null, download: null },
  series: {
    manual: "./public/plugins/mapas-em-serie/manual.html",
    download: "./public/plugins/mapas-em-serie/mapas_em_serie_v4.zip",
  },
  diagram: {
    manual: "./public/plugins/diagrama-unifilar/manual.html",
    download: "./public/plugins/diagrama-unifilar/unifilar_hidrografico_v6.zip",
  },
  pins: { manual: null, download: null },
  slides: { manual: null, download: null },
};

function setupPluginDialog() {
  const dialog = document.querySelector("#plugin-dialog");
  let opener;
  document.querySelector("#plugin-grid").addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-plugin]");
    if (!trigger) return;
    event.preventDefault();
    opener = trigger;
    const id = trigger.dataset.plugin;
    const [title] = plugins.find((plugin) => plugin[1] === id);
    const files = pluginFiles[id];
    dialog.querySelector("h2").textContent = title;
    dialog.querySelector(".plugin-dialog-actions").innerHTML = [
      ["manual", "Manual do plugin"],
      ["download", "Download"],
    ]
      .map(([type, label]) =>
        files[type]
          ? `<a class="button" href="${files[type]}" ${type === "download" ? "download" : 'target="_blank" rel="noopener"'}>${label}</a>`
          : `<button class="button plugin-unavailable" type="button" disabled>${label}<small>Em breve</small></button>`,
      )
      .join("");
    dialog.showModal();
    document.body.classList.add("dialog-open");
  });
  document.querySelector("#plugin-grid").addEventListener("keydown", (event) => {
    if (event.key === " " && event.target.matches("[data-plugin]")) {
      event.preventDefault();
      event.target.click();
    }
  });
  dialog
    .querySelector(".dialog-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("dialog-open");
    opener?.focus({ preventScroll: true });
  });
}
function pluginGallery() {
  const preview = {
    land: `<div class="land-compare"></div>`,
    series: ["E5", "C5", "F3"]
      .map(
        (id) =>
          `<div class="print"><img src="./public/mapas/${id}.png" alt=""></div>`,
      )
      .join(""),
    diagram: `<svg viewBox="0 0 400 205" fill="none" stroke-linejoin="round" stroke="currentColor" stroke-width="2.5">
      <path class="wire" d="M24 57h55l58 57h75l40 40h121M137 114V31M212 114l60-60h95M78 57v94h58M318 54v54h44M285 154v30"/>
      <g fill="#fff">${[
        [24, 57],
        [79, 57],
        [137, 114],
        [137, 31],
        [212, 114],
        [252, 154],
        [373, 154],
        [272, 54],
        [367, 54],
        [136, 151],
        [318, 54],
        [362, 108],
        [285, 154],
        [285, 184],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`)
        .join("")}</g>
      <g fill="#ca955b" stroke="none"><rect x="129" y="106" width="16" height="16"/><rect x="203" y="106" width="16" height="16"/><rect x="310" y="46" width="16" height="16"/></g>
    </svg>`,
    pins: `<svg viewBox="0 0 400 205" fill="none"><g class="street-plan" transform="translate(-8 -70) scale(.41)"></g>
      ${[
        [110, 130],
        [210, 95],
        [286, 145],
      ]
        .map(
          ([x, y], i) =>
            `<g transform="translate(${x},${y})"><g class="pin" style="--delay:${i * 0.18}s"><path d="M0 0Q-17-20-17-30a17 17 0 0 1 34 0Q17-20 0 0" stroke="white" stroke-width="2" fill="#7d2c46"/><circle cy="-30" r="6" fill="white"/></g></g>`,
        )
        .join("")}</svg>`,
    slides: `<div class="projector"><div></div><img src="./public/mapas/C4.png" alt=""></div>`,
  };
  gallery(plugins, preview, "Não encontrou o plugin que precisa?");
  setupPluginDialog();
}

const webgis = [
  ["Análise de Outorgas", "water"],
  ["Mapoteca Municipal", "mosaic"],
  ["Fiscalizações no município", "inspection"],
  ["Controle de ocorrências criminais", "incidents"],
  ["Localização de barbearias", "barbers"],
];
const webgisLinks = {
  water: "https://queirozrm.github.io/01---aguas-de-campo-grande---outorgas/",
  mosaic: "https://queirozrm.github.io/02---atlas-verde---mapoteca-de-campo-grande/",
  inspection: "https://queirozrm.github.io/03---campo-em-a--o---fiscaliza--es/",
  incidents: "https://queirozrm.github.io/04---observat-rio-urbano---ocorr-ncias/",
  barbers: "https://queirozrm.github.io/05---rota-do-estilo---barbearias/",
};
function webgisGallery() {
  gallery(webgis, {}, "Não encontrou o WebGIS que precisava?");
}

function gallery(items, preview, question) {
  const service = document.body.dataset.page;
  document.querySelector(".catalog-grid").innerHTML =
    items
      .map(
        ([title, id, gif]) => {
          const isWebgis = service === "webgis";
          const link = isWebgis
            ? `href="${webgisLinks[id]}" target="_blank" rel="noopener" aria-label="Abrir WebGIS: ${title} (nova aba)"`
            : `href="#plugin-dialog" role="button" data-plugin="${id}" aria-haspopup="dialog" aria-controls="plugin-dialog"`;
          const screenshot = isWebgis
            ? `<img class="webgis-screenshot" src="./public/webgis/${id}.jpg" width="1440" height="800" loading="lazy" alt="">`
            : "";
          const artwork = isWebgis
            ? screenshot
            : gif ? `<img class="recording" src="${gif}" alt="">` : preview[id];
          return `<article><a class="catalog-trigger${isWebgis ? " webgis-link" : ""}" ${link}><div class="plugin-art ${id}" aria-hidden="true">${artwork}</div><h2>${title}</h2></a></article>`;
        },
      )
      .join("") +
    `<a class="catalog-contact" href="./index.html?servico=${service}#contato">
      <strong>${question}</strong><span>Converse com a gente ${arrow}</span></a>`;
  const plans = document.querySelectorAll(".street-plan");
  if (!plans.length) return;
  fetch("./public/paulista.json")
    .then((res) => res.json())
    .then(({ roads, parks }) => {
      const lines = roads
        .map(
          ([size, points]) =>
            `<polyline points="${points.join(" ")}" stroke="currentColor" stroke-width="${size * 1.6}"/>`,
        )
        .join("");
      const green = parks
        .map(
          (points) =>
            `<polygon points="${points.join(" ")}" fill="#97b597" opacity=".65"/>`,
        )
        .join("");
      for (const plan of plans) {
        plan.innerHTML = (service === "webgis" ? green : "") + lines;
      }
    })
    .catch(() => plans.forEach((plan) => plan.remove()));
}
({ mapoteca: atlas, webgis: webgisGallery, plugins: pluginGallery })[
  document.body.dataset.page
]();
