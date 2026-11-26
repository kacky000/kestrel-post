// Builds the low-poly island mesh, the sea and the forests from the heightfield.

import * as THREE from '../../vendor/three.module.min.js';
import { GRID, CELL } from './heightfield.js';
import { WORLD_SIZE, AIRSTRIPS } from './places.js';
import { fbm, makeRng } from './noise.js';
import { isOnStrip } from './heightfield.js';

const SAND = new THREE.Color('#d9c48f');
const MEADOW = new THREE.Color('#7fae4f');
const MOSS = new THREE.Color('#5d8f3c');
const PINE = new THREE.Color('#3f6b33');
const HEATH = new THREE.Color('#8d7a4f');
const ROCK = new THREE.Color('#7b7368');
const SNOW = new THREE.Color('#f2f4f7');

export function groundColor(h, slope, x, z, out) {
  const n = fbm(x * 0.004, z * 0.004, 3);
  if (h < 5) return out.copy(SAND);
  if (slope > 0.85 || h > 640) out.copy(ROCK);
  else if (h > 380) out.copy(HEATH).lerp(ROCK, Math.min(1, (h - 380) / 260));
  else out.copy(MEADOW).lerp(n > 0.5 ? PINE : MOSS, Math.abs(n - 0.5) * 2);
  if (h > 820 && slope < 1.1) out.lerp(SNOW, Math.min(1, (h - 820) / 120));
  return out;
}

export function buildTerrain(heightfield) {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, GRID, GRID);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let k = 0; k < pos.count; k++) {
    const i = k % (GRID + 1);
    const j = Math.floor(k / (GRID + 1));
    const h = heightfield.sample(i, j);
    pos.setY(k, h);
    const x = pos.getX(k);
    const z = pos.getZ(k);
    groundColor(h, heightfield.slopeAt(x, z), x, z, c);
    const shade = 0.92 + ((i * 7 + j * 13) % 5) * 0.02;
    colors[k * 3] = c.r * shade;
    colors[k * 3 + 1] = c.g * shade;
    colors[k * 3 + 2] = c.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  mesh.receiveShadow = false;
  return mesh;
}

export function buildSea() {
  const geo = new THREE.PlaneGeometry(60000, 60000, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshPhongMaterial({
    color: '#2b6f8f',
    specular: '#9fd3e6',
    shininess: 60,
    transparent: true,
    opacity: 0.93,
  });
  const sea = new THREE.Mesh(geo, mat);
  sea.position.y = 0;
  // A pale shelf ring makes the coastline read from altitude.
  const shelfGeo = new THREE.RingGeometry(3300, 5200, 64, 1);
  shelfGeo.rotateX(-Math.PI / 2);
  const shelf = new THREE.Mesh(
    shelfGeo,
    new THREE.MeshBasicMaterial({ color: '#4fa3b8', transparent: true, opacity: 0.25, depthWrite: false }),
  );
  shelf.position.y = 0.3;
  const group = new THREE.Group();
  group.add(sea, shelf);
  return group;
}

export function buildForests(heightfield) {
  const rng = makeRng(77);
  const spots = [];
  for (let tries = 0; tries < 26000 && spots.length < 2600; tries++) {
    const x = (rng() - 0.5) * WORLD_SIZE * 0.9;
    const z = (rng() - 0.5) * WORLD_SIZE * 0.9;
    const h = heightfield.heightAt(x, z);
    if (h < 8 || h > 520) continue;
    if (heightfield.slopeAt(x, z) > 0.7) continue;
    if (fbm(x * 0.0021 + 40, z * 0.0021, 3) < 0.52) continue;
    if (AIRSTRIPS.some((s) => isOnStrip(s, x, z, 140))) continue;
    spots.push([x, h, z, 0.7 + rng() * 0.7]);
  }
  const cone = new THREE.ConeGeometry(5, 16, 6);
  cone.translate(0, 9, 0);
  const trunk = new THREE.CylinderGeometry(0.8, 1, 3, 5);
  trunk.translate(0, 1.5, 0);
  const crowns = new THREE.InstancedMesh(cone, new THREE.MeshLambertMaterial({ color: '#2f5a2a', flatShading: true }), spots.length);
  const trunks = new THREE.InstancedMesh(trunk, new THREE.MeshLambertMaterial({ color: '#5a4030' }), spots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const tint = new THREE.Color();
  spots.forEach(([x, h, z, k], idx) => {
    p.set(x, h - 0.5, z);
    s.set(k, k * (0.9 + (idx % 5) * 0.06), k);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), idx);
    m.compose(p, q, s);
    crowns.setMatrixAt(idx, m);
    trunks.setMatrixAt(idx, m);
    tint.setHSL(0.28 + (idx % 7) * 0.008, 0.38, 0.22 + (idx % 4) * 0.025);
    crowns.setColorAt(idx, tint);
  });
  const group = new THREE.Group();
  group.add(crowns, trunks);
  return group;
}
