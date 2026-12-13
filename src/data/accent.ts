import path from 'node:path';
import sharp from 'sharp';

export interface Accent {
  color: string;
  x: number;
}

const cache = new Map<string, Promise<Accent | null>>();

function hsv(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max / 255 };
}

async function compute(src: string): Promise<Accent | null> {
  const { data, info } = await sharp(path.join(process.cwd(), 'public', src))
    .resize(128, 128, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bins = Array.from({ length: 24 }, () => ({ w: 0, x: 0, y: 0, px: 0 }));
  let chromatic = 0;
  for (let i = 0; i < data.length; i += 3) {
    const { h, s, v } = hsv(data[i], data[i + 1], data[i + 2]);
    if (s < 0.3 || v < 0.12) continue;
    chromatic++;
    const w = s * s * (0.3 + v);
    const bin = bins[Math.floor(h / 15) % 24];
    bin.w += w;
    bin.x += Math.cos((h * Math.PI) / 180) * w;
    bin.y += Math.sin((h * Math.PI) / 180) * w;
    bin.px += ((i / 3) % info.width) / info.width * w;
  }
  if (chromatic / (info.width * info.height) < 0.003) return null;
  const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
  const hue = ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
  return { color: `hsl(${Math.round(hue)} 65% 45%)`, x: Math.round((best.px / best.w) * 100) };
}

/** The image's dominant hue as a mid-tone colour and where it sits across the image (0-100), or null when it is mostly grey. Runs at build time only. */
export function accentOf(src: string): Promise<Accent | null> {
  if (!cache.has(src)) cache.set(src, compute(src).catch(() => null));
  return cache.get(src)!;
}

/** The accent as the custom properties the card glow reads. */
export function accentVars(accent: Accent | null): string | undefined {
  return accent ? `--accent-tint: ${accent.color}; --glow-x: ${accent.x}%` : undefined;
}
