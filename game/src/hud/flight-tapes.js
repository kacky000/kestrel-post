// Head-up tapes drawn over the view: airspeed (left), altitude (right),
// heading (top) and a pitch ladder with the flight-path marker.

import { toKnots, toFeet, toFpm, pad3 } from './units.js';

const INK = '#b9ffcf';
const DIM = 'rgba(185,255,207,0.55)';

function tape(g, x, y, h, value, step, label, unit, left) {
  g.save();
  g.fillStyle = 'rgba(8,20,14,0.38)';
  g.fillRect(x - 38, y - h / 2, 76, h);
  g.beginPath();
  g.rect(x - 38, y - h / 2, 76, h);
  g.clip();
  g.strokeStyle = DIM;
  g.fillStyle = INK;
  g.font = '13px "Trebuchet MS", sans-serif';
  g.textAlign = left ? 'right' : 'left';
  const px = 4; // pixels per unit of value / step
  const base = Math.floor(value / step) * step;
  for (let v = base - step * 8; v <= base + step * 8; v += step) {
    const yy = y - (v - value) * (px * 10 / step);
    const major = Math.round(v / step) % 2 === 0;
    g.beginPath();
    g.moveTo(left ? x + 38 : x - 38, yy);
    g.lineTo(left ? x + 38 - (major ? 14 : 7) : x - 38 + (major ? 14 : 7), yy);
    g.stroke();
    if (major && v >= 0) g.fillText(String(v), left ? x + 18 : x - 18, yy + 4);
  }
  g.restore();
  // Value box.
  g.fillStyle = 'rgba(4,14,8,0.85)';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.rect(x - 34, y - 14, 68, 28);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.font = 'bold 18px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText(String(Math.round(value)), x, y + 6);
  g.font = '11px "Trebuchet MS", sans-serif';
  g.fillText(label, x, y - h / 2 - 8);
  g.fillText(unit, x, y + h / 2 + 14);
}

export function drawSpeedTape(g, plane, x, y) {
  tape(g, x, y, 230, toKnots(plane.airspeed || plane.speed), 10, 'AIRSPEED', 'KT', true);
}

export function drawAltitudeTape(g, plane, x, y, ground) {
  const alt = toFeet(plane.pos.y);
  tape(g, x, y, 230, alt, 100, 'ALTITUDE', 'FT MSL', false);
  g.fillStyle = INK;
  g.font = '12px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText(`AGL ${Math.round(toFeet(plane.pos.y - 1.6 - ground))}`, x, y + 150);
  const vs = toFpm(plane.climbRate);
  g.fillText(`${vs >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(vs / 10) * 10)} FPM`, x, y + 166);
}

export function drawHeadingTape(g, plane, cx, y) {
  const w = 360;
  const heading = plane.headingDeg;
  g.save();
  g.fillStyle = 'rgba(8,20,14,0.38)';
  g.fillRect(cx - w / 2, y - 16, w, 30);
  g.beginPath();
  g.rect(cx - w / 2, y - 16, w, 30);
  g.clip();
  g.strokeStyle = DIM;
  g.fillStyle = INK;
  g.font = '13px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  for (let d = Math.floor(heading / 5) * 5 - 60; d <= heading + 60; d += 5) {
    const xx = cx + (d - heading) * 4;
    const dd = ((d % 360) + 360) % 360;
    g.beginPath();
    g.moveTo(xx, y + 14);
    g.lineTo(xx, y + (dd % 10 === 0 ? 4 : 9));
    g.stroke();
    if (dd % 30 === 0) g.fillText(names[dd] ?? String(dd / 10), xx, y);
  }
  g.restore();
  g.fillStyle = 'rgba(4,14,8,0.85)';
  g.strokeStyle = INK;
  g.beginPath();
  g.rect(cx - 30, y + 16, 60, 24);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.font = 'bold 17px "Trebuchet MS", sans-serif';
  g.fillText(`${pad3(heading)}°`, cx, y + 34);
  g.font = '11px "Trebuchet MS", sans-serif';
  g.fillText('HEADING', cx, y - 22);
}

// Wind box under the heading tape: an arrow showing where the wind blows relative to the nose.
export function drawWind(g, plane, wind, cx, y) {
  if (!wind) return;
  g.save();
  g.fillStyle = 'rgba(4,14,8,0.6)';
  g.fillRect(cx - 80, y, 160, 26);
  g.translate(cx - 62, y + 13);
  g.rotate(((wind.from + 180 - plane.headingDeg) * Math.PI) / 180);
  g.strokeStyle = wind.kt > 14 ? '#ffb46a' : INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 8);
  g.lineTo(0, -8);
  g.moveTo(-4, -3);
  g.lineTo(0, -8);
  g.lineTo(4, -3);
  g.stroke();
  g.restore();
  g.fillStyle = wind.kt > 14 ? '#ffb46a' : INK;
  g.font = 'bold 12px "Trebuchet MS", sans-serif';
  g.textAlign = 'left';
  g.fillText(`WIND ${String(Math.round(wind.from)).padStart(3, '0')}° ${Math.round(wind.kt)} KT${wind.gust > 4 ? ` G${Math.round(wind.kt + wind.gust)}` : ''}`, cx - 46, y + 18);
}

export function drawPitchLadder(g, plane, cx, cy, scale) {
  const roll = (plane.rollDeg * Math.PI) / 180;
  const pitch = plane.pitchDeg;
  g.save();
  g.translate(cx, cy);
  g.rotate(-roll);
  g.strokeStyle = DIM;
  g.fillStyle = DIM;
  g.lineWidth = 1.4;
  g.font = '11px "Trebuchet MS", sans-serif';
  for (let p = -30; p <= 30; p += 10) {
    const yy = (pitch - p) * scale;
    if (Math.abs(yy) > 150) continue;
    const half = p === 0 ? 150 : 50;
    g.setLineDash(p < 0 ? [6, 5] : []);
    g.beginPath();
    g.moveTo(-half, yy);
    g.lineTo(-18, yy);
    g.moveTo(18, yy);
    g.lineTo(half, yy);
    g.stroke();
    if (p !== 0) g.fillText(String(p), half + 6, yy + 4);
  }
  g.restore();
  // Waterline mark.
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - 30, cy);
  g.lineTo(cx - 12, cy);
  g.lineTo(cx - 6, cy + 7);
  g.lineTo(cx, cy);
  g.lineTo(cx + 6, cy + 7);
  g.lineTo(cx + 12, cy);
  g.lineTo(cx + 30, cy);
  g.stroke();
}
