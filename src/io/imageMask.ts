
export interface LoadedMaskImage {
  source: HTMLImageElement;
  texture: WebGLTexture;
  hadTransparency: boolean;
  autoInvert: boolean;
}

export interface BuiltMaskTexture {
  texture: WebGLTexture;
  hadTransparency: boolean;
  autoInvert: boolean;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const CORNER_TOL_SQ = 25 * 25;

const CHROMA_KEY_TOL_SQ = 40 * 40;

export async function loadMaskImage(
  gl: WebGL2RenderingContext,
  file: File,
  targetWidth: number,
  targetHeight: number,
): Promise<LoadedMaskImage> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`Image too large (${(file.size / 1024 / 1024).toFixed(1)} MB; limit 10 MB)`);
  }
  if (targetWidth <= 0 || targetHeight <= 0) {
    throw new Error(`Bad target size ${targetWidth}×${targetHeight}`);
  }

  const url = URL.createObjectURL(file);
  let img: HTMLImageElement;
  try {
    img = await loadHTMLImage(url);
  } finally {
    URL.revokeObjectURL(url);
  }
  if (!img.width || !img.height) {
    throw new Error('Image has no intrinsic size (SVGs need explicit width/height or a viewBox)');
  }

  const built = buildMaskTexture(gl, img, targetWidth, targetHeight);
  return { source: img, ...built };
}

export function buildMaskTexture(
  gl: WebGL2RenderingContext,
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
): BuiltMaskTexture {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get 2D context for mask scaling');

  ctx.clearRect(0, 0, targetWidth, targetHeight);

  const scale = Math.min(targetWidth / img.width, targetHeight / img.height, 1);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = (targetWidth - dw) * 0.5;
  const dy = (targetHeight - dh) * 0.5;
  ctx.drawImage(img, dx, dy, dw, dh);

  const x0 = Math.max(0, Math.floor(dx));
  const y0 = Math.max(0, Math.floor(dy));
  const x1 = Math.min(targetWidth, Math.ceil(dx + dw));
  const y1 = Math.min(targetHeight, Math.ceil(dy + dh));

  const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const px = imgData.data;

  let hasTransparency = false;
  for (let y = y0; y < y1 && !hasTransparency; y++) {
    for (let x = x0; x < x1; x++) {
      if (px[(y * targetWidth + x) * 4 + 3] < 255) {
        hasTransparency = true;
        break;
      }
    }
  }

  if (!hasTransparency) {
    const bg = detectBgColor(px, targetWidth, x0, y0, x1, y1);
    if (bg !== null) {
      chromaKey(px, targetWidth, x0, y0, x1, y1, bg);
      hasTransparency = true;
    }
  }

  let autoInvert = false;
  if (!hasTransparency) {
    let sum = 0;
    let count = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * targetWidth + x) * 4;
        sum += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
        count++;
      }
    }
    if (count > 0 && sum / count / 255 > 0.5) autoInvert = true;
  }

  if (hasTransparency) {
    for (let i = 0; i < px.length; i += 4) {
      const a = px[i + 3];
      px[i] = a;
      px[i + 1] = a;
      px[i + 2] = a;
      px[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const tex = gl.createTexture();
  if (!tex) throw new Error('Failed to create mask texture');

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D, null);

  return { texture: tex, hadTransparency: hasTransparency, autoInvert };
}

function detectBgColor(
  px: Uint8ClampedArray,
  imageWidth: number,
  x0: number, y0: number, x1: number, y1: number,
): readonly [number, number, number] | null {

  const xMid = Math.floor((x0 + x1) / 2);
  const yMid = Math.floor((y0 + y1) / 2);
  const xQ1 = Math.floor(x0 + (x1 - x0) * 0.25);
  const xQ3 = Math.floor(x0 + (x1 - x0) * 0.75);
  const yQ1 = Math.floor(y0 + (y1 - y0) * 0.25);
  const yQ3 = Math.floor(y0 + (y1 - y0) * 0.75);
  const samples: ReadonlyArray<readonly [number, number]> = [

    [x0, y0], [x1 - 1, y0], [x0, y1 - 1], [x1 - 1, y1 - 1],

    [xMid, y0], [xMid, y1 - 1], [x0, yMid], [x1 - 1, yMid],

    [xQ1, y0], [xQ3, y0], [xQ1, y1 - 1], [xQ3, y1 - 1],
    [x0, yQ1], [x0, yQ3], [x1 - 1, yQ1], [x1 - 1, yQ3],
  ];

  const colors: number[][] = samples.map(([x, y]) => {
    const i = (y * imageWidth + x) * 4;
    return [px[i], px[i + 1], px[i + 2]];
  });

  let bestIdx = 0;
  let bestCount = 0;
  for (let i = 0; i < colors.length; i++) {
    let count = 0;
    for (let j = 0; j < colors.length; j++) {
      const dr = colors[i][0] - colors[j][0];
      const dg = colors[i][1] - colors[j][1];
      const db = colors[i][2] - colors[j][2];
      if (dr * dr + dg * dg + db * db <= CORNER_TOL_SQ) count++;
    }
    if (count > bestCount) {
      bestCount = count;
      bestIdx = i;
    }
  }

  if (bestCount * 2 <= colors.length) return null;

  let r = 0, g = 0, b = 0, n = 0;
  const wr = colors[bestIdx][0], wg = colors[bestIdx][1], wb = colors[bestIdx][2];
  for (const c of colors) {
    const dr = c[0] - wr;
    const dg = c[1] - wg;
    const db = c[2] - wb;
    if (dr * dr + dg * dg + db * db <= CORNER_TOL_SQ) {
      r += c[0]; g += c[1]; b += c[2]; n++;
    }
  }
  return [r / n, g / n, b / n];
}

function chromaKey(
  px: Uint8ClampedArray,
  imageWidth: number,
  x0: number, y0: number, x1: number, y1: number,
  bg: readonly [number, number, number],
): void {
  const [bgR, bgG, bgB] = bg;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * imageWidth + x) * 4;
      const dr = px[i] - bgR;
      const dg = px[i + 1] - bgG;
      const db = px[i + 2] - bgB;
      if (dr * dr + dg * dg + db * db < CHROMA_KEY_TOL_SQ) {
        px[i + 3] = 0;
      }
    }
  }
}

function loadHTMLImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = url;
  });
}
