import { test, expect } from "@playwright/test";

async function ready(page) {
  await page.goto("/");
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-status",
    "ready",
    { timeout: 20000 },
  );
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-settled",
    "true",
    { timeout: 15000 },
  );
  await page.evaluate(() => document.fonts.ready);
}
async function instantScroll(page) {
  await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
}

test("layout e conteúdo funcionam de celular pequeno a monitor 4K", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await ready(page);
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1488, 1056],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator(".brand").click();
    for (const id of [
      "inicio",
      "mapas",
      "plugins",
      "automacoes",
      "treinamentos",
      "webgis",
      "contato",
    ]) {
      await page.locator("#" + id).scrollIntoViewIfNeeded();
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      );
      expect(fits, id + " em " + width + "px").toBe(true);
    }
  }
  expect(
    await page
      .locator("img[src]")
      .evaluateAll((images) =>
        images.every((image) => image.complete && image.naturalWidth > 0),
      ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("cena usa WebGL e os modos mudam a imagem renderizada", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);
  expect(
    await page
      .locator("#terrain-canvas")
      .evaluate((canvas) => Boolean(canvas.getContext("webgl2"))),
  ).toBe(true);
  await page.getByRole("button", { name: "Satélite", exact: true }).click();
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-settled",
    "true",
  );
  const satellite = await page.locator("#terrain-canvas").screenshot();
  await page.getByRole("button", { name: "Análise", exact: true }).click();
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-view",
    "analysis",
  );
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-settled",
    "true",
  );
  const analysis = await page.locator("#terrain-canvas").screenshot();
  expect(Buffer.compare(satellite, analysis)).not.toBe(0);
  await page.getByRole("button", { name: "Malha", exact: true }).click();
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-view",
    "wireframe",
  );
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-settled",
    "true",
  );
  expect(
    Buffer.compare(
      analysis,
      await page.locator("#terrain-canvas").screenshot(),
    ),
  ).not.toBe(0);
});

test("cada serviço tem uma demonstração e o terreno acompanha a rolagem", async ({
  page,
}) => {
  await ready(page);
  await instantScroll(page);
  await expect(page.locator("#hero-title")).toHaveText(
    "Fazer um mapa é só o começo",
    { useInnerText: true },
  );
  const activeView = await page
    .locator("[data-view][aria-pressed=true]")
    .getAttribute("data-view");
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-view",
    activeView,
  );
  const before = await page.locator("#scene-host").getAttribute("data-pose");
  await page.mouse.wheel(0, 175);
  await expect
    .poll(() => page.locator("#scene-host").getAttribute("data-pose"))
    .not.toBe(before);
  for (const [id, demo] of [
    ["mapas", ".staircase li:first-child"],
    ["plugins", ".plugin-demo"],
    ["webgis", "#urban-canvas"],
    ["automacoes", ".production .reached >> nth=0"],
    ["treinamentos", ".staircase"],
  ]) {
    const link = page.locator('.service-nav a[href="#' + id + '"]');
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "true");
    await expect(page.locator("#" + id + " " + demo)).toBeInViewport();
  }
  await expect(page.locator("#mapoteca, #scene-credits")).toHaveCount(0);
  await page.locator(".brand").click();
  await expect(page.locator("#hero-stage #scene-host")).toHaveAttribute(
    "data-view",
    activeView,
  );
});

test("arraste e teclado controlam o relevo da abertura", async ({ page }) => {
  await ready(page);
  await instantScroll(page);
  const canvas = page.locator("#terrain-canvas"),
    before = await page.locator("#scene-host").getAttribute("data-pose");
  const bounds = await canvas.boundingBox();
  await page.mouse.move(
    bounds.x + bounds.width * 0.55,
    bounds.y + bounds.height * 0.55,
  );
  await page.mouse.down();
  await page.mouse.move(
    bounds.x + bounds.width * 0.55 + 90,
    bounds.y + bounds.height * 0.55 + 15,
    { steps: 8 },
  );
  await page.mouse.up();
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-settled",
    "true",
  );
  expect(await page.locator("#scene-host").getAttribute("data-pose")).not.toBe(
    before,
  );
  const dragged = await page.locator("#scene-host").getAttribute("data-pose");
  await canvas.focus();
  await canvas.press("ArrowLeft");
  await expect
    .poll(() => page.locator("#scene-host").getAttribute("data-pose"))
    .not.toBe(dragged);
  await canvas.press("Home");
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-view",
    "satellite",
  );
});

