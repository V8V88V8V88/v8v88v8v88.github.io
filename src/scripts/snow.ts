const SVG = 'http://www.w3.org/2000/svg';
const STEP = 6;
const BUILD_TIME = 17;
const LINGER = 9000;
const MELT_TIME = 5;
const DRAW_EVERY = 45;
const BRUSH = 15;
const MAX_SLOPE = 5;
const REFILL_TIME = 14;
const MAX_CLUMPS = 40;

const targets = [
  { selector: 'header', depth: 7, crest: 9, catches: 0.75, beside: false },
  { selector: 'main > .about, main > .projects, main > .posts', depth: 15, crest: 28, catches: 0.5, beside: false },
  { selector: '.shelf-track > .pcard', depth: 6, crest: 7, catches: 0.4, beside: true },
  { selector: '.lrow', depth: 7, crest: 11, catches: 0.4, beside: false },
  { selector: '.footer-glass', depth: 15, crest: 32, catches: 0.7, beside: false },
];

type Flake = { el: HTMLElement; x: number; y: number; vx: number; vy: number; size: number; wait: number };

type Clump = { el: HTMLElement; x: number; y: number; vx: number; vy: number; life: number };

type Drift = {
  box: HTMLElement;
  svg: SVGSVGElement;
  path: SVGPathElement;
  depth: number;
  crest: number;
  catches: number;
  beside: boolean;
  left: number;
  top: number;
  width: number;
  scale: number;
  radius: number;
  seed: number;
  fallen: Float32Array;
  pushed: Float32Array;
  height: Float32Array;
};

let layer: HTMLElement | null = null;
let flakes: Flake[] = [];
let drifts: Drift[] = [];
let snowing = false;
let melting = false;
let built = 0;
let melted = 0;
let frame = 0;
let last = 0;
let lastDraw = 0;
let stale = false;
let brushed = false;
let pointer: { x: number; y: number } | null = null;
let spray: HTMLElement | null = null;
let clumps: Clump[] = [];
let meltTimer = 0;
let layerTimer = 0;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (v: number) => v * v * (3 - 2 * v);

function wave(x: number, seed: number) {
  return (
    0.5 +
    0.24 * Math.sin(x * 0.011 + seed) +
    0.16 * Math.sin(x * 0.027 + seed * 2.3) +
    0.1 * Math.sin(x * 0.061 + seed * 4.1)
  );
}

function cornerDrop(x: number, d: Drift) {
  const inset = Math.min(x, d.width - x);
  if (inset >= d.radius) return 0;
  const away = d.radius - inset;
  return d.radius - Math.sqrt(Math.max(0, d.radius * d.radius - away * away));
}

function shoulder(x: number, d: Drift) {
  const start = d.radius * 0.35;
  const inset = Math.min(x, d.width - x) - start;
  return Math.sqrt(ease(clamp(inset / (d.radius * 1.6 + d.depth), 0, 1)));
}

function measure() {
  stale = false;
  for (const d of drifts) {
    const rect = d.box.getBoundingClientRect();
    d.left = rect.left;
    d.top = rect.top;
    const width = d.box.offsetWidth;
    d.scale = rect.width / width || 1;
    if (width === d.width) continue;
    const radius = parseFloat(getComputedStyle(d.box).borderTopLeftRadius) || 0;
    const count = Math.max(2, Math.ceil(width / STEP) + 1);
    const resample = (from: Float32Array) =>
      Float32Array.from({ length: count }, (_, i) =>
        from.length ? from[Math.round((i / (count - 1)) * (from.length - 1))] : 0,
      );
    d.width = width;
    d.radius = Math.min(radius, d.box.offsetHeight / 2, width / 2);
    d.fallen = resample(d.fallen);
    d.pushed = resample(d.pushed);
    d.height = resample(d.height);
    if (d.beside) {
      d.svg.style.left = `${d.box.offsetLeft}px`;
      d.svg.style.top = `${d.box.offsetTop}px`;
    } else {
      d.svg.style.left = `${-d.box.clientLeft}px`;
      d.svg.style.top = `${-d.box.clientTop}px`;
    }
  }
}

