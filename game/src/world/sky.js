// Late-afternoon sky dome, sun, haze and drifting cumulus.

import * as THREE from '../../vendor/three.module.min.js';
import { makeRng } from './noise.js';

export const SKY = {
  zenith: new THREE.Color('#3f74b8'),
  horizon: new THREE.Color('#d8e6ee'),
  sunDir: new THREE.Vector3(-0.55, 0.42, -0.72).normalize(),
};

export function buildSkyDome() {
  const geo = new THREE.SphereGeometry(30000, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: SKY.zenith },
      horizon: { value: SKY.horizon },
      sunDir: { value: SKY.sunDir },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        float up = clamp(vDir.y, -0.1, 1.0);
        vec3 col = mix(horizon, zenith, pow(max(up, 0.0), 0.55));
        float sun = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.86, 0.6) * pow(sun, 12.0) * 0.45;
        col += vec3(1.0, 0.95, 0.85) * pow(sun, 600.0) * 1.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.renderOrder = -1;
  return dome;
}

export function addLights(scene) {
  const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
  sun.position.copy(SKY.sunDir).multiplyScalar(1000);
  const fill = new THREE.HemisphereLight('#cfe4ff', '#5b6b3a', 1.1);
  scene.add(sun, fill);
  scene.fog = new THREE.Fog(SKY.horizon.clone(), 1800, 15000);
  return { sun, fill };
}

function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.55, 'rgba(250,250,252,0.6)');
  grad.addColorStop(1, 'rgba(240,244,250,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildClouds() {
  const rng = makeRng(9);
  const tex = puffTexture();
  const group = new THREE.Group();
  for (let n = 0; n < 46; n++) {
    const cx = (rng() - 0.5) * 16000;
    const cz = (rng() - 0.5) * 16000;
    const cy = 1250 + rng() * 500;
    const puffs = 5 + Math.floor(rng() * 5);
    for (let p = 0; p < puffs; p++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false });
      const s = new THREE.Sprite(mat);
      const size = 260 + rng() * 260;
      s.scale.set(size * 1.6, size, 1);
      s.position.set(cx + (rng() - 0.5) * 520, cy + (rng() - 0.5) * 90, cz + (rng() - 0.5) * 300);
      group.add(s);
    }
  }
  return group;
}
