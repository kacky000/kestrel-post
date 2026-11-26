// Flight physics for the Kestrel: lift with stall, induced drag, flaps,
// propeller thrust, weathervane stability and a wheeled ground roll.

import * as THREE from '../../vendor/three.module.min.js';

export const AIRFRAME = {
  mass: 1050, // kg, empty plus pilot
  cargoMass: 120, // kg per crate
  wingArea: 16.5,
  thrust: 4200, // N at full throttle
  cl0: 0.32,
  clSlope: 5.2, // per radian
  stallAlpha: 0.27, // rad, about 15.5 degrees
  cd0: 0.052,
  induced: 0.055,
  flapLift: 0.45,
  flapDrag: 0.035,
  gearHeight: 1.6,
  vne: 92, // m/s, never exceed
  fuelCapacity: 140, // litres
};

const RHO = 1.2;
const G = 9.81;
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const NO_WIND = new THREE.Vector3();

export class Plane {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.quat = new THREE.Quaternion();
    this.rates = new THREE.Vector3(); // body pitch, yaw, roll rates (rad/s)
    this.throttle = 0;
    this.rpm = 0;
    this.flaps = 0;
    this.brakes = false;
    this.fuel = AIRFRAME.fuelCapacity;
    this.damage = 0;
    this.cargo = 0;
    this.onGround = false;
    this.stalled = false;
    this.alpha = 0;
    this.airspeed = 0;
    this.gLoad = 1;
    this.forward = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.right = new THREE.Vector3();
  }

  placeOnGround(x, y, z, headingDeg) {
    this.pos.set(x, y + AIRFRAME.gearHeight, z);
    this.vel.set(0, 0, 0);
    this.rates.set(0, 0, 0);
    this.setAttitude(headingDeg, 0, 0);
    this.onGround = true;
    this.throttle = 0;
    this.rpm = 0.15;
  }

  placeInAir(x, y, z, headingDeg, speed, pitchDeg = 0, rollDeg = 0) {
    this.pos.set(x, y, z);
    this.setAttitude(headingDeg, pitchDeg, rollDeg);
    this.axes();
    this.vel.copy(this.forward).multiplyScalar(speed);
    this.rates.set(0, 0, 0);
    this.onGround = false;
    this.throttle = 0.65;
    this.rpm = 0.7;
  }

  setAttitude(headingDeg, pitchDeg, rollDeg) {
    tmpE.set((pitchDeg * Math.PI) / 180, (-headingDeg * Math.PI) / 180, (-rollDeg * Math.PI) / 180, 'YXZ');
    this.quat.setFromEuler(tmpE);
    this.axes();
  }

  axes() {
    this.forward.set(0, 0, -1).applyQuaternion(this.quat);
    this.up.set(0, 1, 0).applyQuaternion(this.quat);
    this.right.set(1, 0, 0).applyQuaternion(this.quat);
  }

  get mass() {
    return AIRFRAME.mass + this.cargo * AIRFRAME.cargoMass + this.fuel * 0.72;
  }

  get speed() {
    return this.vel.length();
  }

  get headingDeg() {
    const h = (Math.atan2(this.forward.x, -this.forward.z) * 180) / Math.PI;
    return (h + 360) % 360;
  }

  get pitchDeg() {
    return (Math.asin(Math.max(-1, Math.min(1, this.forward.y))) * 180) / Math.PI;
  }

  get rollDeg() {
    tmpE.setFromQuaternion(this.quat, 'YXZ');
    return (-tmpE.z * 180) / Math.PI;
  }

  get climbRate() {
    return this.vel.y;
  }

  // One physics step. input: pitch, roll, yaw in -1..1; wind in m/s (world frame).
  step(dt, input, groundHeight, wind = NO_WIND) {
    this.axes();
    // On the wheels the tyres hold the plane; in the air it moves with the air mass.
    const air = this.onGround ? this.vel.clone().sub(wind.clone().multiplyScalar(0.5)) : this.vel.clone().sub(wind);
    const speed = air.length();
    this.airspeed = speed;
    const engineOk = this.fuel > 0 ? 1 - Math.max(0, this.damage - 40) / 120 : 0;
    this.rpm += ((this.throttle * engineOk + 0.12 * (this.fuel > 0 ? 1 : 0)) - this.rpm) * Math.min(1, dt * 1.6);

    // Airflow in the body frame.
    const vf = air.dot(this.forward);
    const vu = air.dot(this.up);
    const vr = air.dot(this.right);
    this.alpha = speed > 2 ? Math.atan2(-vu, Math.max(0.1, vf)) : 0;
    const beta = speed > 2 ? Math.atan2(vr, Math.max(0.1, vf)) : 0;

    // Lift coefficient with a soft stall beyond the critical angle.
    let cl = AIRFRAME.cl0 + AIRFRAME.clSlope * this.alpha + this.flaps * AIRFRAME.flapLift;
    const over = Math.abs(this.alpha) - AIRFRAME.stallAlpha;
    this.stalled = over > 0 && !this.onGround && speed > 8;
    if (over > 0) cl *= Math.max(0.35, 1 - over * 5);
    const q = 0.5 * RHO * speed * speed;
    const force = new THREE.Vector3();
    if (speed > 0.5) {
      const vdir = air.clone().divideScalar(speed);
      const liftDir = this.right.clone().cross(vdir).normalize();
      force.addScaledVector(liftDir, q * AIRFRAME.wingArea * cl);
      const cd = AIRFRAME.cd0 + AIRFRAME.induced * cl * cl + this.flaps * AIRFRAME.flapDrag + this.damage * 0.0003;
      force.addScaledVector(vdir, -q * AIRFRAME.wingArea * cd);
      // Side force keeps the nose and the flight path together.
      force.addScaledVector(this.right, -vr * speed * 6);
    }
    const thrust = AIRFRAME.thrust * this.rpm * Math.max(0.25, 1 - speed / 140);
    force.addScaledVector(this.forward, thrust);
    force.y -= this.mass * G;

    // Control authority grows with airspeed.
    const auth = Math.min(1.15, (speed / 38) ** 1.4);
    const target = new THREE.Vector3(
      // The tail trims the wing to a gentle 2 degrees: speed then follows throttle.
      input.pitch * 1.05 * auth - (this.alpha - 0.035) * Math.min(speed, 60) * 0.03,
      input.yaw * 0.45 * auth - beta * Math.min(speed, 60) * 0.05,
      -input.roll * 1.35 * auth,
    );
    if (this.stalled) {
      target.x -= 0.6; // the nose drops when the wing lets go
      target.z += Math.sin(performance.now() * 0.003) * 0.3;
    }
    this.rates.lerp(target, Math.min(1, dt * 3.2));

    const accel = force.divideScalar(this.mass);
    this.gLoad = accel.dot(this.up) / G + this.up.y;
    this.vel.addScaledVector(accel, dt);
    this.pos.addScaledVector(this.vel, dt);

    tmpQ.setFromAxisAngle(AXIS_X, this.rates.x * dt);
    this.quat.multiply(tmpQ);
    tmpQ.setFromAxisAngle(AXIS_Y, this.rates.y * dt);
    this.quat.multiply(tmpQ);
    tmpQ.setFromAxisAngle(AXIS_Z, this.rates.z * dt);
    this.quat.multiply(tmpQ);
    this.quat.normalize();

    this.fuel = Math.max(0, this.fuel - dt * (0.035 + 0.26 * this.throttle));
    if (speed > AIRFRAME.vne) this.damage = Math.min(100, this.damage + (speed - AIRFRAME.vne) * dt * 0.8);

    return this.groundContact(dt, input, groundHeight);
  }

  // Wheels on the ground: keep the plane level, roll, brake and steer.
  groundContact(dt, input, groundHeight) {
    const wheels = this.pos.y - AIRFRAME.gearHeight;
    // Off the ground once the wheels clear it, or the wing is already lifting.
    if (wheels > groundHeight + 0.05 || (this.onGround && this.vel.y > 0.4)) {
      const wasOnGround = this.onGround;
      this.onGround = false;
      return wasOnGround ? { event: 'liftoff' } : null;
    }
    const sink = -this.vel.y;
    const touchdown = !this.onGround;
    this.pos.y = groundHeight + AIRFRAME.gearHeight;
    tmpE.setFromQuaternion(this.quat, 'YXZ');
    const pitch = tmpE.x;
    const roll = tmpE.z;
    this.onGround = true;

    tmpE.x = Math.min(0.2, Math.max(-0.02, tmpE.x));
    tmpE.z *= 0.6;
    tmpE.y += input.yaw * dt * Math.min(1, this.speed / 8) * 0.9;
    this.quat.setFromEuler(tmpE);
    this.axes();
    this.rates.z = 0;
    this.rates.y = 0;

    const flat = new THREE.Vector3(this.forward.x, 0, this.forward.z).normalize();
    let along = this.vel.dot(flat);
    const friction = (this.brakes ? 5.5 : 0.35) * Math.sign(along);
    if (Math.abs(along) < Math.abs(friction * dt)) along = 0;
    else along -= friction * dt;
    const up = Math.max(0, this.vel.y);
    this.vel.copy(flat).multiplyScalar(along);
    this.vel.y = up;
    return touchdown ? { event: 'touchdown', sink, pitch, roll } : null;
  }
}