function addDrifts() {
  let id = 0;
  for (const { selector, depth, crest, catches, beside } of targets) {
    for (const box of document.querySelectorAll<HTMLElement>(selector)) {
      const svg = document.createElementNS(SVG, 'svg');
      const path = document.createElementNS(SVG, 'path');
      const gradient = document.createElementNS(SVG, 'linearGradient');
      const gradientId = `snow-drift-${id++}`;
      gradient.id = gradientId;
      gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
      gradient.setAttribute('x2', '0');
      gradient.setAttribute('y1', String(-depth));
      gradient.setAttribute('y2', String(depth * 0.4));
      for (const offset of ['0', '1']) {
        const stop = document.createElementNS(SVG, 'stop');
        stop.setAttribute('offset', offset);
        gradient.append(stop);
      }
      path.setAttribute('fill', `url(#${gradientId})`);
      svg.setAttribute('class', 'snow-drift');
      svg.setAttribute('aria-hidden', 'true');
      svg.append(gradient, path);
      if (beside) {
        box.parentElement?.classList.add('snow-host');
        box.after(svg);
      } else {
        if (getComputedStyle(box).position === 'static') box.classList.add('snow-host');
        box.append(svg);
      }
      drifts.push({
        box, svg, path, depth, crest, catches, beside,
        left: 0, top: 0, width: 0, scale: 1, radius: 0,
        seed: Math.random() * 100,
        fallen: new Float32Array(0),
        pushed: new Float32Array(0),
        height: new Float32Array(0),
      });
    }
  }
}

function removeDrifts() {
  for (const d of drifts) d.svg.remove();
  document.querySelectorAll('.snow-host').forEach((el) => el.classList.remove('snow-host'));
  drifts = [];
  window.removeEventListener('scroll', markStale, true);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('pointermove', onPointer);
  document.documentElement.removeEventListener('pointerleave', forgetPointer);
  pointer = null;
}

function resting(d: Drift, i: number) {
  const x = Math.min(i * STEP, d.width);
  const full = d.depth * (0.35 + 0.65 * wave(x, d.seed));
  return Math.min(full * 1.2, full * built + d.fallen[i]) * shoulder(x, d);
}

function settle(d: Drift, blend: number) {
  const left = 1 - ease(clamp(melted, 0, 1));
  for (let i = 0; i < d.height.length; i++) {
    const roof = d.crest * shoulder(Math.min(i * STEP, d.width), d);
    const goal = clamp(resting(d, i) + d.pushed[i], 0, roof) * left;
    d.height[i] += (goal - d.height[i]) * blend;
  }
}

function toss(x: number, y: number, vx: number) {
  if (clumps.length >= MAX_CLUMPS) return;
  if (!spray) {
    spray = document.createElement('div');
    spray.className = 'santa-snow';
    spray.setAttribute('aria-hidden', 'true');
    document.body.append(spray);
  }
  const el = document.createElement('i');
  const size = 2 + Math.random() * 3.5;
  el.style.width = el.style.height = `${size}px`;
  spray.append(el);
  clumps.push({
    el, x, y,
    vx: vx * (0.4 + Math.random() * 0.8) + Math.random() * 60 - 30,
    vy: -50 - Math.random() * 110,
    life: 0.9,
  });
}

function flyClumps(dt: number) {
  clumps = clumps.filter((c) => {
    c.life -= dt;
    if (c.life <= 0) {
      c.el.remove();
      return false;
    }
    c.vy += 520 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.el.style.opacity = String(Math.min(1, c.life * 2.5));
    c.el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
    return true;
  });
  if (!clumps.length && spray) {
    spray.remove();
    spray = null;
  }
}

function pile(d: Drift, x: number, amount: number) {
  const reach = 12;
  const first = Math.max(0, Math.floor((x - reach * 2.5) / STEP));
  const final = Math.min(d.height.length - 1, Math.ceil((x + reach * 2.5) / STEP));
  let total = 0;
  for (let i = first; i <= final; i++) total += Math.exp(-(((i * STEP - x) / reach) ** 2));
  if (!total) return amount;
  let spilled = 0;
  for (let i = first; i <= final; i++) {
    const roof = d.crest * shoulder(Math.min(i * STEP, d.width), d);
    const next = d.height[i] + (amount * Math.exp(-(((i * STEP - x) / reach) ** 2))) / total;
    d.height[i] = Math.min(next, Math.max(roof, d.height[i]));
    spilled += next - d.height[i];
  }
  return spilled;
}

