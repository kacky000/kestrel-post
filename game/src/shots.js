// Scripted moments for the screenshots: ?shot=<name> starts a real mission,
// places the Kestrel and runs the actual flight model before the frame is taken.

import { AIRSTRIPS, DROP_ZONES } from './world/places.js';

const NEUTRAL = { pitch: 0, roll: 0, yaw: 0 };

function settle(game, seconds, input = NEUTRAL) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    game.stepFlight(1 / 60, input);
    if (game.mission) game.mission.update(1 / 60);
    game.crates.update(1 / 60);
    game.particles.update(1 / 60);
    game.rig.update(game.plane, 1 / 60, game.heightfield);
  }
}

export const SHOTS = {
  // Chase view on a long final into Kestrel Field, the first ring beyond it.
  approach(game) {
    game.startMission('free');
    const s = AIRSTRIPS[0];
    game.plane.placeInAir(s.x + 3, s.elevation + 34, s.z + s.length / 2 + 430, 0, 36, 1, 2);
    game.plane.flaps = 0.5;
    game.plane.throttle = 0.35;
    game.plane.rpm = 0.4;
    game.rig.snap(game.plane);
    settle(game, 1.2, { pitch: 0.05, roll: 0, yaw: 0 });
    game.hud.flash('ON SLOPE', 'Kestrel Field 36 · 2 white 2 red', '#7dffa0', 30);
  },

  // Banking through the valley rings with the clock running.
  rings(game) {
    game.startMission('rings');
    const ring = game.rings;
    ring.next = 3;
    ring.paint();
    game.mission.elapsed = 71.4;
    game.mission.splits = [22.1, 41.0, 58.3];
    const a = ring.points[2];
    const b = ring.points[3];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const heading = (Math.atan2(dx, -dz) * 180) / Math.PI;
    game.plane.placeInAir(b.x - dx * 0.35, b.y - 6, b.z - dz * 0.35, heading - 6, 56, 3, 22);
    game.plane.fuel = 52;
    game.rig.snap(game.plane);
    settle(game, 0.8, { pitch: 0.1, roll: 0.1, yaw: 0 });
    game.hud.flash('RING 3/9', 'split 0:58.3', '#7dffa0', 30);
  },

  // Cockpit view on short final at Gannet Strip, flaps down.
  cockpit(game) {
    game.startMission('mail');
    const s = AIRSTRIPS[1];
    const f = s.forward;
    const d = s.length / 2 + 330;
    game.plane.placeInAir(s.x - f.x * d, s.elevation + 30, s.z - f.z * d, s.heading, 34, -2, 0);
    game.plane.flaps = 1;
    game.plane.throttle = 0.3;
    game.plane.rpm = 0.32;
    game.plane.fuel = 31;
    game.mission.elapsed = 212;
    game.mission.airborne = true;
    game.rig.mode = 'cockpit';
    game.rig.snap(game.plane);
    settle(game, 0.6, { pitch: 0.05, roll: 0, yaw: 0 });
    game.hud.flash('SHORT FINAL', 'Gannet Strip 30 · full flap · 66 kt', '#ffcf7a', 30);
  },

  // Cockpit view at dusk in the squall: crabbing into a gusty crosswind onto lit Gannet 30.
  storm(game) {
    game.startMission('storm');
    const s = AIRSTRIPS[1];
    const f = s.forward;
    const d = s.length / 2 + 230;
    game.plane.placeInAir(s.x - f.x * d + 4, s.elevation + 21, s.z - f.z * d - 3, s.heading + 8, 35, -1, 3);
    game.plane.flaps = 1;
    game.plane.throttle = 0.32;
    game.plane.rpm = 0.34;
    game.plane.fuel = 19;
    game.mission.elapsed = 497;
    game.rig.mode = 'cockpit';
    game.rig.snap(game.plane);
    game.weather.update(1.3);
    settle(game, 0.5, { pitch: 0.06, roll: 0, yaw: 0 });
    game.hud.flash('SHORT FINAL · CROSSWIND', 'Gannet 30 · crab right, kick straight at the flare', '#ffcf7a', 30);
  },

  // A crate swinging under its chute over the Corrie Bothy smoke marker.
  drop(game) {
    game.startMission('drop');
    const z = DROP_ZONES[1];
    const y = game.heightfield.heightAt(z.x, z.z);
    game.mission.results[0] = 12;
    game.plane.cargo = 2;
    const sx = z.x - 50;
    const sz = z.z + 430;
    const heading = (Math.atan2(z.x - sx, -(z.z - sz)) * 180) / Math.PI;
    game.plane.placeInAir(sx, Math.max(y, game.heightfield.heightAt(sx, sz)) + 75, sz, heading, 36, 4, 0);
    game.plane.flaps = 0.5;
    game.plane.throttle = 0.6;
    game.rig.snap(game.plane);
    settle(game, 0.6, { pitch: 0.2, roll: 0, yaw: 0 });
    game.hud.flash('DROP ZONE AHEAD', 'Slow to 60 kt · Space over the smoke', '#ffcf7a', 30);
  },
};

export function runShot(game, name) {
  const shot = SHOTS[name];
  if (!shot) return false;
  shot(game);
  game.state = 'flying';
  game.frozen = true;
  return true;
}
