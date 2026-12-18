const ALLOWED_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeImageUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (ALLOWED_DATA_IMAGE_RE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image.'));
    img.src = src;
  });
}

/**
 * Center-crops and compresses a profile picture to a lightweight square JPEG data URL
 * so character & persona avatars fit comfortably in localStorage.
 */
export async function compressAvatarFile(file: File, size = 240, quality = 0.82): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG, WebP, or GIF).');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is unavailable in this browser.');

  const srcSize = Math.min(img.width, img.height);
  const sx = Math.max(0, (img.width - srcSize) / 2);
  const sy = Math.max(0, (img.height - srcSize) / 2);

  ctx.fillStyle = '#111215';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Center-crops and compresses a wide 3:1 banner image to a lightweight JPEG data URL.
 */
export async function compressBannerFile(
  file: File,
  width = 900,
  height = 300,
  quality = 0.8
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG, WebP, or GIF).');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is unavailable in this browser.');

  const targetRatio = width / height;
  const imgRatio = img.width / img.height;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.fillStyle = '#111215';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Resizes and compresses a photo for feed posts or stories while keeping its aspect ratio
 * so it stays sharp and fits comfortably in localStorage.
 */
export async function compressPostImageFile(
  file: File,
  maxDim = 960,
  quality = 0.78
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG, WebP, or GIF).');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is unavailable in this browser.');

  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

export interface PreparedScreenshot {
  id: string;
  name: string;
  mimeType: string;
  data: string;
  previewUrl: string;
}

/**
 * Resizes a Status AI screenshot for multimodal import while keeping text crisp and readable.
 */
export async function compressScreenshotFile(
  file: File,
  maxDim = 1280,
  quality = 0.8
): Promise<PreparedScreenshot> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select image screenshots (PNG, JPG, or WebP).');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is unavailable in this browser.');

  ctx.drawImage(img, 0, 0, w, h);
  const compressed = canvas.toDataURL('image/jpeg', quality);
  const base64 = compressed.split(',')[1] || '';

  return {
    id: `shot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    mimeType: 'image/jpeg',
    data: base64,
    previewUrl: compressed,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function loadImageForSampling(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image for color sampling.'));
    img.src = src;
  });
}

/**
 * Extracts the main (dominant) color from a profile picture as a #rrggbb hex string.
 * Prefers distinct chromatic hues over neutral white/black backgrounds while falling back
 * gracefully for monochrome photos. Returns undefined if the image cannot be read (e.g. CORS).
 */
export async function extractDominantColor(src: string): Promise<string | undefined> {
  const safe = sanitizeImageUrl(src) || (src.startsWith('/') ? src : undefined);
  if (!safe) return undefined;

  try {
    const img = await loadImageForSampling(safe);
    const size = 48;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const HUE_BUCKETS = 18;
    const buckets = Array.from({ length: HUE_BUCKETS }, () => ({ r: 0, g: 0, b: 0, w: 0 }));
    const neutral = { r: 0, g: 0, b: 0, w: 0 };
    const all = { r: 0, g: 0, b: 0, w: 0 };

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 180) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      all.r += r;
      all.g += g;
      all.b += b;
      all.w += 1;

      const [h, s, l] = rgbToHsl(r, g, b);
      // Skip washed-out near-white and crushed near-black pixels when looking for the main color
      if (l > 0.94 || l < 0.06) continue;

      if (s < 0.14) {
        const w = 1 - Math.abs(l - 0.45) * 0.6;
        neutral.r += r * w;
        neutral.g += g * w;
        neutral.b += b * w;
        neutral.w += w;
        continue;
      }

      const midtoneBoost = Math.max(0.35, 1 - Math.abs(l - 0.5) * 1.1);
      const weight = (1 + s * s * 6) * midtoneBoost;
      const idx = Math.min(HUE_BUCKETS - 1, Math.floor(h / (360 / HUE_BUCKETS)));
      buckets[idx].r += r * weight;
      buckets[idx].g += g * weight;
      buckets[idx].b += b * weight;
      buckets[idx].w += weight;
    }

    let bestChromatic = buckets[0];
    for (const bucket of buckets) {
      if (bucket.w > bestChromatic.w) bestChromatic = bucket;
    }

    if (bestChromatic.w > 0 && bestChromatic.w >= neutral.w * 0.28) {
      return rgbToHex(
        bestChromatic.r / bestChromatic.w,
        bestChromatic.g / bestChromatic.w,
        bestChromatic.b / bestChromatic.w
      );
    }

    if (neutral.w > 0) {
      return rgbToHex(neutral.r / neutral.w, neutral.g / neutral.w, neutral.b / neutral.w);
    }

    if (all.w > 0) {
      return rgbToHex(all.r / all.w, all.g / all.w, all.b / all.w);
    }

    return undefined;
  } catch {
    return undefined;
  }
}

function shadeHex(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb;
  if (factor >= 0) {
    return rgbToHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor);
  }
  const mul = 1 + factor;
  return rgbToHex(r * mul, g * mul, b * mul);
}

/**
 * Builds a rich profile banner gradient centered on the dominant avatar color.
 */
export function buildBannerGradient(hex: string): string {
  const highlight = shadeHex(hex, 0.14);
  const deep = shadeHex(hex, -0.45);
  return `linear-gradient(135deg, ${highlight} 0%, ${hex} 48%, ${deep} 100%)`;
}