function plow(d: Drift, from: number, to: number, speed: number) {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const first = Math.max(0, Math.ceil((low - BRUSH) / STEP));
  const final = Math.min(d.height.length - 1, Math.floor((high + BRUSH) / STEP));
  let taken = 0;
  for (let i = first; i <= final; i++) {
    const x = i * STEP;
    const away = Math.max(low - x, x - high, 0) / BRUSH;
    const lift = d.height[i] * 0.85 * (1 - away * away);
    d.height[i] -= lift;
    taken += lift;
  }
  if (taken < 0.3) return;
  const heading = Math.abs(to - from) < 0.5 ? 0 : Math.sign(to - from);
  const ahead = BRUSH + 10;
  const spilled = heading
    ? pile(d, to + heading * ahead, taken)
    : pile(d, to - ahead, taken / 2) + pile(d, to + ahead, taken / 2);

  const start = Math.max(1, first - 12);
  const end = Math.min(d.height.length - 1, final + 12);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = start; i <= end; i++) {
      const slope = d.height[i] - d.height[i - 1];
      const extra = (Math.abs(slope) - MAX_SLOPE) / 2;
      if (extra <= 0) continue;
      d.height[i] -= Math.sign(slope) * extra;
      d.height[i - 1] += Math.sign(slope) * extra;
    }
  }
  for (let i = Math.max(0, start - 1); i <= end; i++) d.pushed[i] = d.height[i] - resting(d, i);

  const chunks = Math.min(5, Math.round(spilled / 4 + (Math.random() * taken) / 14));
  for (let n = 0; n < chunks; n++) {
    const x = clamp(to + heading * BRUSH, 0, d.width);
    toss(d.left + x * d.scale, d.top - 4 - Math.random() * d.depth * 0.6, clamp(speed, -260, 260));
  }
  brushed = true;
}

function onPointer(event: PointerEvent) {
  const now = { x: event.clientX, y: event.clientY };
  const before = pointer ?? now;
  pointer = now;
  if (melting) return;
  if (stale) measure();
  const dx = now.x - before.x;
  const dy = now.y - before.y;
  for (const d of drifts) {
    const roof = d.top - d.crest - 4;
    const floor = d.top + 8;
    let enter = 0;
    let leave = 1;
    if (dy) {
      const a = (roof - before.y) / dy;
      const b = (floor - before.y) / dy;
      enter = Math.max(0, Math.min(a, b));
      leave = Math.min(1, Math.max(a, b));
    } else if (now.y < roof || now.y > floor) continue;
    if (enter > leave) continue;
    const from = (before.x + dx * enter - d.left) / d.scale;
    const to = (before.x + dx * leave - d.left) / d.scale;
    if (Math.max(from, to) < -BRUSH || Math.min(from, to) > d.width + BRUSH) continue;
    plow(d, clamp(from, 0, d.width), clamp(to, 0, d.width), dx * 14);
  }
  if (brushed) run();
}

function forgetPointer() {
  pointer = null;
}

function draw(d: Drift) {
  const top: [number, number][] = [];
  const bottom: [number, number][] = [];
  const start = d.radius * 0.35;
  let deepest = 0;
  for (let i = 0; i < d.height.length; i++) {
    const x = clamp(i * STEP, start, d.width - start);
    const edge = cornerDrop(x, d);
    const h = d.height[i];
    deepest = Math.max(deepest, h);
    top.push([x, edge - h]);
    bottom.push([x, edge + Math.min(1, h) + Math.min(h, d.depth) * 0.4 * wave(x * 2.4, d.seed + 9)]);
  }
  if (deepest < 0.15) {
    d.path.removeAttribute('d');
    return;
  }
  const curve = (points: [number, number][]) => {
    let out = '';
    for (let i = 1; i < points.length; i++) {
      const [px, py] = points[i - 1];
      const [x, y] = points[i];
      out += `Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + x) / 2).toFixed(1)} ${((py + y) / 2).toFixed(1)}`;
    }
    const [ex, ey] = points[points.length - 1];
    return `${out}L${ex.toFixed(1)} ${ey.toFixed(1)}`;
  };
  bottom.reverse();
  d.path.setAttribute(
    'd',
    `M${top[0][0].toFixed(1)} ${top[0][1].toFixed(1)}${curve(top)}L${bottom[0][0].toFixed(1)} ${bottom[0][1].toFixed(1)}${curve(bottom)}Z`,
  );
}

