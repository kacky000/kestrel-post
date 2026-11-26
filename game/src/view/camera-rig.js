// Chase and cockpit cameras. The chase camera trails the flight path with a
// soft spring and keeps the horizon mostly level so it never fights the pilot.

import * as THREE from '../../vendor/three.module.min.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'chase';
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.upBlend = new THREE.Vector3(0, 1, 0);
    this.distance = 17;
  }

  toggle() {
    this.mode = this.mode === 'chase' ? 'cockpit' : 'chase';
  }

  snap(plane) {
    this.update(plane, 10, null, true);
  }

  update(plane, dt, heightfield, snap = false) {
    const cam = this.camera;
    if (this.mode === 'cockpit') {
      const eye = new THREE.Vector3(0, 0.95, -1.2).applyQuaternion(plane.quat).add(plane.pos);
      cam.position.copy(eye);
      cam.quaternion.copy(plane.quat);
      cam.rotateX(-0.12);
      cam.fov = 70;
      cam.updateProjectionMatrix();
      return;
    }
    const speed = plane.speed;
    const dir = speed > 6 ? plane.vel.clone().normalize().lerp(plane.forward, 0.6).normalize() : plane.forward.clone();
    const back = dir.clone().multiplyScalar(-this.distance - speed * 0.05);
    const want = plane.pos.clone().add(back).addScaledVector(plane.up, 2.2).add(new THREE.Vector3(0, 3.4, 0));
    const k = snap ? 1 : 1 - Math.exp(-dt * 5);
    this.pos.lerp(want, k);
    if (heightfield) {
      const floor = heightfield.surfaceAt(this.pos.x, this.pos.z) + 2.5;
      if (this.pos.y < floor) this.pos.y = floor;
    }
    const lookWant = plane.pos.clone().addScaledVector(dir, 30).add(new THREE.Vector3(0, 1.5, 0));
    this.look.lerp(lookWant, snap ? 1 : 1 - Math.exp(-dt * 8));
    const upWant = new THREE.Vector3(0, 1, 0).lerp(plane.up, 0.35).normalize();
    this.upBlend.lerp(upWant, snap ? 1 : 1 - Math.exp(-dt * 3));
    cam.position.copy(this.pos);
    cam.up.copy(this.upBlend);
    cam.lookAt(this.look);
    cam.fov = 62 + Math.min(10, speed * 0.08);
    cam.updateProjectionMatrix();
  }
}
