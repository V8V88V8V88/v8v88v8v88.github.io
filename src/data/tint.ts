import path from 'node:path';
import sharp from 'sharp';

type Rgb = [number, number, number];

const cache = new Map<string, Promise<string>>();
const HEIGHT = 64;
const SIGMA = HEIGHT * 0.095;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lum = ([r, g, b]: Rgb) => 0.3 * r + 0.59 * g + 0.11 * b;

function hexToRgb(hex: string): Rgb {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
}

function saturate([r, g, b]: Rgb, s: number): Rgb {
  const grey = 0.213 * r + 0.715 * g + 0.072 * b;
  return [r, g, b].map(v => clamp(grey + (v - grey) * s)) as Rgb;
}

function blendColor(source: Rgb, backdrop: Rgb): Rgb {
  const target = lum(backdrop);
  const shift = target - lum(source);
  const moved = source.map(v => v + shift) as Rgb;
  const min = Math.min(...moved);
  const max = Math.max(...moved);
  return moved.map(v => {
    let c = v;
    if (min < 0) c = target + ((c - target) * target) / (target - min);
    if (max > 1) c = target + ((c - target) * (1 - target)) / (max - target);
    return clamp(c);
  }) as Rgb;
}

async function bake(src: string, shade: (pixel: Rgb) => Rgb): Promise<string> {
  const { data, info } = await sharp(path.join(process.cwd(), 'public', src))
    .resize({ height: HEIGHT })
    .removeAlpha()
    .toColourspace('srgb')
    .blur(SIGMA)
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const out = shade([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(out[c] * 255);
  }
  const webp = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
    .webp({ quality: 95, smartSubsample: true })
    .toBuffer();
  return `url(data:image/webp;base64,${webp.toString('base64')})`;
}

async function compute(src: string, lightBase: string): Promise<string> {
  const base = hexToRgb(lightBase);
  const [dark, light] = await Promise.all([
    bake(src, pixel => saturate(pixel, 1.9).map(v => v * 0.28) as Rgb),
    bake(src, pixel => blendColor(saturate(pixel, 2.2), base).map((v, i) => base[i] + (v - base[i]) * 0.7) as Rgb),
  ]);
  return `--tint-dark: ${dark}; --tint-light: ${light}`;
}

export function tintVars(src: string, lightBase: string): Promise<string> {
  const key = `${src}|${lightBase}`;
  if (!cache.has(key)) cache.set(key, compute(src, lightBase));
  return cache.get(key)!;
}