function land(d: Drift, x: number, size: number) {
  const reach = 9 + size * 2.5;
  const first = Math.max(0, Math.floor((x - reach * 2) / STEP));
  const final = Math.min(d.fallen.length - 1, Math.ceil((x + reach * 2) / STEP));
  for (let i = first; i <= final; i++) {
    const away = (i * STEP - x) / reach;
    d.fallen[i] += d.depth * 0.03 * size * Math.exp(-away * away);
  }
}

function launch(f: Flake) {
  f.x = Math.random() * window.innerWidth;
  f.y = -12;
  const seconds = 11 - f.size + Math.random() * 3;
  f.vy = (window.innerHeight + 24) / seconds;
  f.vx = (Math.random() * 120 - 60) / seconds;
}

function fall(f: Flake, dt: number) {
  if (f.wait > 0) {
    f.wait -= dt;
    return;
  }
  const before = f.y;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  const cx = f.x + f.size / 2;
  for (const d of drifts) {
    const x = (cx - d.left) / d.scale;
    if (x < d.radius * 0.5 || x > d.width - d.radius * 0.5) continue;
    const surface = d.top + cornerDrop(x, d) - d.height[Math.round(x / STEP)] - f.size * 0.5;
    if (before >= surface || f.y < surface) continue;
    if (Math.random() > d.catches) continue;
    land(d, x, f.size);
    launch(f);
    break;
  }
  if (f.y > window.innerHeight + 12) launch(f);
  f.el.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0)`;
}

function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (stale) measure();
  if (snowing) built = Math.min(1, built + dt / BUILD_TIME);
  if (melting) melted += dt / MELT_TIME;
  if (layer) for (const f of flakes) fall(f, dt);
  if (snowing) for (const d of drifts) for (let i = 0; i < d.pushed.length; i++) d.pushed[i] *= 1 - dt / REFILL_TIME;
  flyClumps(dt);
  if (brushed || now - lastDraw >= DRAW_EVERY) {
    brushed = false;
    const blend = 1 - Math.exp(-(now - lastDraw) / 220);
    lastDraw = now;
    for (const d of drifts) {
      settle(d, blend);
      if (d.top > -40 && d.top < window.innerHeight + 40) draw(d);
    }
  }
  if (melting && melted > 1.25) {
    removeDrifts();
    melting = false;
  }
  if (snowing || melting || layer || clumps.length || brushed) {
    frame = requestAnimationFrame(tick);
  } else {
    frame = 0;
    for (const d of drifts) {
      settle(d, 1);
      draw(d);
    }
  }
}

function run() {
  if (frame) return;
  last = lastDraw = performance.now();
  frame = requestAnimationFrame(tick);
}

function markStale() {
  stale = true;
}

function onResize() {
  measure();
  for (const d of drifts) {
    settle(d, 1);
    draw(d);
  }
}

function dropLayer() {
  window.clearTimeout(layerTimer);
  layer?.remove();
  layer = null;
  flakes = [];
}

export function startSnow() {
  window.clearTimeout(meltTimer);
  dropLayer();
  snowing = true;
  melting = false;
  if (melted > 0) {
    built *= 1 - ease(clamp(melted, 0, 1));
    for (const d of drifts) {
      d.fallen.fill(0);
      d.pushed.fill(0);
    }
  }
  melted = 0;
  if (!drifts.length) {
    built = 0;
    addDrifts();
    window.addEventListener('scroll', markStale, { capture: true, passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.documentElement.addEventListener('pointerleave', forgetPointer);
  }
  measure();

  layer = document.createElement('div');
  layer.className = 'santa-snow';
  layer.setAttribute('aria-hidden', 'true');
  const count = window.innerWidth < 768 ? 36 : 60;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('i');
    const size = 3 + Math.random() * 5;
    el.style.width = el.style.height = `${size}px`;
    el.style.opacity = String(0.4 + Math.random() * 0.5);
    layer.append(el);
    const flake: Flake = { el, size, x: 0, y: 0, vx: 0, vy: 0, wait: Math.random() * 7 };
    launch(flake);
    flakes.push(flake);
  }
  document.body.append(layer);
  run();
}

export function stopSnow() {
  if (!snowing) return;
  snowing = false;
  layer?.classList.add('is-ending');
  layerTimer = window.setTimeout(dropLayer, 1200);
  meltTimer = window.setTimeout(() => {
    melting = true;
    markStale();
    run();
  }, LINGER);
}