test("mapoteca apresenta o acervo em preparação com 81 espaços para imagens", async ({
  page,
}) => {
  const mapRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/public/mapas/")) mapRequests.push(request.url());
  });
  await page.goto("/mapoteca.html");
  await expect(page.locator("#atlas-grid > .atlas-placeholder")).toHaveCount(81);
  await expect(page.locator(".atlas-info h2")).toHaveText("Em breve adicionaremos mapas temáticos");
  await expect(page.locator(".atlas-info p")).toHaveText("Estamos organizando o acervo, que estará disponível em breve.");
  await expect(page.locator(".palette, .source, .lightbox, #atlas-grid button")).toHaveCount(0);
  expect(mapRequests).toEqual([]);
});

test("os dois plugins disponíveis abrem manual e download corretos", async ({ page }) => {
  await page.goto("/plugins.html");
  const dialog = page.getByRole("dialog");
  for (const [title, folder, filename] of [
    ["Geração de mapas temáticos em série", "mapas-em-serie", "mapas_em_serie_v4.zip"],
    ["Geração do diagrama unifilar", "diagrama-unifilar", "unifilar_hidrografico_v6.zip"],
  ]) {
    const opener = page.getByRole("button", { name: title, exact: true });
    await opener.focus();
    await page.keyboard.press("Space");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("h2")).toHaveText(title);
    await expect(dialog.getByRole("link", { name: "Manual do plugin" })).toHaveAttribute("href", `./public/plugins/${folder}/manual.html`);
    const [manual] = await Promise.all([
      page.waitForEvent("popup"),
      dialog.getByRole("link", { name: "Manual do plugin" }).click(),
    ]);
    await manual.waitForLoadState("load");
    await expect(manual.locator("h1")).not.toBeEmpty();
    await manual.locator("details").evaluateAll(items => items.forEach(item => { item.open = true; }));
    for (const image of await manual.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
    }
    await expect.poll(() => manual.locator("img").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    await manual.close();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByRole("link", { name: "Download", exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(filename);
    expect(await download.failure()).toBeNull();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeFocused();
  }
  await expect(page.locator("body")).not.toHaveClass(/dialog-open/);
  await expect(page.locator(".collection-credits")).toHaveCount(0);
});

test("os WebGIS exibem capturas completas e abrem cada aplicação correspondente", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await context.route("https://queirozrm.github.io/**", route => route.fulfill({ contentType: "text/html", body: "<title>WebGIS</title>" }));
  await page.goto("/webgis.html");
  for (const [id, path] of [
    ["water", "01---aguas-de-campo-grande---outorgas"],
    ["mosaic", "02---atlas-verde---mapoteca-de-campo-grande"],
    ["inspection", "03---campo-em-a--o---fiscaliza--es"],
    ["incidents", "04---observat-rio-urbano---ocorr-ncias"],
    ["barbers", "05---rota-do-estilo---barbearias"],
  ]) {
    const artwork = page.locator(`#webgis-grid .plugin-art.${id}`);
    const image = artwork.locator(".webgis-screenshot");
    await artwork.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(image).toHaveCSS("clip-path", "none");
    await artwork.hover();
    await expect(image).toHaveCSS("clip-path", "none");
    await expect.poll(() => image.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
    const [webgis] = await Promise.all([
      page.waitForEvent("popup"),
      artwork.click(),
    ]);
    await expect(webgis).toHaveURL(`https://queirozrm.github.io/${path}/`);
    await webgis.close();
  }
  await expect(page.locator("#webgis-grid .plugin-art > :not(.webgis-screenshot)")).toHaveCount(0);
  await expect(page.locator(".collection-credits")).toHaveCount(0);
});

test("as duas galerias levam ao contato com o serviço correto", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/index.html#webgis");
  await page
    .getByRole("link", { name: "Exemplos de WebGIS para se inspirar" })
    .click();
  await expect(page).toHaveURL(/webgis.html$/);
  await expect(page.locator("#webgis-grid h2")).toHaveText([
    "Análise de Outorgas",
    "Mapoteca Municipal",
    "Fiscalizações no município",
    "Controle de ocorrências criminais",
    "Localização de barbearias",
  ]);
  await expect(page.locator("#webgis-grid .webgis-screenshot")).toHaveCount(5);
  await page
    .getByRole("link", { name: /Não encontrou o WebGIS que precisava/ })
    .click();
  await expect(page).toHaveURL(/servico=webgis#contato/);
  await expect(page.locator("#contato")).toBeInViewport();
  await expect(page.locator("[name=service]")).toHaveValue("WebGIS");
  await page.getByRole("link", { name: "Veja alguns exemplos" }).click();
  await expect(page).toHaveURL(/plugins.html$/);
  await expect(page.locator("#plugin-grid article")).toHaveCount(2);
  await page.locator(".catalog-contact").click();
  await expect(page).toHaveURL(/servico=plugins#contato/);
  await expect(page.locator("#contato")).toBeInViewport();
  await expect(page.locator("[name=service]")).toHaveValue(
    "Plugin personalizado para QGIS",
  );
});

test("a simulação calcula o recorte com base na altitude", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/index.html#plugins");
  const computed = [];
  for (const v of ["900", "1800"]) {
    await page.locator(".analysis-panel select").selectOption(v);
    await page.locator(".run").click();
    const result = page.locator(".analysis-panel output");
    await expect(result).toContainText("%");
    computed.push(parseFloat((await result.textContent()).replace(",", ".")));
  }
  expect(computed[0]).toBeGreaterThan(computed[1]);
  expect(computed[1]).toBeGreaterThan(0);
});
test("as escadas de entrega são legíveis e seguem a ordem do trabalho", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#mapas .staircase strong")).toHaveText([
    "Entendemos a demanda",
    "Definimos as bases de dados",
    "Geramos os mapas",
    "Validamos os mapas com você",
    "Entregamos o banco de dados",
  ]);
  await expect(page.locator("#treinamentos .staircase strong")).toHaveText([
    /rotina/,
    /plano de ensino/,
    /videoaulas ou treinamento presencial/,
    /mentoria ao longo dos meses/,
  ]);
  await expect(
    page.locator('.lesson-demo, .form-note, a[href*="glossario"]'),
  ).toHaveCount(0);
  for (const width of [320, 375, 768, 820, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    for (const id of ["mapas", "treinamentos"]) {
      const bounds = await page
        .locator(`#${id} .staircase strong`)
        .evaluateAll((items) =>
          items.map((item) => item.getBoundingClientRect().toJSON()),
        );
      expect(
        bounds.every(
          (box, i) =>
            box.right <= width &&
            (!i ||
              (box.left > bounds[i - 1].left &&
                box.top >= bounds[i - 1].bottom - 1)),
        ),
      ).toBe(true);
    }
  }
});
test("o WebGIS começa em 3D, gira as torres e desenha as quatro vistas urbanas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);
  await page.locator('a[href="#webgis"]').click();
  await expect(page.locator(".urban-legend")).toHaveText(/^Alturas/);
  await expect(page.locator(".web-modes button")).toHaveText([
    "3D",
    "Urbano",
    "Mapa de calor",
    "Rotas",
  ]);
  await expect(page.locator(".web-modes [aria-pressed=true]")).toHaveText("3D");
  const canvas = page.locator("#urban-canvas"),
    images = new Set();
  for (const [mode, label] of [
    ["urban", /^Avenida Paulista/],
    ["buildings", /^Alturas/],
    ["heat", /^Densidade/],
    ["routes", /^Três trajetos/],
  ]) {
    await page.locator("[data-map-mode=" + mode + "]").click();
    await expect(page.locator(".urban-legend")).toHaveText(label);
    const pixels = await canvas.evaluate((el) => el.toDataURL());
    expect(pixels.length).toBeGreaterThan(40000);
    images.add(pixels);
    if (mode === "buildings") {
      await canvas.press("ArrowLeft");
      expect(
        await canvas.evaluate(
          (el, before) => el.toDataURL() !== before,
          pixels,
        ),
      ).toBe(true);
    }
  }
  expect(images.size).toBe(4);
  await expect(page.locator("#hero-stage #terrain-canvas")).toHaveCount(1);
});

