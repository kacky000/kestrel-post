// Draws every frame's overlay: tapes, panel, chart, mission card, the arrow
// to the next objective and the centre messages.

import { drawSpeedTape, drawAltitudeTape, drawHeadingTape, drawPitchLadder, drawWind } from './flight-tapes.js';
import { drawInstrumentPanel } from './instrument-panel.js';
import { Minimap } from './minimap.js';
import { clock } from './units.js';

export class Hud {
  constructor(canvas, heightfield) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.minimap = new Minimap(heightfield, 140);
    this.messages = [];
    this.visible = true;
  }

  resize(w, h, dpr) {
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
  }

  flash(text, sub = '', color = '#fff3c4', seconds = 2.6) {
    this.messages = [{ text, sub, color, until: performance.now() + seconds * 1000, hold: seconds }];
  }

  drawCard(g, mission, x, y) {
    if (!mission) return;
    const lines = mission.status();
    const w = 300;
    const h = 62 + lines.length * 19;
    g.fillStyle = 'rgba(12,16,22,0.72)';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#ff6a3a';
    g.fillRect(x, y, 5, h);
    g.fillStyle = '#ffcf7a';
    g.font = 'bold 11px "Trebuchet MS", sans-serif';
    g.textAlign = 'left';
    g.fillText(`MISSION ${mission.number}  ·  ${clock(mission.elapsed)}`, x + 16, y + 20);
    g.fillStyle = '#ffffff';
    g.font = 'bold 18px "Trebuchet MS", sans-serif';
    g.fillText(mission.title, x + 16, y + 42);
    g.font = '13px "Trebuchet MS", sans-serif';
    lines.forEach((line, i) => {
      g.fillStyle = line.startsWith('✓') ? '#7dffa0' : '#e8e2d2';
      g.fillText(line, x + 16, y + 64 + i * 19);
    });
  }

  // A chevron at the screen edge or over the target pointing to the next goal.
  drawObjectiveMarker(g, camera, target, label, distance) {
    if (!target) return;
    const v = target.clone().project(camera);
    const behind = v.z > 1;
    let sx = (v.x * 0.5 + 0.5) * this.w;
    let sy = (-v.y * 0.5 + 0.5) * this.h;
    const inside = !behind && sx > 40 && sx < this.w - 40 && sy > 40 && sy < this.h - 170;
    g.save();
    if (inside) {
      g.strokeStyle = '#ffcf3a';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(sx - 16, sy - 10);
      g.lineTo(sx - 16, sy - 16);
      g.lineTo(sx - 10, sy - 16);
      g.moveTo(sx + 10, sy - 16);
      g.lineTo(sx + 16, sy - 16);
      g.lineTo(sx + 16, sy - 10);
      g.moveTo(sx - 16, sy + 10);
      g.lineTo(sx - 16, sy + 16);
      g.lineTo(sx - 10, sy + 16);
      g.moveTo(sx + 10, sy + 16);
      g.lineTo(sx + 16, sy + 16);
      g.lineTo(sx + 16, sy + 10);
      g.stroke();
    } else {
      if (behind) {
        sx = this.w - sx;
        sy = this.h - sy;
      }
      const cx = this.w / 2;
      const cy = (this.h - 140) / 2;
      const a = Math.atan2(sy - cy, sx - cx);
      sx = cx + Math.cos(a) * Math.min(this.w * 0.42, 420);
      sy = cy + Math.sin(a) * Math.min(this.h * 0.32, 230);
      g.translate(sx, sy);
      g.rotate(a);
      g.fillStyle = '#ffcf3a';
      g.beginPath();
      g.moveTo(16, 0);
      g.lineTo(-8, -11);
      g.lineTo(-3, 0);
      g.lineTo(-8, 11);
      g.fill();
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    g.fillStyle = '#ffe9a8';
    g.font = 'bold 12px "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.fillText(`${label}  ${(distance / 1852).toFixed(1)} NM`, sx, sy + 32);
    g.restore();
  }

  draw(state) {
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    if (!this.visible || !state.plane) return;
    const { plane, camera, mission, ground, cockpit } = state;
    const panelTop = this.h - 132;
    const midY = (panelTop + 60) / 2;
    if (mission) {
      const t = mission.target();
      if (t) this.drawObjectiveMarker(g, camera, t.pos, t.label, t.pos.distanceTo(plane.pos));
    }
    if (cockpit) {
      this.drawCockpitFrame(g);
      drawPitchLadder(g, plane, this.w / 2, midY, 5);
    }
    drawSpeedTape(g, plane, 120, midY);
    drawAltitudeTape(g, plane, this.w - 120, midY, ground);
    drawHeadingTape(g, plane, this.w / 2, 34);
    drawWind(g, plane, state.wind, this.w / 2, 80);
    drawInstrumentPanel(g, plane, this.w, this.h);
    this.minimap.draw(g, this.w - 158, 32, plane, mission);
    this.drawCard(g, mission, 18, 18);
    this.drawMessages(g, midY);
  }

  // Window posts, the wing root overhead and the glareshield seen from the left seat.
  drawCockpitFrame(g) {
    const w = this.w;
    const h = this.h;
    g.save();
    g.fillStyle = '#e9dcbc';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, 0);
    g.lineTo(w, 46);
    g.quadraticCurveTo(w / 2, 82, 0, 46);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, 0, w, 14);
    g.fillStyle = '#2a2c30';
    for (const side of [0, 1]) {
      const x = side ? w : 0;
      const dir = side ? -1 : 1;
      g.beginPath();
      g.moveTo(x, 40);
      g.lineTo(x + dir * 70, 40);
      g.lineTo(x + dir * 150, h - 150);
      g.lineTo(x, h - 150);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#1c1e22';
    g.beginPath();
    g.moveTo(0, h - 160);
    g.quadraticCurveTo(w / 2, h - 205, w, h - 160);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.restore();
  }

  drawMessages(g, midY) {
    const now = performance.now();
    for (const m of this.messages) {
      const left = (m.until - now) / 1000;
      if (left <= 0) continue;
      g.globalAlpha = Math.min(1, left / 0.5);
      g.textAlign = 'center';
      g.font = 'bold 34px "Trebuchet MS", sans-serif';
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(0,0,0,0.55)';
      g.strokeText(m.text, this.w / 2, midY - 70);
      g.fillStyle = m.color;
      g.fillText(m.text, this.w / 2, midY - 70);
      if (m.sub) {
        g.font = 'bold 16px "Trebuchet MS", sans-serif';
        g.strokeText(m.sub, this.w / 2, midY - 44);
        g.fillStyle = '#ffffff';
        g.fillText(m.sub, this.w / 2, midY - 44);
      }
      g.globalAlpha = 1;
    }
  }
}
