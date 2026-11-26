// The island heightfield: a pure function of position, sampled once into a grid.
// Airstrips are flattened into the land so wheels and mesh agree.

import { fbm, ridged, smoothstep } from './noise.js';
import { AIRSTRIPS, WORLD_SIZE, headingVector } from './places.js';

export const GRID = 220;
export const CELL = WORLD_SIZE / GRID;
const HALF = WORLD_SIZE / 2;

function rawHeight(x, z) {
  const d = Math.hypot(x * 0.9, z * 1.05) / HALF;
  const island = 1 - smoothstep(0.62, 0.98, d + (fbm(x * 0.0011, z * 0.0011, 3) - 0.5) * 0.35);
  const rolling = fbm(x * 0.00055 + 3.1, z * 0.00055 - 7.4, 5);
  const crest = ridged(x * 0.00042 - 2.2, z * 0.00042 + 5.6, 5);
  // The mountains gather north and east of the island's middle.
  const massif = smoothstep(0.2, 0.75, 1 - Math.hypot((x - 400) / 3600, (z + 900) / 3000));
  let h = 12 + rolling * 150 + Math.pow(crest, 2.1) * 1250 * massif;
  h = h * island - 70 * (1 - island);
  return h;
}

function stripLocal(strip, x, z) {
  const f = headingVector(strip.heading);
  const dx = x - strip.x;
  const dz = z - strip.z;
  return { along: dx * f.x + dz * f.z, across: dx * -f.z + dz * f.x };
}

export function heightFormula(x, z) {
  let h = rawHeight(x, z);
  for (const s of AIRSTRIPS) {
    const p = stripLocal(s, x, z);
    const ox = Math.max(0, Math.abs(p.along) - (s.length / 2 + 160));
    const oz = Math.max(0, Math.abs(p.across) - 90);
    const w = 1 - smoothstep(0, 320, Math.hypot(ox, oz));
    h = h + (s.elevation - h) * w;
  }
  return h;
}

export function isOnStrip(strip, x, z, margin = 0) {
  const p = stripLocal(strip, x, z);
  return Math.abs(p.along) <= strip.length / 2 + margin && Math.abs(p.across) <= strip.width / 2 + margin;
}

export function stripOffsets(strip, x, z) {
  return stripLocal(strip, x, z);
}

export class Heightfield {
  constructor() {
    this.n = GRID + 1;
    this.data = new Float32Array(this.n * this.n);
    for (let j = 0; j < this.n; j++) {
      for (let i = 0; i < this.n; i++) {
        this.data[j * this.n + i] = heightFormula(i * CELL - HALF, j * CELL - HALF);
      }
    }
  }

  sample(i, j) {
    i = Math.min(this.n - 1, Math.max(0, i));
    j = Math.min(this.n - 1, Math.max(0, j));
    return this.data[j * this.n + i];
  }

  // Height under a point, interpolated across the same triangles the mesh draws.
  heightAt(x, z) {
    const gx = (x + HALF) / CELL;
    const gz = (z + HALF) / CELL;
    if (gx < 0 || gz < 0 || gx >= GRID || gz >= GRID) return -70;
    const i = Math.floor(gx);
    const j = Math.floor(gz);
    const fx = gx - i;
    const fz = gz - j;
    const h00 = this.sample(i, j);
    const h10 = this.sample(i + 1, j);
    const h01 = this.sample(i, j + 1);
    const h11 = this.sample(i + 1, j + 1);
    // PlaneGeometry splits each quad from (i, j+1) to (i+1, j).
    if (fx + fz <= 1) return h00 + (h10 - h00) * fx + (h01 - h00) * fz;
    return h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }

  slopeAt(x, z) {
    const e = CELL;
    const dx = this.heightAt(x + e, z) - this.heightAt(x - e, z);
    const dz = this.heightAt(x, z + e) - this.heightAt(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }

  // Ground or sea, whichever is higher, for anything that flies.
  surfaceAt(x, z) {
    return Math.max(0, this.heightAt(x, z));
  }
}
