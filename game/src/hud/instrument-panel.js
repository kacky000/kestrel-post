// The lit instrument panel along the bottom of the screen: six backlit
// round gauges plus throttle, flap and fuel/damage strips.

import { toKnots, toFeet, toFpm } from './units.js';
import { AIRFRAME } from '../aircraft/flight-model.js';

const GLOW = '#ffcf7a';
const FACE = '#14161a';

function bezel(g, x, y, r, title) {
  const grad = g.createRadialGradient(x, y, r * 0.2, x, y, r + 6);
  grad.addColorStop(0, '#1f2328');
  grad.addColorStop(0.85, FACE);
  grad.addColorStop(1, '#4a4f57');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(x, y, r + 5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,207,122,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = GLOW;
  g.font = '9px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText(title, x, y + r * 0.5);
}

function ticks(g, x, y, r, from, to, count, labels) {
  g.strokeStyle = GLOW;
  g.fillStyle = GLOW;
  g.font = '10px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  for (let i = 0; i <= count; i++) {
    const a = from + ((to - from) * i) / count;
    const major = labels && i % labels.every === 0;
    g.lineWidth = major ? 2 : 1;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    g.lineTo(x + Math.cos(a) * r * (major ? 0.72 : 0.8), y + Math.sin(a) * r * (major ? 0.72 : 0.8));
    g.stroke();
    if (major) g.fillText(labels.text(i), x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56 + 3);
  }
}

function needle(g, x, y, r, a, color = '#fff4dc', width = 3) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - Math.cos(a) * r * 0.15, y - Math.sin(a) * r * 0.15);
  g.lineTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
  g.stroke();
  g.fillStyle = '#30343a';
  g.beginPath();
  g.arc(x, y, 4, 0, Math.PI * 2);
  g.fill();
}

function airspeedGauge(g, x, y, r, plane) {
  bezel(g, x, y, r, 'KNOTS');
  const from = -Math.PI * 1.25;
  const span = Math.PI * 1.5;
  // White flap arc, green normal arc, red line.
  const arc = (a, b, col) => {
    g.strokeStyle = col;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, r * 0.88, from + (a / 180) * span, from + (b / 180) * span);
    g.stroke();
  };
  arc(45, 90, '#e8e8e8');
  arc(52, 140, '#3fd36a');
  arc(140, 178, '#ffd23f');
  arc(178, 180, '#ff3a2a');
  ticks(g, x, y, r, from, from + span, 18, { every: 3, text: (i) => String(i * 10) });
  needle(g, x, y, r, from + (Math.min(180, toKnots(plane.airspeed || plane.speed)) / 180) * span);
}

function attitudeGauge(g, x, y, r, plane) {
  bezel(g, x, y, r, '');
  g.save();
  g.beginPath();
  g.arc(x, y, r - 3, 0, Math.PI * 2);
  g.clip();
  g.translate(x, y);
  g.rotate((-plane.rollDeg * Math.PI) / 180);
  const off = plane.pitchDeg * 1.6;
  g.fillStyle = '#3d7fc4';
  g.fillRect(-r * 2, -r * 2 + off, r * 4, r * 2);
  g.fillStyle = '#8a5a2f';
  g.fillRect(-r * 2, off, r * 4, r * 2);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-r, off);
  g.lineTo(r, off);
  g.stroke();
  g.lineWidth = 1;
  for (const p of [-20, -10, 10, 20]) {
    g.beginPath();
    g.moveTo(-r * 0.25, off - p * 1.6);
    g.lineTo(r * 0.25, off - p * 1.6);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = GLOW;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - r * 0.55, y);
  g.lineTo(x - r * 0.18, y);
  g.lineTo(x, y + 8);
  g.lineTo(x + r * 0.18, y);
  g.lineTo(x + r * 0.55, y);
  g.stroke();
  g.fillStyle = GLOW;
  g.font = '9px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText('ATTITUDE', x, y + r * 0.78);
}

function altimeterGauge(g, x, y, r, plane) {
  bezel(g, x, y, r, 'FT ×100');
  const from = -Math.PI / 2;
  ticks(g, x, y, r, from, from + Math.PI * 2, 50, { every: 5, text: (i) => (i < 50 ? String(i / 5) : '') });
  const ft = toFeet(plane.pos.y);
  needle(g, x, y, r * 0.65, from + ((ft / 10000) % 1) * Math.PI * 2, GLOW, 5);
  needle(g, x, y, r, from + ((ft / 1000) % 1) * Math.PI * 2);
}

