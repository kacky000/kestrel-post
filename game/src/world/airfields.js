// Airstrips with painted markings, edge lights, approach-slope lights,
// a hangar, a windsock and the village huts around them.

import * as THREE from '../../vendor/three.module.min.js';
import { AIRSTRIPS, DROP_ZONES, headingVector } from './places.js';

function runwayTexture(strip) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#4a4c50';
  g.fillRect(0, 0, 128, 1024);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(${i % 2 ? 30 : 90},${i % 2 ? 32 : 92},${i % 2 ? 34 : 96},0.25)`;
    g.fillRect((i * 37) % 128, (i * 91) % 1024, 2, 3);
  }
  g.fillStyle = '#f3f1e8';
  for (let y = 120; y < 900; y += 46) g.fillRect(61, y, 6, 26);
  for (const y of [8, 984]) for (let x = 12; x < 116; x += 14) g.fillRect(x, y, 8, 32);
  g.font = 'bold 40px sans-serif';
  g.textAlign = 'center';
  const num = String(Math.round(strip.heading / 10) % 36 || 36).padStart(2, '0');
  const opp = String(Math.round(((strip.heading + 180) % 360) / 10) || 36).padStart(2, '0');
  g.save();
  g.translate(64, 950);
  g.fillText(num, 0, 0);
  g.restore();
  g.save();
  g.translate(64, 74);
  g.rotate(Math.PI);
  g.fillText(opp, 0, 0);
  g.restore();
  g.fillRect(4, 0, 3, 1024);
  g.fillRect(121, 0, 3, 1024);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const glowMaterials = new Map();

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// A soft halo around a lamp; one shared material per colour.
function glow(color, size) {
  if (!glowMaterials.has(color)) {
    if (!glowMaterials.tex) glowMaterials.tex = glowTexture();
    glowMaterials.set(color, new THREE.SpriteMaterial({ map: glowMaterials.tex, color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  }
  const s = new THREE.Sprite(glowMaterials.get(color));
  s.scale.setScalar(size);
  return s;
}

// Runway lights burn brighter as the light fails.
export function setLampGlow(level) {
  for (const [key, mat] of glowMaterials) if (key !== 'tex') mat.opacity = level;
}

function hangar() {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(34, 12, 26), new THREE.MeshLambertMaterial({ color: '#b8b2a4' }));
  walls.position.y = 6;
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(17.5, 17.5, 27, 16, 1, false, -Math.PI / 2, Math.PI),
    new THREE.MeshLambertMaterial({ color: '#8c3b2e' }),
  );
  roof.rotation.x = Math.PI / 2;
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(1, 1, 0.45);
  roof.position.y = 12;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.MeshLambertMaterial({ color: '#3d3a35' }));
  door.position.set(0, 5, 13.05);
  g.add(walls, roof, door);
  return g;
}

function hut(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 6), new THREE.MeshLambertMaterial({ color: '#efe6d2' }));
  body.position.y = 2.5;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 4, 4), new THREE.MeshLambertMaterial({ color }));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7;
  g.add(body, roof);
  return g;
}

function windsock() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 9, 6), new THREE.MeshLambertMaterial({ color: '#dddddd' }));
  pole.position.y = 4.5;
  const sock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.4, 5, 10, 1, true),
    new THREE.MeshLambertMaterial({ color: '#ff6a1a', side: THREE.DoubleSide }),
  );
  sock.rotation.z = Math.PI / 2 - 0.25;
  sock.position.set(2.6, 8.4, 0);
  g.add(pole, sock);
  return g;
}

export function buildAirfields(heightfield) {
  const group = new THREE.Group();
  const lights = [];
  const lampGeo = new THREE.SphereGeometry(0.7, 6, 4);
  const white = new THREE.MeshBasicMaterial({ color: '#fff6c8' });
  const green = new THREE.MeshBasicMaterial({ color: '#53ff7a' });
  const red = new THREE.MeshBasicMaterial({ color: '#ff4a3a' });

  for (const strip of AIRSTRIPS) {
    const f = headingVector(strip.heading);
    const yaw = -(strip.heading * Math.PI) / 180;
    const pad = new THREE.Group();
    pad.position.set(strip.x, strip.elevation, strip.z);
    pad.rotation.y = yaw;
    group.add(pad);

    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(strip.width + 26, strip.length + 60),
      new THREE.MeshLambertMaterial({ color: '#9fb873' }),
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = 0.08;
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(strip.width, strip.length),
      new THREE.MeshLambertMaterial({ map: runwayTexture(strip) }),
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.y = 0.16;
    pad.add(apron, runway);

    // Edge lights every 60 m, green thresholds, red ends.
    for (let a = -strip.length / 2; a <= strip.length / 2; a += 60) {
      for (const side of [-1, 1]) {
        const lamp = new THREE.Mesh(lampGeo, white);
        lamp.position.set(side * (strip.width / 2 + 2), 0.6, a);
        lamp.add(glow('#fff1c2', 7));
        pad.add(lamp);
      }
    }
    for (let x = -strip.width / 2; x <= strip.width / 2; x += 4) {
      const g1 = new THREE.Mesh(lampGeo, green);
      g1.position.set(x, 0.6, strip.length / 2 + 3);
      const r1 = new THREE.Mesh(lampGeo, red);
      r1.position.set(x, 0.6, -strip.length / 2 - 3);
      g1.add(glow('#6dff8f', 6));
      r1.add(glow('#ff5a40', 6));
      pad.add(g1, r1);
    }
    // Approach-slope lights: four lamps left of the touchdown zone.
    const papi = [];
    for (let k = 0; k < 4; k++) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), white.clone());
      lamp.position.set(-strip.width / 2 - 14 - k * 5, 1, strip.length / 2 - 150);
      pad.add(lamp);
      papi.push(lamp);
    }
    lights.push({ strip, papi });

    const shed = hangar();
    shed.position.set(strip.width / 2 + 60, 0, strip.length / 2 - 260);
    shed.rotation.y = -Math.PI / 2;
    pad.add(shed);
    const sock = windsock();
    sock.position.set(-strip.width / 2 - 30, 0, -strip.length / 2 + 120);
    pad.add(sock);
    const roofs = ['#a8432f', '#3f6f8f', '#7a5a2e', '#a8432f', '#56784a'];
    for (let k = 0; k < 7; k++) {
      const h = hut(roofs[k % roofs.length]);
      h.position.set(strip.width / 2 + 95 + (k % 3) * 22, 0, strip.length / 2 - 120 - Math.floor(k / 3) * 30);
      h.rotation.y = k * 0.4;
      pad.add(h);
    }
    strip.forward = f;
  }

  for (const zone of DROP_ZONES) {
    const y = heightfield.heightAt(zone.x, zone.z);
    const h = hut('#b8452f');
    h.position.set(zone.x + 22, y, zone.z + 10);
    group.add(h);
  }
  return { group, lights };
}

// The approach-slope lights turn red below the 3.5 degree glide path.
export function updateSlopeLights(lights, plane) {
  for (const { strip, papi } of lights) {
    const f = strip.forward;
    const tx = strip.x - f.x * (strip.length / 2 - 150);
    const tz = strip.z - f.z * (strip.length / 2 - 150);
    const dist = Math.max(1, Math.hypot(plane.pos.x - tx, plane.pos.z - tz));
    const angle = (Math.atan2(plane.pos.y - strip.elevation, dist) * 180) / Math.PI;
    papi.forEach((lamp, k) => {
      const threshold = 2.5 + k * 0.6;
      lamp.material.color.set(angle > threshold ? '#fff6c8' : '#ff3a2a');
    });
  }
}
