/**
 * Procedural textures: every surface is generated from noise at load time, so there are no image
 * files to download. Each recipe makes a colour map plus a matching normal map (and sometimes a
 * roughness map) for physically based (PBR) materials, so light picks out bumps, grain and weave.
 */
import * as THREE from 'three';

/** Small, fast, seeded value noise with fractal octaves (fbm). Tileable when `period` is set. */
export function makeNoise(seed = 1) {
  const p = new Uint8Array(512);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [base[i], base[j]] = [base[j]!, base[i]!]; }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255]!;
  const fade = (t: number) => t * t * (3 - 2 * t);
  const hash = (x: number, y: number, period: number) => p[(p[((x % period) + period) % period & 255]! + (((y % period) + period) % period)) & 511]! / 255;
  const value = (x: number, y: number, period = 256) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = fade(x - xi), yf = fade(y - yi);
    const a = hash(xi, yi, period), b = hash(xi + 1, yi, period), c = hash(xi, yi + 1, period), d = hash(xi + 1, yi + 1, period);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const fbm = (x: number, y: number, octaves = 4, period = 256) => {
    let sum = 0, amp = 0.5, f = 1, norm = 0;
    for (let o = 0; o < octaves; o++) { sum += amp * value(x * f, y * f, period * f); norm += amp; amp *= 0.5; f *= 2; }
    return sum / norm;
  };
  return { value, fbm };
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

interface Recipe {
  size?: number;
  /** Height in 0..1 at texel (u, v) in 0..1 (tileable). */
  height: (u: number, v: number) => number;
  colour: (h: number, u: number, v: number) => RGB;
  roughness?: (h: number) => number;
  bump?: number;
  repeat?: number;
}

export interface PbrMaps { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap?: THREE.CanvasTexture }

const cache = new Map<string, PbrMaps>();

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function bake(name: string, r: Recipe): PbrMaps {
  const hit = cache.get(name);
  if (hit) return hit;
  const size = r.size ?? 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = r.height(x / size, y / size);

  const cc = canvas(size), nc = canvas(size), rc = r.roughness ? canvas(size) : null;
  const cx = cc.getContext('2d')!, nx = nc.getContext('2d')!, rx = rc?.getContext('2d');
  const col = cx.createImageData(size, size), nor = nx.createImageData(size, size), rough = rx?.createImageData(size, size);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]!;
  const bump = r.bump ?? 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const v = at(x, y);
    const [cr, cg, cb] = r.colour(v, x / size, y / size);
    col.data[i] = cr; col.data[i + 1] = cg; col.data[i + 2] = cb; col.data[i + 3] = 255;
    // Normal from the height field (central differences), packed into 0..255.
    const dx = (at(x + 1, y) - at(x - 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump;
    const len = Math.hypot(dx, dy, 1);
    nor.data[i] = ((-dx / len) * 0.5 + 0.5) * 255; nor.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255; nor.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255; nor.data[i + 3] = 255;
    if (rough && r.roughness) { const g = r.roughness(v) * 255; rough.data[i] = rough.data[i + 1] = rough.data[i + 2] = g; rough.data[i + 3] = 255; }
  }
  cx.putImageData(col, 0, 0); nx.putImageData(nor, 0, 0); if (rx && rough) rx.putImageData(rough, 0, 0);
  const wrap = (t: THREE.CanvasTexture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r.repeat ?? 1, r.repeat ?? 1); t.anisotropy = 4; return t; };
  const map = wrap(new THREE.CanvasTexture(cc)); map.colorSpace = THREE.SRGBColorSpace;
  const out: PbrMaps = { map, normalMap: wrap(new THREE.CanvasTexture(nc)), roughnessMap: rc ? wrap(new THREE.CanvasTexture(rc)) : undefined };
  cache.set(name, out);
  return out;
}

const n1 = makeNoise(3), n2 = makeNoise(11), n3 = makeNoise(27);

/** Savanna grass: two greens and dry gold patches, fine blades in the normal map. */
export const grass = () => bake('grass', {
  size: 256, repeat: 8, bump: 3,
  height: (u, v) => 0.6 * n1.fbm(u * 32, v * 32, 3, 32) + 0.4 * n2.value(u * 128, v * 128, 128),
  colour: (h, u, v) => {
    const patch = n3.fbm(u * 6, v * 6, 3, 6);
    const green = mix([62, 120, 52], [104, 158, 66], h);
    return mix(green, [176, 160, 84], Math.max(0, patch - 0.55) * 2.2);
  },
  roughness: (h) => 0.85 + h * 0.15,
});

/** Red earth (Zimbabwe's laterite soil) with pebbles. */
export const soil = () => bake('soil', {
  size: 256, repeat: 6, bump: 4,
  height: (u, v) => n1.fbm(u * 24, v * 24, 4, 24) * 0.7 + (n2.value(u * 96, v * 96, 96) > 0.82 ? 0.3 : 0),
  colour: (h) => mix([140, 74, 44], [196, 120, 72], h),
  roughness: () => 0.95,
});

/** Granite: speckled grey with dark veins, for kopjes and balancing rocks. */
export const granite = () => bake('granite', {
  size: 256, repeat: 2, bump: 5,
  height: (u, v) => n2.fbm(u * 16, v * 16, 5, 16),
  colour: (h, u, v) => {
    const speck = n3.value(u * 200, v * 200, 200);
    const base = mix([118, 112, 104], [178, 170, 158], h);
    return speck > 0.86 ? [70, 66, 62] : speck < 0.08 ? [214, 206, 192] : base;
  },
  roughness: (h) => 0.7 + h * 0.25,
});

