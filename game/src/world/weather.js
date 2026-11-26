// Weather presets: sky colours, sun, haze, light levels, wind with gusts and rain.
// Clear afternoon for most missions, a squally dusk for the storm medevac.

import * as THREE from '../../vendor/three.module.min.js';
import { SKY } from './sky.js';

export const PRESETS = {
  clear: {
    zenith: '#3f74b8',
    horizon: '#d8e6ee',
    sunDir: [-0.55, 0.42, -0.72],
    fog: [1800, 15000],
    sun: 2.4,
    fill: 1.1,
    windFrom: 250,
    windKt: 6,
    gustKt: 2,
    rain: 0,
    cloudTint: '#ffffff',
  },
  storm: {
    zenith: '#1d2236',
    horizon: '#c9704a',
    sunDir: [0.75, 0.06, 0.66],
    fog: [700, 7000],
    sun: 0.9,
    fill: 0.45,
    windFrom: 20,
    windKt: 16,
    gustKt: 9,
    rain: 1,
    cloudTint: '#7c7f96',
  },
};

export class Weather {
  constructor(scene, lights, sky, clouds) {
    this.scene = scene;
    this.lights = lights;
    this.sky = sky;
    this.clouds = clouds;
    this.wind = new THREE.Vector3();
    this.gust = 0;
    this.time = 0;
    this.rain = this.buildRain();
    scene.add(this.rain);
    this.apply('clear');
  }

  buildRain() {
    const count = 2200;
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 160;
      const y = Math.random() * 100 - 30;
      const z = (Math.random() - 0.5) * 160;
      pos.set([x, y, z, x + 0.3, y - 2.2, z], i * 6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#b9c6dc', transparent: true, opacity: 0.45 }));
    rain.frustumCulled = false;
    rain.visible = false;
    return rain;
  }

  apply(name) {
    const p = PRESETS[name];
    this.preset = p;
    this.name = name;
    SKY.zenith.set(p.zenith);
    SKY.horizon.set(p.horizon);
    SKY.sunDir.set(...p.sunDir).normalize();
    this.scene.fog.color.set(p.horizon).lerp(new THREE.Color(p.zenith), name === 'storm' ? 0.55 : 0);
    this.scene.fog.near = p.fog[0];
    this.scene.fog.far = p.fog[1];
    this.lights.sun.intensity = p.sun;
    this.lights.sun.position.copy(SKY.sunDir).multiplyScalar(1000);
    this.lights.fill.intensity = p.fill;
    this.clouds.children.forEach((c) => c.material.color.set(p.cloudTint));
    this.rain.visible = p.rain > 0;
    const r = (p.windFrom * Math.PI) / 180;
    // Wind blows from windFrom toward the opposite heading.
    this.base = new THREE.Vector3(-Math.sin(r), 0, Math.cos(r)).multiplyScalar(p.windKt / 1.944);
    this.wind.copy(this.base);
  }

  update(dt) {
    this.time += dt;
    const p = this.preset;
    const g = (Math.sin(this.time * 0.9) * 0.6 + Math.sin(this.time * 2.3 + 1) * 0.4) * (p.gustKt / 1.944);
    this.gust = g;
    this.wind.copy(this.base).multiplyScalar(1 + g / Math.max(1, this.base.length()));
  }

  // Keeps the rain box around the camera, sliding down so the streaks fall.
  follow(camera) {
    if (!this.rain.visible) return;
    this.rain.position.copy(camera.position);
    this.rain.position.y -= (this.time * 30) % 30;
  }

  // Wind for the HUD: direction it blows from, knots, gust spread.
  report() {
    return { from: this.preset.windFrom, kt: this.wind.length() * 1.944, gust: this.preset.gustKt };
  }
}
