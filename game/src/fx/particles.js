// Billboard puffs for exhaust smoke, damage smoke, dust, fire and splashes.

import * as THREE from '../../vendor/three.module.min.js';

function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class Particles {
  constructor(scene, count = 260) {
    const tex = softDot();
    this.pool = [];
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      scene.add(s);
      this.pool.push({ sprite: s, life: 0, max: 1, vel: new THREE.Vector3(), grow: 1 });
    }
    this.cursor = 0;
  }

  emit(pos, vel, color, size, life, grow = 2) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % this.pool.length;
    p.sprite.position.copy(pos);
    p.sprite.material.color.set(color);
    p.sprite.scale.setScalar(size);
    p.sprite.visible = true;
    p.vel.copy(vel);
    p.life = life;
    p.max = life;
    p.grow = grow;
    p.size = size;
  }

  burst(pos, kind) {
    const n = kind === 'crash' ? 60 : kind === 'splash' ? 40 : 14;
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).multiplyScalar(kind === 'dust' ? 6 : 18);
      const color = kind === 'splash' ? '#e8f6ff' : kind === 'dust' ? '#c9b48a' : i % 3 ? '#ff8a2a' : '#3a3632';
      this.emit(pos, v, color, kind === 'dust' ? 3 : 5, 1.4 + Math.random() * 1.6, kind === 'crash' ? 5 : 3);
    }
  }

  update(dt) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      p.vel.multiplyScalar(1 - dt * 0.8);
      p.vel.y += dt * 1.5;
      p.sprite.position.addScaledVector(p.vel, dt);
      const k = 1 - p.life / p.max;
      p.sprite.scale.setScalar(p.size * (1 + k * p.grow));
      p.sprite.material.opacity = Math.min(0.75, p.life / p.max) * 0.9;
    }
  }
}
