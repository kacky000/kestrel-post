// Supply crates under orange chutes: released from the belly, they drift
// down with the plane's forward speed and report where they land.

import { buildCrate } from '../aircraft/plane-model.js';

export class CrateDrops {
  constructor(scene, heightfield, particles) {
    this.scene = scene;
    this.heightfield = heightfield;
    this.particles = particles;
    this.live = [];
  }

  release(plane, onLand) {
    const mesh = buildCrate();
    mesh.position.copy(plane.pos).addScaledVector(plane.up, -1.6);
    this.scene.add(mesh);
    this.live.push({ mesh, vel: plane.vel.clone(), age: 0, onLand });
  }

  update(dt) {
    for (const c of this.live) {
      c.age += dt;
      const chute = c.age > 0.8;
      c.mesh.children[1].visible = chute;
      c.vel.y -= 9.81 * dt;
      const drag = chute ? 0.9 : 0.05;
      c.vel.x -= c.vel.x * drag * dt;
      c.vel.z -= c.vel.z * drag * dt;
      if (chute) c.vel.y = Math.max(c.vel.y, -7);
      c.mesh.position.addScaledVector(c.vel, dt);
      const ground = this.heightfield.surfaceAt(c.mesh.position.x, c.mesh.position.z);
      if (c.mesh.position.y < ground + 0.5) {
        c.mesh.position.y = ground + 0.5;
        c.done = true;
        c.mesh.children[1].visible = false;
        this.particles.burst(c.mesh.position, ground <= 0 ? 'splash' : 'dust');
        c.onLand(c.mesh.position.clone());
      }
    }
    this.live = this.live.filter((c) => !c.done);
  }

  clear() {
    this.live.forEach((c) => this.scene.remove(c.mesh));
    this.live = [];
  }
}
