// Mission 3, Ridge Supply: three crates for three hill huts. Drop each one
// (Space) low and slow over the smoke marker, then land back at Kestrel Field.
// Every crate aboard is weight: the Kestrel climbs better as it empties.

import * as THREE from '../../vendor/three.module.min.js';
import { Mission, chartDot } from './mission-base.js';
import { DROP_ZONES } from '../world/places.js';
import { landingScore } from '../aircraft/landing-judge.js';

export class SupplyDrop extends Mission {
  constructor(game) {
    super(game, { number: 3, title: 'Ridge Supply' });
    this.results = DROP_ZONES.map(() => null);
    this.landing = null;
  }

  start() {
    this.spawnOnStrip('kestrel', 0.7);
    this.plane.cargo = 3;
    this.game.rings.group.visible = false;
  }

  nextZone() {
    return this.results.findIndex((r) => r === null);
  }

  // Called when a crate lands: score the nearest unserved hut.
  crateLanded(pos) {
    let best = -1;
    let bestD = Infinity;
    DROP_ZONES.forEach((z, i) => {
      if (this.results[i] !== null) return;
      const d = Math.hypot(pos.x - z.x, pos.z - z.z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) return;
    if (bestD < 120) {
      this.results[best] = bestD;
      const grade = bestD < 15 ? 'BULLSEYE' : bestD < 45 ? 'ON TARGET' : 'CLOSE ENOUGH';
      this.game.hud.flash(grade, `${DROP_ZONES[best].name}: ${bestD.toFixed(0)} m from the mark`, '#7dffa0', 2.4);
    } else {
      this.game.hud.flash('CRATE LOST', `${bestD.toFixed(0)} m wide of ${DROP_ZONES[best].name}`, '#ff7a5a', 2.4);
      this.lost = (this.lost ?? 0) + 1;
    }
  }

  onDrop() {
    return this.plane.cargo > 0;
  }

  status() {
    const lines = DROP_ZONES.map((z, i) => (this.results[i] !== null ? `✓ ${z.name} (${this.results[i].toFixed(0)} m)` : `Drop on ${z.name}`));
    lines.push(`Crates aboard: ${this.plane.cargo}`);
    return lines;
  }

  target() {
    const i = this.nextZone();
    if (i >= 0 && this.plane.cargo > 0) {
      const z = DROP_ZONES[i];
      return { pos: new THREE.Vector3(z.x, this.game.heightfield.heightAt(z.x, z.z) + 10, z.z), label: z.name.toUpperCase() };
    }
    const s = this.strip('kestrel');
    return { pos: new THREE.Vector3(s.x, s.elevation, s.z), label: 'KST' };
  }

  drawOnChart(g, map) {
    DROP_ZONES.forEach((z, i) => chartDot(g, map, z.x, z.z, this.results[i] !== null ? '#7dffa0' : '#ff6a2a', 5, this.results[i] === null));
  }

  onTouchdown(t) {
    if (this.plane.cargo === 0 && t.strip && t.strip.id === 'kestrel') this.landing = t;
  }

  onStopped() {
    if (!this.landing) return;
    const hits = this.results.filter((r) => r !== null);
    const accuracy = hits.reduce((sum, d) => sum + Math.max(0, 600 - d * 8), 0);
    this.finish(hits.length === DROP_ZONES.length, hits.length === DROP_ZONES.length ? 'All huts supplied' : `${hits.length} of 3 huts supplied`, [
      ...DROP_ZONES.map((z, i) => [z.name, this.results[i] === null ? 'missed' : `${this.results[i].toFixed(0)} m`]),
      ['Touchdown', `${this.landing.fpm} ft/min`],
    ], accuracy + landingScore(this.landing));
  }
}
