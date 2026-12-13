// The dark surface is CSS only. Canvas alpha is the ink intensity in both themes.
export function prepareDigit(canvas: HTMLCanvasElement): Float32Array | null {
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[4 * (y * width + x) + 3]) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;

  const w = right - left + 1;
  const h = bottom - top + 1;
  const scale = 20 / Math.max(w, h);
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(w * scale));
  small.height = Math.max(1, Math.round(h * scale));
  const ctx = small.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, left, top, w, h, 0, 0, small.width, small.height);

  const pixels = ctx.getImageData(0, 0, small.width, small.height).data;
  let mass = 0, sumX = 0, sumY = 0;
  for (let i = 0; i < pixels.length / 4; i++) {
    const alpha = pixels[i * 4 + 3];
    mass += alpha;
    sumX += alpha * (i % small.width);
    sumY += alpha * Math.floor(i / small.width);
  }
  if (!mass) return null;

  // Clamp the translation to keep even asymmetric strokes inside the frame.
  const offset = (sum: number, size: number) =>
    Math.max(0, Math.min(28 - size, Math.round(13.5 - sum / mass)));
  const dx = offset(sumX, small.width);
  const dy = offset(sumY, small.height);
  const image = new Float32Array(28 * 28);
  for (let y = 0; y < small.height; y++) {
    for (let x = 0; x < small.width; x++) {
      image[(dy + y) * 28 + dx + x] = pixels[(y * small.width + x) * 4 + 3] / 255;
    }
  }
  return image;
}
