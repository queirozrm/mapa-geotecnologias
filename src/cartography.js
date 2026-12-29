// Authored cartographic studies in a local illustration space, not geographic data.
const WIDTH = 900;
const HEIGHT = 520;
const palettes = {
  land: ["#477b66", "#8c9b70", "#c3bea0", "#7D2C46"],
  suitability: ["#477b66", "#a7ae82", "#c5c4a7", "#7D2C46"],
  risk: ["#a9b296", "#c3b48d", "#aa7e70", "#7D2C46"],
};
const random = (index) => {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const sites = Array.from({ length: 88 }, (_, i) => ({
  x: (((i % 11) + 0.18 + random(i + 1) * 0.68) * WIDTH) / 11,
  y: ((Math.floor(i / 11) + 0.18 + random(i + 143) * 0.68) * HEIGHT) / 8,
}));
function clip(polygon, a, b) {
  const nx = b.x - a.x,
    ny = b.y - a.y;
  const limit = (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2;
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i],
      q = polygon[(i + 1) % polygon.length];
    const dp = p[0] * nx + p[1] * ny - limit;
    const dq = q[0] * nx + q[1] * ny - limit;
    if (dp <= 0.00001) result.push(p);
    if (dp < 0 !== dq < 0) {
      const t = dp / (dp - dq);
      result.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return result;
}
const cells = sites.map((site, index) => {
  let polygon = [
    [0, 0],
    [WIDTH, 0],
    [WIDTH, HEIGHT],
    [0, HEIGHT],
  ];
  sites.forEach((other, j) => {
    if (index !== j && polygon.length) polygon = clip(polygon, site, other);
  });
  return { site, polygon, index };
});
function colorIndex(cell, type) {
  const { x, y } = cell.site;
  if (type === "risk") {
    const river = 130 + x * 0.28 + Math.sin(x * 0.009) * 65;
    const distance = Math.abs(y - river);
    return distance < 43 ? 3 : distance < 90 ? 2 : distance < 140 ? 1 : 0;
  }
  if (type === "suitability") {
    const signal =
      Math.sin(x / 130) + Math.cos(y / 95) + random(cell.index + 30) * 0.6;
    return signal > 1.1 ? 3 : signal > 0.4 ? 2 : signal > -0.6 ? 1 : 0;
  }
  const signal = random(cell.index + 5);
  return signal < 0.5 ? 0 : signal < 0.77 ? 1 : signal < 0.91 ? 2 : 3;
}
export function cartographicSVG(
  type = "land",
  { full = false, title = "", texture = false } = {},
) {
  const colors = palettes[type] || palettes.land;
  const polygons = cells
    .map(
      (cell) =>
        `<polygon points="${cell.polygon.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="${colors[colorIndex(cell, type)]}" stroke="#e6e6d3" stroke-width=".7"/>`,
    )
    .join("");
  const contours = Array.from(
    { length: 27 },
    (_, i) =>
      `<path d="M-80 ${i * 25 - 80} C110 ${i * 17 - 50} 75 ${i * 26 + 100} 310 ${i * 17 + 30} S620 ${i * 25 - 50} 980 ${i * 19 + 50}"/>`,
  ).join("");
  const river =
    "M-20 110 C65 70 25 195 150 175 S185 300 290 245 370 195 400 280 505 370 555 320 650 255 670 365 790 360 920 450";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${title || "Estudo cartográfico demonstrativo"}">
    <rect width="900" height="520" fill="#e3e7d9"/>${polygons}
    <g fill="none" stroke="#244e3b" stroke-opacity=".17" stroke-width="1">${contours}</g>
    <g fill="none" stroke-linecap="round"><path d="${river}" stroke="#d4d4a7" stroke-width="28"/><path d="${river}" stroke="#739ba0" stroke-width="17"/><path d="${river}" stroke="#b3c3b6" stroke-width="2" opacity=".8"/>
    <path d="M440-10q30 100-32 160t-8 130M150 175q-40 100-20 160t-45 200M668 365q60-120 232-180" stroke="#88a6a0" stroke-width="4"/>
    <path d="m-20 390 140-33 140 20 170-35 150 55 130-15 210-120" stroke="#f2ead3" stroke-width="2" stroke-dasharray="6 4" opacity=".8"/></g>
    ${texture ? "" : `<g fill="#0D3857" font-family="Arial,sans-serif"><text x="843" y="47" font-size="16">N</text><path d="m850 56-7 20h14Z"/><circle cx="259" cy="377" r="3"/><circle cx="578" cy="396" r="3"/><text x="270" y="368" font-size="10">Ponto de observação</text><text x="589" y="419" font-size="10">Área de estudo</text></g>`}
    ${full ? `<rect x="20" y="20" width="530" height="64" fill="#ffffff" fill-opacity=".94"/><text x="38" y="47" fill="#0D3857" font-family="Arial,sans-serif" font-size="21">${title}</text><text x="38" y="68" fill="#52656B" font-family="Arial,sans-serif" font-size="10">MAPA Geotecnologias · estudo demonstrativo · sem referência geográfica</text><rect x="450" y="480" width="430" height="24" fill="#ffffff" fill-opacity=".9"/><text x="464" y="497" fill="#52656B" font-family="Arial,sans-serif" font-size="10">Feições ilustrativas. SEM VALIDADE TÉCNICA.</text>` : ""}
  </svg>`;
}
