// The game: owns the scene, the Kestrel, the current mission and the
// flying / paused / crashed / debrief states, and runs one frame at a time.

import * as THREE from '../vendor/three.module.min.js';
import { Heightfield } from './world/heightfield.js';
import { buildTerrain, buildSea, buildForests } from './world/terrain-mesh.js';
import { buildSkyDome, buildClouds, addLights } from './world/sky.js';
import { buildAirfields, updateSlopeLights, setLampGlow } from './world/airfields.js';
import { RingCourse, buildDropMarkers } from './world/rings.js';
import { buildPlane, animatePlane } from './aircraft/plane-model.js';
import { Plane } from './aircraft/flight-model.js';
import { judgeTouchdown, touchdownLabel } from './aircraft/landing-judge.js';
import { CameraRig } from './view/camera-rig.js';
import { Controls } from './input/controls.js';
import { Hud } from './hud/hud.js';
import { Particles } from './fx/particles.js';
import { CrateDrops } from './fx/crates.js';
import { EngineSound } from './audio/engine-sound.js';
import { Screens } from './ui/screens.js';
import { RingRun } from './missions/ring-run.js';
import { MailRun } from './missions/mail-run.js';
import { SupplyDrop } from './missions/supply-drop.js';
import { FreeFlight } from './missions/free-flight.js';
import { StormMedevac } from './missions/storm-medevac.js';
import { Weather } from './world/weather.js';

const MISSION_TYPES = { rings: RingRun, mail: MailRun, drop: SupplyDrop, free: FreeFlight, storm: StormMedevac };
const STEP = 1 / 120;

