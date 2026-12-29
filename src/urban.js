import { createMotionLayer } from "./urban-motion.js";

// The local street plan uses metres from the north-west corner of the crop.
const width = 1020,
  height = 888;
function path(points, closed = false) {
  const result = new Path2D();
  result.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2)
    result.lineTo(points[i], points[i + 1]);
  if (closed) result.closePath();
  return result;
}
const day = {
  ground: "#e6ebe6",
  edge: "#e2ebe6",
  park: "#a4c49d",
  curb: "#ccd6cf",
  avenue: "#f6deb0",
  street: "#fffefa",
  footprints: ["#859fa4", "#a5b8b7", "#c1cdc9"],
  outlines: "#718f954f",
  shadows: "#27404b30",
  walls: ["#87a9aa", "#274c60", "#446f7c", "#5c8890"],
  roofs: ["#c0e6dc", "#eff7ed", "#d3e2de"],
  roofLine: "#456f7d6b",
  text: "#274952",
  halo: "#ffffffdc",
  routes: ["#7d2c46", "#007e87", "#cb6c23"],
};
const night = {
  ground: "#192f38",
  edge: "#1c333b",
  park: "#29584f",
  curb: "#132832",
  avenue: "#d3a668",
  street: "#50717c",
  footprints: ["#527682", "#405e69", "#304c58"],
  outlines: "#65869566",
  shadows: "#07151c80",
  walls: ["#497280", "#142f40", "#224553", "#2f5b69"],
  roofs: ["#a3ded2", "#7fb7b6", "#689499"],
  roofLine: "#182f39b8",
  text: "#f0f6f3",
  halo: "#102530ee",
  routes: ["#ff90a8", "#58e1ca", "#ffbd6c"],
};
function paintBase(data, colors) {
  const base = document.createElement("canvas");
  base.width = width * 1.5;
  base.height = height * 1.5;
  const pen = base.getContext("2d");
  pen.scale(1.5, 1.5);
  pen.fillStyle = colors.ground;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = colors.park;
  data.parks.forEach((ring) => pen.fill(path(ring, true)));
  pen.lineJoin = pen.lineCap = "round";
  for (const boundary of [true, false]) {
    for (const [size, points] of data.roads) {
      pen.lineWidth = size + (boundary ? 2 : 0);
      pen.strokeStyle = boundary
        ? colors.curb
        : size >= 11
          ? colors.avenue
          : colors.street;
      pen.stroke(path(points));
    }
  }
  for (const [h, ring] of data.buildings) {
    const face = path(ring, true);
    pen.fillStyle = colors.footprints[h > 60 ? 0 : h > 24 ? 1 : 2];
    pen.fill(face);
    pen.lineWidth = 0.8;
    pen.strokeStyle = colors.outlines;
    pen.stroke(face);
  }
  return base;
}
function density(buildings) {
  const heat = document.createElement("canvas");
  heat.width = 340;
  heat.height = 296;
  const ctx = heat.getContext("2d");
  // Accumulate a smooth kernel at each footprint's mean vertex position.
  const sums = new Float32Array(heat.width * heat.height);
  let peak = 0;
  for (const [, ring] of buildings) {
    let x = 0,
      y = 0;
    for (let k = 0; k < ring.length; k += 2) {
      x += ring[k];
      y += ring[k + 1];
    }
    x /= 1.5 * ring.length;
    y /= 1.5 * ring.length;
    for (
      let j = Math.max(0, Math.floor(y) - 31);
      j < Math.min(y + 31, heat.height);
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor(x) - 31);
        i < Math.min(x + 31, heat.width);
        i++
      ) {
        const weight = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / 198);
        const index = j * heat.width + i;
        sums[index] += weight;
        if (peak < sums[index]) peak = sums[index];
      }
    }
  }
  const ramp = [
    [25, 90, 157, 0],
    [18, 139, 176, 120],
    [43, 197, 149, 150],
    [255, 214, 84, 190],
    [248, 100, 49, 220],
    [160, 23, 61, 235],
  ];
  const bitmap = ctx.createImageData(heat.width, heat.height);
  sums.forEach((s, i) => {
    const value = Math.min(4.999, Math.pow(s / peak, 0.75) * 5);
    const low = Math.floor(value);
    for (let channel = 0; channel < 4; channel++) {
      bitmap.data[4 * i + channel] =
        ramp[low][channel] +
        (ramp[low + 1][channel] - ramp[low][channel]) * (value - low);
    }
  });
  ctx.putImageData(bitmap, 0, 0);
  return heat;
}
function labels(ctx, fontSize, colors) {
  const places = [
    ["Av. Paulista", 356, 493, 0.76],
    ["R. Itapeva", 724, 364, -0.92],
    ["Al. Santos", 269, 591, 0.76],
  ];
  ctx.font = "bold " + fontSize + "px Arial";
  ctx.lineWidth = fontSize * 0.28;
  ctx.textAlign = "center";
  for (const [name, x, y, angle] of places) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = colors.halo;
    ctx.fillStyle = colors.text;
    ctx.strokeText(name, 0, 0);
    ctx.fillText(name, 0, 0);
    ctx.restore();
  }
}
// Keep the building rings and roof outlines for the lifetime of the map.
// Only the projected coordinates and depth change during a turn.
function cityModel(data) {
  const towers = data.buildings.map(([h, ring], id) => {
    const points = Float64Array.from(
      ring,
      (value, i) => value - (i % 2 ? height : width) / 2,
    );
    return {
      h,
      id,
      points,
      screen: new Float32Array(points.length),
      projected: new Float64Array(points.length),
      roof: path(points, true),
      tone: h > 75 ? 0 : h > 32 ? 1 : 2,
      left: 0,
      right: 0,
      z: 0,
    };
  });
  let lastAngle;
  return function project(angle) {
    if (angle === lastAngle) return towers;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    for (const tower of towers) {
      const { points, projected } = tower;
      let depth = 0,
        left = Infinity,
        right = -Infinity;
      for (let i = 0; i < points.length; i += 2) {
        const x = points[i],
          y = points[i + 1];
        const px = c * x - s * y,
          py = s * x + c * y;
        projected[i] = px;
        projected[i + 1] = py;
        depth += py;
        left = Math.min(left, px);
        right = Math.max(right, px);
      }
      tower.left = left;
      tower.right = right;
      tower.z = (depth * 2) / points.length;
    }
    towers.sort((a, b) => a.z - b.z || a.id - b.id);
    lastAngle = angle;
    return towers;
  };
}
function drawTowers(ctx, buildings, angle, rise, colors) {
  const { a: sx, d: sy, e: tx, f: ty } = ctx.getTransform();
  const edge = tx / sx;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const xx = sx * c,
    xy = sy * s,
    yx = -sx * s,
    yy = sy * c;
  ctx.fillStyle = colors.shadows;
  for (const { h, roof, left, right } of buildings) {
    if (h < 6) continue;
    const d = h * rise * 0.72;
    if (right + d < -edge || left + d > edge) continue;
    ctx.setTransform(xx, xy, yx, yy, tx + d * sx, ty + d * 0.3 * sy);
    ctx.fill(roof);
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = colors.roofLine;
  for (const { h, projected: p, z, roof, tone, left, right } of buildings) {
    const dy = -h * rise * 1.55;
    if (right < -edge - 1 || left > edge + 1 || z < -480 || z + dy > 490)
      continue;
    ctx.setTransform(sx, 0, 0, sy, tx, ty);
    for (let i = 0; i < p.length; i += 2) {
      const k = (i + 2) % p.length;
      const x = p[i],
        x2 = p[k];
      if (x >= x2) continue;
      const y = p[i + 1],
        y2 = p[k + 1];
      const light = (y2 - y) / (x2 - x);
      ctx.fillStyle =
        colors.walls[
          light < -0.3 ? 0 : light > 0.65 ? 1 : light > 0.12 ? 2 : 3
        ];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2, y2 + dy);
      ctx.lineTo(x, y + dy);
      ctx.fill();
    }
    ctx.setTransform(xx, xy, yx, yy, tx, ty + dy * sy);
    ctx.fillStyle = colors.roofs[tone];
    ctx.fill(roof);
    ctx.stroke(roof);
  }
}
function drawRoutes(ctx, routes, progress, colors) {
  ctx.lineCap = ctx.lineJoin = "round";
  routes.forEach((points, i) => {
    const color = colors.routes[i];
    const line = path(points);
    ctx.strokeStyle = colors.halo;
    ctx.lineWidth = 15;
    ctx.stroke(line);
    let distance = 0;
    for (let k = 2; k < points.length; k += 2)
      distance += Math.hypot(
        points[k] - points[k - 2],
        points[k + 1] - points[k - 1],
      );
    ctx.setLineDash([distance * progress, distance + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.stroke(line);
    ctx.setLineDash([]);
    for (const index of [0, points.length - 2]) {
      ctx.beginPath();
      ctx.arc(points[index], points[index + 1], 12, 0, 2 * Math.PI);
      ctx.fillStyle = index === 0 ? colors.halo : color;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = index === 0 ? color : colors.halo;
      ctx.stroke();
    }
  });
}

export async function createCity(root) {
  const response = await fetch("./public/paulista.json");
  if (!response.ok) throw new Error("Mapa urbano indisponível");
  const data = await response.json();
  const canvas = root.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const page = document.documentElement;
  const palette = () => (page.dataset.theme === "dark" ? night : day);
  let colors = palette();
  let base = paintBase(data, colors);
  new MutationObserver(() => {
    colors = palette();
    base = paintBase(data, colors);
    draw(amount, mode === "buildings" && (amount < 1 || pointer?.moved));
  }).observe(page, { attributes: true, attributeFilter: ["data-theme"] });
  const legend = root.querySelector(".urban-legend");
  const notes = {
    urban: "Avenida Paulista · São Paulo",
    buildings: "Alturas aproximadas · Arraste para girar",
    heat: "Densidade de edifícios · menor a maior",
    routes: "Três trajetos ilustrativos · sem trânsito em tempo real",
  };
  let project, paintMotion;
  let mode,
    heat,
    frame = 0,
    dragFrame = 0,
    angle = 0,
    pointer,
    amount = 1;
  function draw(progress, moving = false) {
    amount = progress;
    if (!mode || !canvas.width || !canvas.height) return;
    const is3d = mode === "buildings";
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = colors.edge;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / width, canvas.height / height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    if (is3d) {
      const pitch = 1 - progress * 0.38,
        zoom = 1 + progress * 0.18;
      ctx.translate(0, progress * 42);
      ctx.scale(zoom, zoom * pitch);
    }
    ctx.save();
    ctx.rotate(is3d ? angle : 0);
    ctx.translate(-width / 2, -height / 2);
    ctx.drawImage(base, 0, 0, width, height);
    if (mode === "heat") {
      heat ??= density(data.buildings);
      ctx.globalAlpha = progress;
      ctx.drawImage(heat, 0, 0, width, height);
    }
    if (mode === "routes") drawRoutes(ctx, data.routes, progress, colors);
    if (mode === "urban")
      labels(
        ctx,
        Math.max(19, Math.min(36, Math.round(11000 / canvas.offsetWidth))),
        colors,
      );
    ctx.restore();
    if (is3d) {
      project ??= cityModel(data);
      const towers = project(angle);
      if (moving) {
        paintMotion ??= createMotionLayer();
        paintMotion(ctx, towers, progress, colors);
      } else drawTowers(ctx, towers, angle, progress, colors);
    }
  }
  function resizeCanvas() {
    const pixelRatio = Math.min(2, devicePixelRatio);
    const w = Math.round(canvas.clientWidth * pixelRatio);
    const h = Math.round(canvas.clientHeight * pixelRatio);
    if (!w || !h || (w === canvas.width && h === canvas.height)) return false;
    canvas.width = w;
    canvas.height = h;
    return true;
  }
  function stop() {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(dragFrame);
    frame = dragFrame = 0;
    pointer = null;
  }
  function show(next) {
    stop();
    mode = next;
    legend.textContent = notes[next];
    canvas.setAttribute("aria-label", notes[next]);
    canvas.tabIndex = mode === "buildings" ? 0 : -1;
    angle = 0;
    amount = mode === "urban" || reduced.matches ? 1 : 0;
    resizeCanvas();
    draw(amount, mode === "buildings" && amount < 1);
    if (amount === 1) return;
    const length = mode === "buildings" ? 520 : mode === "heat" ? 550 : 1450;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / length));
      draw(
        mode === "routes" ? t : 1 - (1 - t) ** 3,
        mode === "buildings" && t < 1,
      );
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (mode !== "buildings" || pointer || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, angle, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (
      event.pointerId !== pointer?.id ||
      (!pointer.moved && event.clientX === pointer.x)
    )
      return;
    pointer.moved = true;
    angle = pointer.angle + (event.clientX - pointer.x) * 0.008;
    cancelAnimationFrame(frame);
    frame = 0;
    // Use the most recent pointer position for each display refresh.
    if (!dragFrame)
      dragFrame = requestAnimationFrame(() => {
        dragFrame = 0;
        draw(1, true);
      });
  });
  function finishDrag(event) {
    if (event.pointerId !== pointer?.id) return;
    const moved = pointer.moved;
    pointer = null;
    if (!moved) return;
    cancelAnimationFrame(dragFrame);
    dragFrame = 0;
    draw(1);
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, finishDrag);
  canvas.addEventListener("keydown", (e) => {
    if (
      mode !== "buildings" ||
      !["ArrowRight", "ArrowLeft", "Home"].includes(e.key)
    )
      return;
    e.preventDefault();
    stop();
    angle =
      e.key === "Home" ? 0 : angle + (e.key === "ArrowLeft" ? -0.12 : 0.12);
    draw(1);
  });
  new ResizeObserver(() => {
    if (resizeCanvas())
      draw(amount, mode === "buildings" && (amount < 1 || pointer?.moved));
  }).observe(canvas);
  return { show, stop };
}
