const motion = matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, motion.matches ? 0 : ms));

export function startAnalysis(demo) {
  const button = demo.querySelector(".run"),
    select = demo.querySelector("select");
  const output = demo.querySelector("output"),
    canvas = demo.querySelector("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const dem = new Image();
  select.addEventListener("change", () => {
    demo.dataset.phase = "idle";
    output.textContent = "Execute a análise para ver o novo recorte.";
  });
  button.addEventListener("click", async () => {
    select.disabled = button.disabled = true;
    demo.dataset.phase = "zip";
    output.textContent = "Carregando a extensão…";
    try {
      if (!dem.complete || !dem.naturalWidth)
        dem.src = "./public/mapas/dem-f3.png";
      await Promise.all([dem.decode(), wait(450)]);
      demo.dataset.phase = "connect";
      output.textContent = "Conectando ao QGIS…";
      await wait(520);
      demo.dataset.phase = "run";
      output.textContent = "Classificando as altitudes…";
      ctx.drawImage(dem, 0, 0);
      const raster = ctx.getImageData(0, 0, 256, 256);
      let selected = 0;
      const threshold = Number(select.value);
      for (let p = 0; p < raster.data.length; p += 4) {
        const pixels = raster.data;
        const h = pixels[p] * 256 + pixels[p + 1] + pixels[p + 2] / 256 - 32768;
        if (h > threshold) {
          selected++;
          pixels.set([251, 202, 87, 156], p);
        } else pixels.set([9, 49, 67, 185], p);
      }
      ctx.putImageData(raster, 0, 0);
      await wait(880);
      const percent = ((100 * selected) / 65536).toLocaleString("pt-BR", {
        maximumFractionDigits: 1,
      });
      demo.dataset.phase = "done";
      output.textContent = `${percent}% do recorte acima de ${select.selectedOptions[0].textContent}, em amarelo.`;
    } catch {
      output.textContent = "Não foi possível ler a base. Tente novamente.";
      demo.dataset.phase = "idle";
    } finally {
      button.disabled = select.disabled = false;
    }
  });
}
