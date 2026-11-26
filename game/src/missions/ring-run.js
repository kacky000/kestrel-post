// Mission 1, Corrie Ring Run: thread nine rings up the valley against the clock
// on a part tank, then put down at Kestrel Field.

import * as THREE from '../../vendor/three.module.min.js';
import { Mission, chartDot } from './mission-base.js';
import { clock } from '../hud/units.js';
import { landingScore } from '../aircraft/landing-judge.js';

export class RingRun extends Mission {
  constructor(game) {
    super(game, { number: 1, title: 'Corrie Ring Run' });
    this.rings = game.rings;
    this.rings.reset();
    this.rings.group.visible = true;
    this.splits = [];
    this.missed = 0;
    this.landing = null;
  }

  start() {
    const first = this.rings.points[0];
    const sx = first.x - 60;
    const sz = first.z + 900;
    const heading = (Math.atan2(first.x - sx, -(first.z - sz)) * 180) / Math.PI;
    this.plane.placeInAir(sx, first.y + 10, sz, heading, 52, -1);
    this.plane.fuel *= 0.55;
  }

  update(dt) {
    super.update(dt);
    const p = this.plane;
    if (!this.prev) this.prev = p.pos.clone();
    if (this.rings.check(this.prev, p.pos)) {
      this.splits.push(this.elapsed);
      this.game.audio.chime(this.rings.next);
      const n = this.rings.next;
      const total = this.rings.points.length;
      this.game.hud.flash(`RING ${n}/${total}`, `split ${clock(this.elapsed)}`, '#7dffa0', 1.6);
      if (this.rings.done) this.game.hud.flash('COURSE CLEAR', 'Land at Kestrel Field to post your time', '#ffcf3a', 3.5);
    }
    // A ring flown past by more than 300 m counts as missed and is skipped.
    if (!this.rings.done) {
      const ring = this.rings.points[this.rings.next];
      const n = this.rings.meshes[this.rings.next].userData.normal;
      if (p.pos.clone().sub(ring).dot(n) > 300) {
        this.missed += 1;
        this.rings.next += 1;
        this.rings.paint();
        this.game.hud.flash('RING MISSED', '+10 s penalty', '#ff7a5a', 1.8);
      }
    }
    this.prev.copy(p.pos);
  }

  status() {
    const total = this.rings.points.length;
    const lines = [`Rings ${this.rings.next - this.missed}/${total}${this.missed ? `  (missed ${this.missed})` : ''}`];
    lines.push(this.rings.done ? '✓ Course flown' : 'Fly through the gold ring');
    lines.push(this.rings.done ? 'Land at Kestrel Field (KST)' : 'Then land at Kestrel Field');
    return lines;
  }

  target() {
    if (!this.rings.done) return { pos: this.rings.points[this.rings.next], label: `RING ${this.rings.next + 1}` };
    const s = this.strip('kestrel');
    return { pos: new THREE.Vector3(s.x, s.elevation, s.z), label: 'KST' };
  }

  drawOnChart(g, map) {
    this.rings.points.forEach((p, i) => chartDot(g, map, p.x, p.z, i < this.rings.next ? '#7dffa0' : '#ffcf3a', i === this.rings.next ? 5 : 3, i !== this.rings.next));
  }

  onTouchdown(t) {
    if (this.rings.done && t.strip && t.strip.id === 'kestrel') this.landing = t;
  }

  onStopped() {
    if (!this.landing) return;
    const time = this.elapsed + this.missed * 10;
    const score = Math.max(0, Math.round(3000 - time * 10)) + landingScore(this.landing);
    this.finish(true, 'Ring run complete', [
      ['Course time', clock(this.elapsed)],
      ['Missed rings', `${this.missed} (+${this.missed * 10} s)`],
      ['Touchdown', `${this.landing.fpm} ft/min`],
      ['Fuel left', `${Math.round(this.plane.fuel)} L`],
    ], score);
  }
}
