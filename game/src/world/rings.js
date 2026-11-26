// Gate rings for the valley course and the smoke markers over the drop zones.

import * as THREE from '../../vendor/three.module.min.js';
import { RING_COURSE, DROP_ZONES } from './places.js';

export const RING_RADIUS = 24;

export function ringPositions(heightfield) {
  return RING_COURSE.map(([x, z]) => {
    let top = 0;
    for (let a = 0; a < 6.28; a += 0.8) {
      top = Math.max(top, heightfield.surfaceAt(x + Math.cos(a) * 120, z + Math.sin(a) * 120));
    }
    return new THREE.Vector3(x, Math.max(top, heightfield.surfaceAt(x, z)) + 75, z);
  });
}

export class RingCourse {
  constructor(heightfield) {
    this.points = ringPositions(heightfield);
    this.group = new THREE.Group();
    this.meshes = this.points.map((p, i) => {
      const next = this.points[Math.min(i + 1, this.points.length - 1)];
      const prev = this.points[Math.max(i - 1, 0)];
      const dir = new THREE.Vector3().subVectors(next, prev).setY(0).normalize();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(RING_RADIUS, 2.2, 10, 40),
        new THREE.MeshBasicMaterial({ color: '#ffb321', transparent: true, opacity: 0.95 }),
      );
      ring.position.copy(p);
      ring.lookAt(p.clone().add(dir));
      ring.userData.normal = dir;
      const glow = new THREE.Mesh(
        new THREE.TorusGeometry(RING_RADIUS, 4.5, 8, 40),
        new THREE.MeshBasicMaterial({ color: '#fff1a8', transparent: true, opacity: 0.18, depthWrite: false }),
      );
      ring.add(glow);
      this.group.add(ring);
      return ring;
    });
    this.reset();
  }

  reset() {
    this.next = 0;
    this.paint();
  }

  paint() {
    this.meshes.forEach((m, i) => {
      m.visible = i >= this.next - 1;
      const col = i < this.next ? '#5df58a' : i === this.next ? '#ffb321' : '#ffe39a';
      m.material.color.set(col);
      m.material.opacity = i === this.next ? 0.98 : i < this.next ? 0.35 : 0.6;
      m.scale.setScalar(i === this.next ? 1 : 0.92);
    });
  }

  // True when the segment from a to b passes through the next ring.
  check(a, b) {
    if (this.next >= this.points.length) return false;
    const p = this.points[this.next];
    const n = this.meshes[this.next].userData.normal;
    const da = a.clone().sub(p).dot(n);
    const db = b.clone().sub(p).dot(n);
    if (da > 0 || db < 0) return false;
    const t = da / (da - db);
    const hit = a.clone().lerp(b, t);
    if (hit.distanceTo(p) > RING_RADIUS + 1.5) return false;
    this.next += 1;
    this.paint();
    return true;
  }

  spin(time) {
    this.meshes.forEach((m, i) => {
      if (i === this.next) m.children[0].material.opacity = 0.18 + 0.14 * Math.sin(time * 5);
    });
  }

  get done() {
    return this.next >= this.points.length;
  }
}

export function buildDropMarkers(heightfield) {
  const group = new THREE.Group();
  const markers = DROP_ZONES.map((zone) => {
    const y = heightfield.heightAt(zone.x, zone.z);
    const m = new THREE.Group();
    m.position.set(zone.x, y + 0.5, zone.z);
    const cross = new THREE.Mesh(new THREE.RingGeometry(14, 20, 32), new THREE.MeshBasicMaterial({ color: '#ff5a1f', side: THREE.DoubleSide }));
    cross.rotation.x = -Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CircleGeometry(5, 20), new THREE.MeshBasicMaterial({ color: '#fff2e0', side: THREE.DoubleSide }));
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.1;
    const plume = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 14, 140, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ff7a3a', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
    );
    plume.position.y = 70;
    m.add(cross, inner, plume);
    m.userData.zone = zone;
    group.add(m);
    return m;
  });
  return { group, markers };
}
