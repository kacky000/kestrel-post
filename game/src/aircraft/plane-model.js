// The Kestrel mail plane: a high-wing bush plane in cream and signal red.
// Built from primitives, nose pointing down -Z, wheels resting at y = -1.6.

import * as THREE from '../../vendor/three.module.min.js';

const CREAM = new THREE.MeshLambertMaterial({ color: '#efe3c4', flatShading: true });
const RED = new THREE.MeshLambertMaterial({ color: '#c7372b', flatShading: true });
const DARK = new THREE.MeshLambertMaterial({ color: '#2b2d31', flatShading: true });
const GLASS = new THREE.MeshPhongMaterial({ color: '#7fb6d6', specular: '#ffffff', shininess: 90, transparent: true, opacity: 0.75 });
const METAL = new THREE.MeshLambertMaterial({ color: '#9aa1a8', flatShading: true });

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

export function buildPlane() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Fuselage: a tapered octagonal tube.
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 7.6, 8), CREAM);
  fus.rotation.x = Math.PI / 2;
  fus.position.set(0, 0, 0.6);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.4, 10), RED);
  cowl.rotation.x = Math.PI / 2;
  cowl.position.set(0, 0, -3.6);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 10), DARK);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.set(0, 0, -4.6);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.86, 3.2, 8, 1, true), RED);
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(0, -0.05, 1.8);
  stripe.scale.set(1.03, 1, 1.03);
  const cabin = box(1.5, 1.1, 2.2, GLASS, 0, 0.75, -1.4);
  const roofline = box(1.3, 0.25, 3.4, CREAM, 0, 1.35, -0.9);
  body.add(fus, cowl, spinner, stripe, cabin, roofline);

  // High wing with red tips and struts.
  const wing = box(12.4, 0.26, 1.9, CREAM, 0, 1.55, -1.1);
  const tipL = box(1.2, 0.28, 1.92, RED, -6.4, 1.55, -1.1);
  const tipR = box(1.2, 0.28, 1.92, RED, 6.4, 1.55, -1.1);
  body.add(wing, tipL, tipR);
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 5), METAL);
    strut.position.set(side * 1.9, 0.3, -1.0);
    strut.rotation.z = side * 1.05;
    body.add(strut);
  }

  // Tail: tailplane, fin and rudder.
  const tailplane = box(4.2, 0.16, 1.2, CREAM, 0, 0.15, 4.1);
  const fin = box(0.16, 1.9, 1.4, RED, 0, 1.0, 4.2);
  fin.rotation.x = -0.25;
  body.add(tailplane, fin);

  // Fixed gear: two main wheels and a small tail wheel.
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-1.3, -1.6], [1.3, -1.6], [0, 3.9]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 5), METAL);
    leg.position.set(x * 0.8, -0.9, z);
    const wheel = new THREE.Mesh(z > 0 ? wheelGeo.clone().scale(0.6, 0.6, 0.6) : wheelGeo, DARK);
    wheel.position.set(x, z > 0 ? -1.35 : -1.18, z);
    body.add(leg, wheel);
  }

  // Propeller: blades for low rpm, a blurred disc at speed.
  const prop = new THREE.Group();
  prop.position.set(0, 0, -4.75);
  const blade = box(0.22, 3.6, 0.06, DARK, 0, 0, 0);
  const blade2 = blade.clone();
  blade2.rotation.z = Math.PI / 2;
  prop.add(blade, blade2);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.85, 28),
    new THREE.MeshBasicMaterial({ color: '#d8d8d0', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
  );
  disc.position.set(0, 0, -4.78);
  body.add(prop, disc);

  // Navigation lights and a strobe on the fin.
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
  navL.position.set(-7.0, 1.55, -1.1);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), new THREE.MeshBasicMaterial({ color: '#2aff6a' }));
  navR.position.set(7.0, 1.55, -1.1);
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  strobe.position.set(0, 2.05, 4.6);
  body.add(navL, navR, strobe);

  // Cargo crate slung under the belly for the drop missions.
  const crate = box(0.9, 0.7, 1.2, new THREE.MeshLambertMaterial({ color: '#9a6b3a' }), 0, -1.0, 0.4);
  body.add(crate);

  root.userData = { prop, disc, strobe, crate, body };
  return root;
}

export function animatePlane(model, plane, time) {
  const { prop, disc, strobe, crate } = model.userData;
  prop.rotation.z += plane.rpm * 0.9;
  disc.material.opacity = Math.min(0.28, plane.rpm * 0.3);
  prop.visible = plane.rpm < 0.45;
  strobe.visible = Math.sin(time * 9) > 0.85;
  crate.visible = plane.cargo > 0;
}

export function buildCrate() {
  const g = new THREE.Group();
  g.add(box(1.1, 0.9, 1.4, new THREE.MeshLambertMaterial({ color: '#9a6b3a' }), 0, 0, 0));
  const chute = new THREE.Mesh(
    new THREE.SphereGeometry(3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#ff8a2a', side: THREE.DoubleSide }),
  );
  chute.position.y = 6;
  g.add(chute);
  return g;
}
