// In motion all facades share vertical edges. Paint the spans in one reusable
// bitmap, then composite once instead of issuing thousands of canvas commands.
export function createMotionLayer() {
  const layer = document.createElement("canvas");
  const pen = layer.getContext("2d");
  let image, pixels, palette, walls, roofs, shade;
  // Read packed RGBA in the same byte order as the destination ImageData.
  function pack(hex) {
    return new Uint32Array(
      Uint8Array.of(
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16),
        hex.length > 7 ? parseInt(hex.slice(7), 16) : 255,
      ).buffer,
    )[0];
  }
  const cuts = [];
  // Scan-convert a roof ring. Sorting crossings in pairs also handles concave outlines.
  function polygon(points, dx, dy, color, stride, rows) {
    let y0 = rows,
      y1 = 0;
    for (let i = 1; i < points.length; i += 2) {
      const y = Math.round(points[i] + dy);
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    y0 = Math.max(y0, 0);
    y1 = Math.min(y1, rows);
    for (let row = y0; row < y1; row++) {
      const y = row + 0.5 - dy;
      let count = 0;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const ya = points[j + 1],
          yb = points[i + 1];
        const startAbove = ya < y;
        const endAbove = yb < y;
        if (startAbove === endAbove) continue;
        const x = Math.round(
          points[j] + dx + ((y - ya) * (points[i] - points[j])) / (yb - ya),
        );
        let k = count++;
        while (k > 0 && cuts[k - 1] > x) {
          cuts[k] = cuts[k - 1];
          k--;
        }
        cuts[k] = x;
      }
      for (let k = 0; k < count; k += 2) {
        const end = Math.min(cuts[k + 1], stride);
        for (let x = Math.max(0, cuts[k]); x < end; x++)
          pixels[row * stride + x] = color;
      }
    }
  }
  return (ctx, buildings, rise, colors) => {
    const canvas = ctx.canvas;
    // Slightly oversample small canvases, with a cap for high-DPI displays.
    const scale = Math.min(1.5, 840 / canvas.width);
    const w = Math.round(canvas.width * scale),
      h = Math.round(canvas.height * scale);
    if (!image || w !== layer.width || h !== layer.height) {
      layer.width = w;
      layer.height = h;
      image = pen.createImageData(w, h);
      pixels = new Uint32Array(image.data.buffer);
    }
    if (colors !== palette) {
      palette = colors;
      roofs = colors.roofs.map(pack);
      walls = colors.walls.map(pack);
      shade = pack(colors.shadows);
    }
    pixels.fill(0);
    const transform = ctx.getTransform();
    const sx = (transform.a * w) / canvas.width,
      sy = (transform.d * h) / canvas.height;
    const tx = w / 2,
      ty = (transform.f * h) / canvas.height;
    for (const tower of buildings) {
      const { projected: p, screen: pts, h: buildingHeight } = tower;
      for (let i = 0; i < p.length; i += 2) {
        pts[i] = p[i] * sx + tx;
        pts[i + 1] = p[i + 1] * sy + ty;
      }
      if (buildingHeight >= 6) {
        const d = buildingHeight * rise * 0.72;
        polygon(pts, d * sx, d * 0.3 * sy, shade, w, h);
      }
    }
    for (const { screen: p, h: buildingHeight, tone, z } of buildings) {
      const d = buildingHeight * rise * 1.55;
      if (z < -480 || z - d > 490) continue;
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length;
        const x1 = p[i],
          x2 = p[j];
        if (x2 <= x1) continue;
        const y1 = p[i + 1],
          slope = (p[j + 1] - y1) / (x2 - x1);
        const light = (slope * sx) / sy;
        const fill =
          walls[light < -0.3 ? 0 : light > 0.65 ? 1 : light > 0.12 ? 2 : 3];
        const end = Math.min(w, Math.round(x2));
        for (let x = Math.max(0, Math.round(x1)); x < end; x++) {
          const y = y1 + (x + 0.5 - x1) * slope;
          const bottom = Math.min(h, Math.round(y));
          for (
            let row = Math.max(0, Math.round(y - d * sy));
            row < bottom;
            row++
          )
            pixels[row * w + x] = fill;
        }
      }
      polygon(p, 0, -d * sy, roofs[tone], w, h);
    }
    pen.putImageData(image, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, 0, 0, canvas.width, canvas.height);
  };
}
