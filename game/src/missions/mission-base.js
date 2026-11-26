// Shared mission plumbing: timer, spawn, objective arrow, result card.

import { AIRSTRIPS } from '../world/places.js';

export class Mission {
  constructor(game, spec) {
    this.game = game;
    this.number = spec.number;
    this.title = spec.title;
    this.elapsed = 0;
    this.over = false;
  }

  get plane() {
    return this.game.plane;
  }

  strip(id) {
    return AIRSTRIPS.find((s) => s.id === id);
  }

  spawnOnStrip(id, fuel = 1) {
    const s = this.strip(id);
    const back = s.length / 2 - 40;
    this.plane.placeOnGround(s.x - s.forward.x * back, s.elevation, s.z - s.forward.z * back, s.heading);
    this.plane.fuel *= fuel;
  }

  update(dt) {
    if (!this.over) this.elapsed += dt;
  }

  status() {
    return [];
  }

  target() {
    return null;
  }

  drawOnChart() {}

  onTouchdown() {}

  onStopped() {}

  onDrop() {
    return false;
  }

  finish(success, headline, rows, score) {
    if (this.over) return;
    this.over = true;
    this.game.finishMission({ success, headline, rows, score, title: this.title, time: this.elapsed });
  }
}

export function chartDot(g, map, x, z, color, r = 4, ring = false) {
  const [px, py] = map.toChart(x, z);
  g.beginPath();
  g.arc(px, py, r, 0, Math.PI * 2);
  if (ring) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.stroke();
  } else {
    g.fillStyle = color;
    g.fill();
  }
}