/** Wood grain for catapult frames and the basket rim. */
export const wood = () => bake('wood', {
  size: 256, repeat: 1, bump: 2,
  height: (u, v) => 0.5 + 0.5 * Math.sin((u * 18 + n1.fbm(u * 4, v * 16, 3, 4) * 6) * Math.PI),
  colour: (h) => mix([112, 70, 38], [176, 120, 70], h),
  roughness: (h) => 0.55 + h * 0.3,
});

/** Woven reeds, like a traditional tswanda basket. */
export const weave = () => bake('weave', {
  size: 256, repeat: 3, bump: 6,
  height: (u, v) => {
    const a = Math.sin(u * Math.PI * 32), b = Math.sin(v * Math.PI * 32);
    const over = (Math.floor(u * 16) + Math.floor(v * 16)) % 2 === 0;
    return 0.5 + 0.5 * (over ? a * 0.8 : b * 0.8) * (0.8 + 0.2 * n1.value(u * 64, v * 64, 64));
  },
  colour: (h) => mix([150, 104, 46], [222, 180, 104], h),
  roughness: () => 0.8,
});

/** Brushed metal for the robot and steel beams (roughness varies along the brush direction). */
export const brushed = () => bake('brushed', {
  size: 256, repeat: 1, bump: 0.6,
  height: (u, v) => n1.value(u * 4, v * 256, 4) * 0.5 + n2.value(u * 2, v * 512, 2) * 0.5,
  colour: (h) => mix([170, 176, 184], [210, 216, 222], h),
  roughness: (h) => 0.25 + h * 0.25,
});

/** Moon dust with craters. */
export const moon = () => bake('moon', {
  size: 256, repeat: 4, bump: 6,
  height: (u, v) => {
    let h = n2.fbm(u * 12, v * 12, 5, 12) * 0.6;
    for (let k = 0; k < 9; k++) {
      const cx = n3.value(k * 7.1, 1, 64), cy = n3.value(1, k * 5.3, 64), r = 0.04 + 0.06 * n1.value(k, k, 64);
      const d = Math.hypot(((u - cx + 1.5) % 1) - 0.5, ((v - cy + 1.5) % 1) - 0.5) / r;
      if (d < 1.3) h += d < 1 ? -0.35 * (1 - d * d) : 0.2 * (1.3 - d);
    }
    return Math.min(1, Math.max(0, h + 0.3));
  },
  colour: (h) => mix([92, 94, 100], [190, 192, 196], h),
  roughness: () => 0.95,
});

/** Great Zimbabwe dry-stone wall: bricks in courses with a chevron band. */
export const drystone = () => bake('drystone', {
  size: 256, repeat: 2, bump: 6,
  height: (u, v) => {
    const row = Math.floor(v * 16), offset = (row % 2) * 0.5;
    const bx = (u * 8 + offset) % 1, by = (v * 16) % 1;
    const mortar = bx < 0.06 || by < 0.12 ? 0.15 : 0.7;
    return mortar + n2.value(u * 64, v * 64, 64) * 0.25;
  },
  colour: (h, u, v) => {
    const chevron = v > 0.62 && v < 0.75 && ((Math.floor(u * 16) + Math.floor(v * 32)) % 2 === 0);
    const base = mix([120, 104, 84], [186, 168, 140], h);
    return chevron ? mix(base, [96, 82, 66], 0.6) : base;
  },
  roughness: () => 0.9,
});

/** Bark: deep vertical fissures between raised plates, grey-brown with paler ridges. */
export const bark = () => bake('bark', {
  size: 256, repeat: 1, bump: 8,
  height: (u, v) => {
    const warp = n1.fbm(u * 3, v * 12, 3, 3) * 0.35;
    const ridge = Math.abs(Math.sin((u * 10 + warp) * Math.PI));        // vertical furrows
    const plates = n2.fbm(u * 10, v * 30, 3, 10);                       // broken into plates
    return Math.pow(ridge, 0.6) * 0.65 + plates * 0.35;
  },
  colour: (h, u, v) => {
    const base = mix([72, 58, 46], [150, 132, 112], h);
    const lichen = n3.fbm(u * 6, v * 6, 3, 6) > 0.68 ? 0.35 : 0;
    return mix(base, [168, 172, 128], lichen * h);
  },
  roughness: (h) => 0.78 + (1 - h) * 0.2,
});

/** Leaf clusters: many small overlapping leaves, so canopies read as foliage rather than blobs. */
export const leaves = () => bake('leaves', {
  size: 256, repeat: 3, bump: 9,
  height: (u, v) => {
    // Cellular-ish pattern: the distance to the nearest of a few jittered points per cell, one leaf each.
    const cells = 14;
    const cx = u * cells, cy = v * cells;
    let best = 9;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const ix = Math.floor(cx) + dx, iy = Math.floor(cy) + dy;
      const px = ix + n1.value(((ix % cells) + cells) % cells * 3.1, ((iy % cells) + cells) % cells * 1.7, 64);
      const py = iy + n2.value(((ix % cells) + cells) % cells * 1.3, ((iy % cells) + cells) % cells * 2.9, 64);
      best = Math.min(best, Math.hypot((cx - px) * 1.4, cy - py));
    }
    return Math.max(0, 1 - best * 1.25);
  },
  colour: (h, u, v) => mix([60, 86, 40], [150, 182, 96], h * 0.8 + n3.value(u * 40, v * 40, 40) * 0.2),
  roughness: (h) => 0.65 + (1 - h) * 0.3,
});
