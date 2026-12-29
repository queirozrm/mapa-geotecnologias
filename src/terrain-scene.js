import * as THREE from "./vendor/three.js";
import { cartographicSVG } from "./cartography.js";

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const assets = {
  contours: new URL("../assets/brand-contours-transparent.svg", import.meta.url)
    .href,
  satellite: new URL("../assets/terrain-satellite.webp", import.meta.url).href,
  elevation: new URL("../assets/terrain-dem.png", import.meta.url).href,
  metadata: new URL("../assets/terrain-sources.json", import.meta.url).href,
};

function imageFrom(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}
function canvasTexture(draw, size = 1024) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function edgeLines(geometry, color, opacity = 0.3) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}

export async function createTerrainScene(canvas, host) {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    host.dataset.status = "fallback";
    const poster = host.querySelector(".scene-fallback");
    poster.src = poster.dataset.src;
    document.querySelector("#scene-error").hidden = false;
    host
      .querySelectorAll("button,input")
      .forEach((control) => (control.disabled = true));
    return null;
  }
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, innerWidth < 800 ? 1.25 : 1.6),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = innerWidth > 800;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const world = new THREE.Group();
  scene.add(world);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x758178, 2.3));
  const sun = new THREE.DirectionalLight(0xfffcf5, 3.1);
  sun.position.set(-6, 10, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0002;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdce9f0, 0.8);
  fill.position.set(6, 4, -3);
  scene.add(fill);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.ShadowMaterial({ opacity: 0.055 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2.1;
  ground.receiveShadow = true;
  scene.add(ground);

  const [contours, elevationImage, metadata] = await Promise.all([
    imageFrom(assets.contours).catch(() => null),
    imageFrom(assets.elevation),
    fetch(assets.metadata).then((response) => {
      if (!response.ok) throw new Error("Terrain metadata unavailable");
      return response.json();
    }),
  ]);
  const demCanvas = document.createElement("canvas");
  demCanvas.width = elevationImage.width;
  demCanvas.height = elevationImage.height;
  const demContext = demCanvas.getContext("2d", { willReadFrequently: true });
  demContext.drawImage(elevationImage, 0, 0);
  const elevationData = demContext.getImageData(
    0,
    0,
    demCanvas.width,
    demCanvas.height,
  ).data;
  const verticalScale =
    (8 / metadata.groundWidthMetres) * metadata.verticalExaggeration;
  function elevationAt(ix, iy) {
    const offset = (iy * demCanvas.width + ix) * 4;
    return Math.max(
      0,
      elevationData[offset] * 256 +
        elevationData[offset + 1] +
        elevationData[offset + 2] / 256 -
        32768,
    );
  }
  function terrainHeight(x, z) {
    const px = clamp((x + 4) / 8, 0, 1) * (demCanvas.width - 1),
      py = clamp((z + 3.35) / 6.7, 0, 1) * (demCanvas.height - 1);
    const x0 = Math.floor(px),
      y0 = Math.floor(py),
      x1 = Math.min(x0 + 1, demCanvas.width - 1),
      y1 = Math.min(y0 + 1, demCanvas.height - 1);
    const elevation = lerp(
      lerp(elevationAt(x0, y0), elevationAt(x1, y0), px - x0),
      lerp(elevationAt(x0, y1), elevationAt(x1, y1), px - x0),
      py - y0,
    );
    return 0.1 + elevation * verticalScale;
  }
  const baseTexture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#7D2C46";
    ctx.fillRect(0, 0, size, size);
    if (contours) {
      ctx.globalAlpha = 0.7;
      ctx.drawImage(contours, 0, 0, size, size);
    }
  });
  const analysisImage = await imageFrom(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(cartographicSVG("land", { texture: true })),
  );
  const analysisTexture = canvasTexture((ctx, size) =>
    ctx.drawImage(analysisImage, 0, 0, size, size),
  );
  const petroleumTexture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#32636A";
    ctx.fillRect(0, 0, size, size);
    if (contours) {
      ctx.globalAlpha = 0.65;
      ctx.drawImage(contours, 0, 0, size, size);
    }
  });
  const oliveTexture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#66634E";
    ctx.fillRect(0, 0, size, size);
    if (contours) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(contours, 0, 0, size, size);
    }
  });
  const layers = [];
  function plate(color, texture, opacity = 1) {
    const group = new THREE.Group();
    const geometry = new THREE.BoxGeometry(8, 0.095, 6.7);
    const side = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      transparent: opacity < 1,
      opacity,
    });
    const top = new THREE.MeshStandardMaterial({
      map: texture,
      color: 0xffffff,
      roughness: 1,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });
    const mesh = new THREE.Mesh(geometry, [side, side, top, side, side, side]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.add(edgeLines(geometry, 0xf3f5ef, 0.3));
    world.add(group);
    layers.push(group);
    return group;
  }
  plate(0x6c2038, baseTexture);
  plate(0x66634e, oliveTexture, 0.88);
  plate(0x32636a, petroleumTexture, 0.94);
  const terrain = new THREE.Group();
  world.add(terrain);
  layers.push(terrain);
  const geometry = new THREE.PlaneGeometry(8, 6.7, 128, 104);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++)
    positions.setY(i, terrainHeight(positions.getX(i), positions.getZ(i)));
  geometry.computeVertexNormals();
  const loader = new THREE.TextureLoader();
  const satellite = await loader.loadAsync(assets.satellite);
  satellite.colorSpace = THREE.SRGBColorSpace;
  satellite.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  const satelliteMaterial = new THREE.MeshStandardMaterial({
    map: satellite,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const analysisMaterial = new THREE.MeshStandardMaterial({
    map: analysisTexture,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const wireBaseMaterial = new THREE.MeshStandardMaterial({
    color: 0xe2e9e2,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const surface = new THREE.Mesh(geometry, satelliteMaterial);
  surface.castShadow = true;
  surface.receiveShadow = true;
  terrain.add(surface);

  const perimeter = [];
  for (let i = 0; i <= 128; i++) perimeter.push([-4 + (i * 8) / 128, 3.35]);
  for (let i = 1; i <= 104; i++) perimeter.push([4, 3.35 - (i * 6.7) / 104]);
  for (let i = 1; i <= 128; i++) perimeter.push([4 - (i * 8) / 128, -3.35]);
  for (let i = 1; i <= 104; i++) perimeter.push([-4, -3.35 + (i * 6.7) / 104]);
  const skirtVertices = [],
    skirtIndices = [],
    skirtUVs = [];
  for (let i = 0; i < perimeter.length; i++) {
    const [x, z] = perimeter[i];
    skirtVertices.push(x, terrainHeight(x, z), z, x, -0.11, z);
    skirtUVs.push(
      i / perimeter.length,
      Math.min(1, (terrainHeight(x, z) + 0.11) / 2.5),
      i / perimeter.length,
      0,
    );
    if (i < perimeter.length - 1) {
      const j = i * 2;
      skirtIndices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
    }
  }
  const skirtGeometry = new THREE.BufferGeometry();
  skirtGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(skirtVertices, 3),
  );
  skirtGeometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(skirtUVs, 2),
  );
  skirtGeometry.setIndex(skirtIndices);
  skirtGeometry.computeVertexNormals();
  const soilTexture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#6e7057";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const tone = Math.floor(
        95 + Math.sin(y * 0.08) * 8 + Math.sin(y * 0.43) * 4,
      );
      ctx.strokeStyle =
        "rgb(" + tone + "," + (tone + 2) + "," + (tone - 13) + ")";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }, 512);
  const skirt = new THREE.Mesh(
    skirtGeometry,
    new THREE.MeshStandardMaterial({
      map: soilTexture,
      roughness: 1,
      side: THREE.DoubleSide,
    }),
  );
  skirt.castShadow = true;
  terrain.add(skirt);
  const terrainFloor = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.08, 6.7),
    new THREE.MeshStandardMaterial({ color: 0x62634e, roughness: 1 }),
  );
  terrainFloor.position.y = -0.14;
  terrain.add(terrainFloor);

  const wireGeometry = new THREE.PlaneGeometry(8, 6.7, 40, 34);
  wireGeometry.rotateX(-Math.PI / 2);
  const wp = wireGeometry.attributes.position;
  for (let i = 0; i < wp.count; i++)
    wp.setY(i, terrainHeight(wp.getX(i), wp.getZ(i)) + 0.018);
  const wireMaterial = new THREE.MeshBasicMaterial({
    color: 0x32636a,
    wireframe: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wire = new THREE.Mesh(wireGeometry, wireMaterial);
  terrain.add(wire);

  const target = {
    angle: -0.18,
    elevation: 0.58,
    spread: 0.4,
  };
  const current = {
    angle: target.angle,
    elevation: target.elevation,
    spread: target.spread,
    radius: 15.9,
  };
  let view = host.dataset.view ?? "satellite",
    dragAngle = 0,
    dragElevation = 0,
    frame = 0,
    visible = true,
    disposed = false,
    pointer = null;
  function updateMaterials() {
    surface.material =
      view === "analysis"
        ? analysisMaterial
        : view === "wireframe"
          ? wireBaseMaterial
          : satelliteMaterial;
    wireMaterial.opacity = view === "wireframe" ? 0.65 : 0;
  }
  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    requestRender();
  }
  function render() {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const damp = reduceMotion.matches ? 1 : 0.12;
    const angle = target.angle + dragAngle,
      elevation = clamp(target.elevation + dragElevation, 0.25, 1.08),
      spread = target.spread;
    current.angle = lerp(current.angle, angle, damp);
    current.elevation = lerp(current.elevation, elevation, damp);
    current.spread = lerp(current.spread, spread, damp);
    world.rotation.y = current.angle;
    const gap = 0.12 + current.spread * 0.9;
    layers.forEach(
      (layer, index) => (layer.position.y = (index - 1.5) * gap - 0.2),
    );
    const horizontalFit =
      10.8 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const radiusTarget = Math.max(15.9, horizontalFit);
    current.radius = lerp(current.radius, radiusTarget, damp);
    const radius = current.radius;
    camera.position.set(
      Math.sin(0.66) * radius * Math.cos(current.elevation),
      Math.sin(current.elevation) * radius,
      Math.cos(0.66) * radius * Math.cos(current.elevation),
    );
    camera.lookAt(0, 0.2, 0);
    ground.position.y = layers[0].position.y - 0.09;
    updateMaterials();
    renderer.render(scene, camera);
    host.dataset.pose = [
      current.angle.toFixed(3),
      current.elevation.toFixed(3),
      current.spread.toFixed(3),
    ].join(",");
    const unsettled =
      Math.abs(current.angle - angle) +
        Math.abs(current.elevation - elevation) +
        Math.abs(current.spread - spread) +
        Math.abs(current.radius - radiusTarget) >
      0.002;
    host.dataset.settled = unsettled ? "false" : "true";
    if (unsettled) requestRender();
  }
  function requestRender() {
    if (!frame && !disposed) {
      host.dataset.settled = "false";
      frame = requestAnimationFrame(render);
    }
  }
  function updateScroll({ progress = 0, active = true } = {}) {
    visible = active;
    if (!active) return;
    const t = reduceMotion.matches ? 0 : clamp(progress, 0, 1);
    target.angle = -0.18 + 0.5 * t;
    target.spread = 0.4 + 0.39 * t;
    requestRender();
  }
  function setView(next) {
    view = next;
    host.dataset.view = next;
    requestRender();
  }
  function reset() {
    dragAngle = 0;
    dragElevation = 0;
    view = "satellite";
    host.dataset.view = view;
    requestRender();
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      dragging: false,
      touch: event.pointerType === "touch",
    };
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x,
      dy = event.clientY - pointer.y;
    if (!pointer.dragging) {
      if (Math.abs(dx) + Math.abs(dy) < 5) return;
      if (pointer.touch && Math.abs(dy) > Math.abs(dx)) {
        pointer = null;
        return;
      }
      pointer.dragging = true;
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add("is-dragging");
    }
    dragAngle += (event.clientX - pointer.lastX) * 0.007;
    if (!pointer.touch)
      dragElevation += (event.clientY - pointer.lastY) * 0.003;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    requestRender();
  });
  function release() {
    pointer = null;
    canvas.classList.remove("is-dragging");
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("keydown", (event) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
        event.key,
      )
    )
      return;
    event.preventDefault();
    if (event.key === "Home") return;
    if (event.key === "ArrowLeft") dragAngle -= 0.13;
    if (event.key === "ArrowRight") dragAngle += 0.13;
    if (event.key === "ArrowUp") dragElevation += 0.08;
    if (event.key === "ArrowDown") dragElevation -= 0.08;
    requestRender();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    visible = false;
    host.dataset.status = "fallback";
    const poster = host.querySelector(".scene-fallback");
    poster.src = poster.dataset.src;
    document.querySelector("#scene-error").hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    visible = true;
    host.dataset.status = "ready";
    document.querySelector("#scene-error").hidden = true;
    requestRender();
  });
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas.parentElement);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) requestRender();
  });
  reduceMotion.addEventListener("change", requestRender);
  resize();
  host.dataset.status = "ready";
  host.dataset.view = view;
  requestRender();
  return {
    updateScroll,
    setView,
    reset,
    resize,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.dispose();
    },
  };
}