export class Game {
  constructor(canvas, hudCanvas, root) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, 16 / 9, 0.5, 40000);

    this.heightfield = new Heightfield();
    this.clouds = buildClouds();
    this.scene.add(buildSkyDome(), buildSea(), buildTerrain(this.heightfield), buildForests(this.heightfield), this.clouds);
    this.lights = addLights(this.scene);
    this.weather = new Weather(this.scene, this.lights, null, this.clouds);
    const fields = buildAirfields(this.heightfield);
    this.scene.add(fields.group);
    this.slopeLights = fields.lights;
    this.rings = new RingCourse(this.heightfield);
    this.scene.add(this.rings.group);
    this.drops = buildDropMarkers(this.heightfield);
    this.scene.add(this.drops.group);

    this.plane = new Plane();
    this.model = buildPlane();
    this.scene.add(this.model);
    this.rig = new CameraRig(this.camera);
    this.controls = new Controls(canvas);
    this.hud = new Hud(hudCanvas, this.heightfield);
    this.particles = new Particles(this.scene);
    this.crates = new CrateDrops(this.scene, this.heightfield, this.particles);
    this.audio = new EngineSound();
    this.screens = new Screens(root, (key) => this.startMission(key));
    this.state = 'title';
    this.time = 0;
    this.airTime = 0;
    this.mission = null;
    window.addEventListener('keydown', (e) => this.onKey(e.code));
    window.addEventListener('mousedown', () => this.audio.wake());

    // The title screen flies a demo orbit behind the mission board.
    this.plane.placeInAir(-1700, 260, 2600, 0, 48, 2, 0);
    this.rig.snap(this.plane);
  }

  onKey(code) {
    this.audio.wake();
    if (this.screens.key(code)) return;
    if (this.state === 'flying' || this.state === 'paused') {
      if (code === 'Escape' || code === 'KeyP') this.togglePause();
    }
    if (code === 'KeyM') this.audio.toggleMute();
  }

  togglePause() {
    this.state = this.state === 'paused' ? 'flying' : 'paused';
    this.screens.showPause(this.state === 'paused');
  }

  startMission(key) {
    this.screens.hideAll();
    this.crates.clear();
    this.plane = new Plane();
    this.missionKey = key;
    this.mission = new MISSION_TYPES[key](this);
    this.weather.apply(this.mission.weather ?? 'clear');
    setLampGlow(this.mission.weather === 'storm' ? 0.95 : 0.22);
    this.mission.start();
    this.drops.group.visible = key === 'drop';
    this.model.visible = true;
    this.model.rotation.set(0, 0, 0);
    this.airTime = this.plane.onGround ? 0 : 5;
    this.state = 'flying';
    this.rig.snap(this.plane);
    this.hud.flash(this.mission.title.toUpperCase(), this.mission.status()[0], '#ffcf7a', 3);
  }

  finishMission(result) {
    this.state = 'done';
    setTimeout(() => {
      if (this.state === 'done') {
        this.state = 'debrief';
        this.screens.showDebrief(this.missionKey, result);
      }
    }, 1400);
  }

  crash(reason) {
    if (this.state !== 'flying') return;
    this.state = 'crashed';
    this.crashReason = reason;
    this.particles.burst(this.plane.pos, this.plane.pos.y < 3 ? 'splash' : 'crash');
    this.audio.thump(1);
    this.hud.flash('CRASHED', reason, '#ff6a4a', 3);
    this.plane.vel.set(0, 0, 0);
    this.model.rotation.z += 0.6;
    this.model.rotation.x -= 0.3;
    const time = this.mission ? this.mission.elapsed : 0;
    setTimeout(() => {
      if (this.state !== 'crashed') return;
      this.state = 'debrief';
      this.screens.showDebrief(this.missionKey, {
        success: false,
        title: this.mission.title,
        headline: 'Crashed',
        rows: [
          ['Cause', reason],
          ['Flight time', `${Math.round(time)} s`],
          ['Last airspeed', `${Math.round(this.lastSpeed * 1.944)} kt`],
          ['Advice', reason.includes('ft/min') ? 'Flare earlier: ease back as the runway fills the view' : 'Watch the attitude and the altitude tape'],
        ],
        score: 0,
      });
    }, 2600);
  }

  handleInput(dt) {
    const c = this.controls;
    const p = this.plane;
    p.throttle = Math.min(1, Math.max(0, p.throttle + c.throttleDelta(dt)));
    if (c.tap('KeyG')) p.flaps = p.flaps >= 1 ? 0 : p.flaps + 0.5;
    p.brakes = c.down('KeyB');
    if (c.tap('KeyC')) this.rig.toggle();
    if (c.tap('Space') && this.mission && this.mission.onDrop()) {
      p.cargo -= 1;
      this.crates.release(p, (pos) => this.mission.crateLanded(pos));
    }
    return c.axes();
  }

  stepFlight(dt, input) {
    const p = this.plane;
    let steps = Math.ceil(dt / STEP);
    const h = dt / steps;
    while (steps-- > 0) {
      const ground = this.heightfield.surfaceAt(p.pos.x, p.pos.z);
      const ev = p.step(h, input, ground, this.weather.wind);
      if (!p.onGround) this.airTime += h;
      if (ev && ev.event === 'touchdown') {
        if (this.airTime > 0.8) this.touchdown(ev);
        this.airTime = 0;
        if (this.state !== 'flying') return;
      }
      // Anything other than the wheels meeting rising ground is a crash.
      if (!p.onGround) {
        const nose = p.pos.clone().addScaledVector(p.forward, 4.5);
        const wing = p.pos.clone().addScaledVector(p.up, 1.5);
        const tipL = wing.clone().addScaledVector(p.right, -6.5);
        const tipR = wing.clone().addScaledVector(p.right, 6.5);
        for (const pt of [nose, tipL, tipR]) {
          if (pt.y < this.heightfield.surfaceAt(pt.x, pt.z) + 0.2) {
            this.crash(pt === nose ? 'Flew into the terrain' : 'Wingtip caught the ground');
            return;
          }
        }
      }
      if (p.damage >= 100) {
        this.crash('Airframe overstressed');
        return;
      }
    }
  }

  touchdown(ev) {
    const t = judgeTouchdown(ev, this.plane, this.heightfield);
    if (t.kind === 'crash') {
      this.crash(t.reason);
      return;
    }
    this.plane.damage = Math.min(100, this.plane.damage + t.damage);
    const label = touchdownLabel(t);
    this.hud.flash(label.text, label.sub, t.kind === 'hard' ? '#ff9a5a' : '#7dffa0', 2.6);
    this.audio.thump(Math.min(1, ev.sink / 6));
    this.particles.burst(this.plane.pos.clone().setY(this.plane.pos.y - 1.5), 'dust');
    if (this.mission) this.mission.onTouchdown(t);
  }

  update(dt) {
    this.time += dt;
    const p = this.plane;
    if (this.state === 'flying') {
      const input = this.handleInput(dt);
      this.stepFlight(dt, input);
      if (this.mission) {
        this.mission.update(dt);
        if (p.onGround && p.speed < 1.2) this.mission.onStopped();
      }
      this.lastSpeed = p.speed;
      if (p.damage > 30 && Math.random() < dt * 20) {
        this.particles.emit(p.pos.clone().addScaledVector(p.forward, -2), p.vel.clone().multiplyScalar(0.2), '#4a4642', 1.5, 2.5, 4);
      }
      this.crates.update(dt);
    } else if (this.state === 'title') {
      // Demo orbit: a gentle left turn over the bay.
      p.placeInAir(-1700 + Math.sin(this.time * 0.08) * 1400, 300, 1500 + Math.cos(this.time * 0.08) * 1400, 90 - (this.time * 0.08 * 180) / Math.PI, 48, 2, -18);
    } else if (this.state === 'done') {
      this.stepFlight(dt, { pitch: 0, roll: 0, yaw: 0 });
    }
    this.controls.endFrame();
    this.particles.update(dt);
    this.weather.update(dt);
    this.syncView(dt);
  }

  // Moves the aircraft model, lights and camera to match the simulation.
  syncView(dt) {
    const p = this.plane;
    this.rings.spin(this.time);
    updateSlopeLights(this.slopeLights, p);
    this.model.position.copy(p.pos);
    if (this.state !== 'crashed') this.model.quaternion.copy(p.quat);
    animatePlane(this.model, p, this.time);
    this.model.visible = this.rig.mode === 'chase' || this.state === 'title';
    this.rig.update(p, dt, this.heightfield);
    this.weather.follow(this.camera);
    this.audio.update(p, this.state === 'flying');
  }

  render() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w === 0 || h === 0) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    if (this.size !== `${w}x${h}`) {
      this.size = `${w}x${h}`;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.hud.resize(w, h, dpr);
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    const flying = this.state !== 'title' && this.state !== 'debrief';
    this.hud.visible = flying;
    this.hud.draw({
      plane: this.plane,
      camera: this.camera,
      mission: this.mission,
      ground: this.heightfield.surfaceAt(this.plane.pos.x, this.plane.pos.z),
      cockpit: this.rig.mode === 'cockpit',
      wind: this.weather.report(),
    });
  }
}