function compassGauge(g, x, y, r, plane) {
  bezel(g, x, y, r, '');
  g.save();
  g.translate(x, y);
  g.rotate((-plane.headingDeg * Math.PI) / 180);
  g.fillStyle = GLOW;
  g.strokeStyle = GLOW;
  g.font = 'bold 11px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  const names = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
  for (let i = 0; i < 36; i++) {
    g.lineWidth = i % 3 === 0 ? 2 : 1;
    g.beginPath();
    g.moveTo(0, -r * 0.92);
    g.lineTo(0, -r * (i % 3 === 0 ? 0.76 : 0.84));
    g.stroke();
    if (i % 3 === 0) g.fillText(names[i / 3], 0, -r * 0.58);
    g.rotate(Math.PI / 18);
  }
  g.restore();
  // Little aircraft symbol, fixed.
  g.strokeStyle = '#fff4dc';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y - 16);
  g.lineTo(x, y + 14);
  g.moveTo(x - 14, y - 2);
  g.lineTo(x + 14, y - 2);
  g.moveTo(x - 6, y + 12);
  g.lineTo(x + 6, y + 12);
  g.stroke();
  g.fillStyle = GLOW;
  g.font = '9px "Trebuchet MS", sans-serif';
  g.fillText('HEADING', x, y + r * 0.8);
}

function vsiGauge(g, x, y, r, plane) {
  bezel(g, x, y, r, 'CLIMB ×100');
  const from = Math.PI;
  ticks(g, x, y, r, from - Math.PI * 0.85, from + Math.PI * 0.85, 20, { every: 5, text: (i) => String(Math.abs(i - 10) / 5 * 10) });
  const fpm = Math.max(-2000, Math.min(2000, toFpm(plane.climbRate)));
  needle(g, x, y, r, from + (fpm / 2000) * Math.PI * 0.85);
}

function engineGauge(g, x, y, r, plane) {
  bezel(g, x, y, r, 'RPM  FUEL');
  const rpmFrom = -Math.PI * 1.1;
  ticks(g, x, y, r, rpmFrom, rpmFrom + Math.PI * 0.95, 10, { every: 5, text: (i) => String(i * 3 / 10 * 10 / 10) });
  needle(g, x, y, r, rpmFrom + plane.rpm * Math.PI * 0.95);
  const fuel = plane.fuel / AIRFRAME.fuelCapacity;
  g.strokeStyle = fuel < 0.15 ? '#ff4a3a' : '#3fd36a';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(x, y, r * 0.88, Math.PI * 0.15, Math.PI * 0.15 + Math.PI * 0.7 * fuel);
  g.stroke();
}

function strip(g, x, y, w, h, value, label, color) {
  g.fillStyle = '#0d0f12';
  g.fillRect(x, y, w, h);
  g.fillStyle = color;
  g.fillRect(x + 2, y + h - 2 - (h - 4) * value, w - 4, (h - 4) * value);
  g.strokeStyle = 'rgba(255,207,122,0.5)';
  g.strokeRect(x, y, w, h);
  g.fillStyle = GLOW;
  g.font = '9px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText(label, x + w / 2, y + h + 11);
}

export function drawInstrumentPanel(g, plane, width, height) {
  const ph = 132;
  const y0 = height - ph;
  const grad = g.createLinearGradient(0, y0, 0, height);
  grad.addColorStop(0, '#2c2f34');
  grad.addColorStop(1, '#16181b');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, y0 + 18);
  g.quadraticCurveTo(width / 2, y0 - 16, width, y0 + 18);
  g.lineTo(width, height);
  g.lineTo(0, height);
  g.fill();
  const r = 50;
  const cy = y0 + 70;
  const gap = 118;
  const cx = width / 2 - gap * 2.5 + 20;
  airspeedGauge(g, cx, cy, r, plane);
  attitudeGauge(g, cx + gap, cy, r, plane);
  altimeterGauge(g, cx + gap * 2, cy, r, plane);
  compassGauge(g, cx + gap * 3, cy, r, plane);
  vsiGauge(g, cx + gap * 4, cy, r, plane);
  engineGauge(g, cx + gap * 5, cy, r, plane);
  const sx = cx - gap + 20;
  strip(g, sx, cy - 46, 16, 86, plane.throttle, 'THR', '#ffcf7a');
  strip(g, sx + 26, cy - 46, 16, 86, plane.flaps, 'FLAP', '#e8e8e8');
  const ex = cx + gap * 6 - 30;
  strip(g, ex, cy - 46, 16, 86, plane.fuel / AIRFRAME.fuelCapacity, 'FUEL', plane.fuel < 20 ? '#ff4a3a' : '#3fd36a');
  strip(g, ex + 26, cy - 46, 16, 86, plane.damage / 100, 'DMG', '#ff6a3a');
  // Warning lamps.
  const lamps = [
    ['STALL', plane.stalled],
    ['LOW FUEL', plane.fuel < 20],
    ['BRAKE', plane.brakes],
    ['ENGINE', plane.damage > 40],
  ];
  lamps.forEach(([name, on], i) => {
    const lx = ex + 58;
    const ly = cy - 44 + i * 23;
    g.fillStyle = on ? '#ff4a2a' : '#3a1712';
    g.fillRect(lx, ly, 62, 18);
    g.fillStyle = on ? '#fff3e0' : '#7a4a40';
    g.font = 'bold 10px "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.fillText(name, lx + 31, ly + 13);
  });
  return y0;
}
