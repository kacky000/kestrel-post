// Reads a touchdown and says what happened: greaser, firm, hard, or a crash,
// and where: on a strip's centreline, on the grass, or in the sea.

import { AIRSTRIPS } from '../world/places.js';
import { isOnStrip, stripOffsets } from '../world/heightfield.js';
import { toFpm } from '../hud/units.js';

export function stripUnder(x, z, margin = 0) {
  return AIRSTRIPS.find((s) => isOnStrip(s, x, z, margin)) ?? null;
}

export function judgeTouchdown(info, plane, heightfield) {
  const ground = heightfield.heightAt(plane.pos.x, plane.pos.z);
  const fpm = Math.round(toFpm(info.sink));
  const bank = Math.abs((info.roll * 180) / Math.PI);
  const pitch = (info.pitch * 180) / Math.PI;
  const strip = stripUnder(plane.pos.x, plane.pos.z, 4);
  const slope = heightfield.slopeAt(plane.pos.x, plane.pos.z);
  if (ground < 0.5) return { kind: 'crash', reason: 'Ditched in the sea', fpm };
  if (info.sink > 6.5) return { kind: 'crash', reason: `Hit the ground at ${fpm} ft/min`, fpm };
  if (bank > 28) return { kind: 'crash', reason: `Wingtip strike at ${Math.round(bank)}° of bank`, fpm };
  if (pitch < -12) return { kind: 'crash', reason: 'Nose-first into the ground', fpm };
  if (!strip && slope > 0.32) return { kind: 'crash', reason: 'Cartwheeled on a hillside', fpm };
  let kind = 'greaser';
  let damage = 0;
  if (info.sink > 3.4) {
    kind = 'hard';
    damage = (info.sink - 3.4) * 14;
  } else if (info.sink > 1.6) kind = 'firm';
  if (!strip) damage += 6;
  let centre = null;
  if (strip) centre = Math.abs(stripOffsets(strip, plane.pos.x, plane.pos.z).across);
  return { kind, damage, fpm, bank, strip, centre };
}

export function touchdownLabel(t) {
  const names = { greaser: 'GREASED IT', firm: 'FIRM LANDING', hard: 'HARD LANDING' };
  const where = t.strip ? `${t.strip.name}, ${t.centre.toFixed(1)} m off centreline` : 'on the grass';
  return { text: names[t.kind], sub: `${t.fpm} ft/min · ${where}` };
}

// Points for a landing: soft, level and on the centreline score best.
export function landingScore(t) {
  if (!t || t.kind === 'crash') return 0;
  const soft = Math.max(0, 400 - t.fpm * 0.6);
  const line = t.strip ? Math.max(0, 200 - t.centre * 20) : 0;
  return Math.round(soft + line);
}