test("o giro por arraste termina na posição certa com o desenho completo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/index.html#webgis");
  await expect(page.locator(".urban-legend")).toHaveText(/^Alturas/);
  const canvas = page.locator("#urban-canvas");
  await canvas.scrollIntoViewIfNeeded();
  const pixels = () => canvas.evaluate((el) => el.toDataURL());
  const initial = await pixels();
  await canvas.press("ArrowRight");
  const expected = await pixels();
  expect(expected).not.toBe(initial);
  await canvas.press("Home");
  const box = await canvas.boundingBox();
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 15, y, { steps: 5 });
  await expect.poll(pixels).not.toBe(initial);
  await page.mouse.up();
  expect(await pixels()).toBe(expected);
});

test("serviços completos e orçamento preservam o contexto escolhido", async ({
  page,
}) => {
  await ready(page);
  await instantScroll(page);
  await expect(page.locator("#automacoes")).toContainText(
    "Visita e acompanhamento",
  );
  await expect(page.locator("#treinamentos")).toContainText(
    "Construímos um programa personalizado de SIG",
  );
  await page.locator("#mapas summary").click();
  await expect(page.locator("#mapas details")).toContainText(
    "implantar um aterro",
  );
  await page
    .getByRole("button", { name: "Conversar sobre minha produção" })
    .click();
  await expect(page.locator("select[name=service]")).toHaveValue(
    "Automação para geoprocessamento",
  );
  await expect(page.locator("input[name=name]")).toBeFocused();
});

test("menu mobile funciona e links internos têm destino", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await ready(page);
  await instantScroll(page);
  const menu = page.locator(".menu-toggle");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page
    .locator("#navigation")
    .getByRole("link", { name: "Nosso serviço", exact: true })
    .click();
  await expect(page).toHaveURL(/#solucoes$/);
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  expect(
    await page
      .locator('a[href^="#"]')
      .evaluateAll((links) =>
        links
          .filter((link) => !document.getElementById(link.hash.slice(1)))
          .map((link) => link.hash),
      ),
  ).toEqual([]);
  expect(
    await page
      .locator("[id]")
      .evaluateAll((elements) =>
        elements
          .map((el) => el.id)
          .filter((id, index, ids) => ids.indexOf(id) !== index),
      ),
  ).toEqual([]);
});

test("formulário valida e prepara a conversa sem enviar mensagem", async ({
  page,
}) => {
  await ready(page);
  await instantScroll(page);
  await page.evaluate(() => {
    const original = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.href.startsWith("https://wa.me/"))
        window.preparedMessage = this.href;
      else original.call(this);
    };
  });
  await page
    .getByRole("button", { name: "Conversar no Whatsapp" })
    .click();
  expect(await page.evaluate(() => window.preparedMessage)).toBeUndefined();
  await page.locator("[name=name]").fill("Pessoa de Teste");
  await page.locator("[name=company]").fill("Empresa de Teste");
  await page.locator("[name=email]").fill("teste@example.com");
  await page
    .locator("[name=service]")
    .selectOption("Treinamento e capacitação");
  await page
    .locator("[name=message]")
    .fill("Precisamos de uma capacitação específica para nossa equipe.");
  await page
    .getByRole("button", { name: "Conversar no Whatsapp" })
    .click();
  const prepared = new URL(await page.evaluate(() => window.preparedMessage));
  expect(prepared.pathname).toBe("/5567984690022");
  expect(prepared.searchParams.get("text")).toContain(
    "Treinamento e capacitação",
  );
  await expect(page.locator("#form-status")).toContainText("Revise e envie");
});

test("movimento reduzido preserva a câmera e a privacidade está acessível", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);
  const initial = await page.locator("#scene-host").getAttribute("data-pose");
  await page.mouse.wheel(0, 220);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-pose",
    initial,
  );
  await page.getByRole("button", { name: "Privacidade", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "não utiliza cookies de rastreamento",
  );
});

test("o tema segue o sistema até a escolha, fica salvo e funciona em todas as páginas", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Modo escuro" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  for (const path of ["/mapoteca.html", "/plugins.html", "/webgis.html", "/"]) {
    await page.goto(path);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".site-header")).toHaveCSS(
      "background-color",
      "rgb(16, 28, 33)",
    );
    await expect(page.locator(".brand img")).toHaveCSS("content", /logo-white/);
    for (const width of [1440, 1024, 801, 768, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(toggle).toBeVisible();
      const button = await toggle.boundingBox();
      const right = await page
        .locator(width > 800 ? ".header-contact" : ".menu-toggle")
        .boundingBox();
      expect(button.x + button.width).toBeLessThanOrEqual(right.x);
      expect(right.x + right.width).toBeLessThanOrEqual(width);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  await toggle.click();
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});
test("ao rolar continuam visíveis o cabeçalho e a barra dos serviços", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator('.service-nav a[href="#treinamentos"]').click();
  await expect(page.locator(".site-header")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".header-contact")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".service-nav")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#title-treinamentos")).toBeInViewport();
});

test("a paleta do mapa muda sem perder a camada urbana nem a orientação", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/index.html#webgis");
  await expect(page.locator(".urban-legend")).toHaveText(/^Alturas/);
  const canvas = page.locator("#urban-canvas");
  const pixels = () => canvas.evaluate((c) => c.toDataURL());
  const toggle = page.getByRole("button", { name: "Modo escuro" });
  const initial = await pixels();
  await canvas.press("ArrowLeft");
  const turned = await pixels();
  expect(turned).not.toBe(initial);
  await toggle.click();
  expect(await pixels()).not.toBe(turned);
  await toggle.click();
  expect(await pixels()).toBe(turned);
  await page.getByRole("button", { name: "Rotas", exact: true }).click();
  const routes = await pixels();
  await toggle.click();
  await expect(page.locator(".web-modes [aria-pressed=true]")).toHaveText(
    "Rotas",
  );
  expect(await pixels()).not.toBe(routes);
});
