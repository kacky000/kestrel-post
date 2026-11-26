// North-up chart of the isles with strips, rings, drop zones and the plane.

import { groundColor } from '../world/terrain-mesh.js';
import { AIRSTRIPS, WORLD_SIZE, headingVector } from '../world/places.js';
import * as THREE from '../../vendor/three.module.min.js';

export class Minimap {
  constructor(heightfield, size = 176) {
    this.size = size;
    this.chart = document.createElement('canvas');
    this.chart.width = this.chart.height = size;
    const g = this.chart.getContext('2d');
    const img = g.createImageData(size, size);
    const c = new THREE.Color();
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const x = (px / size - 0.5) * WORLD_SIZE;
        const z = (py / size - 0.5) * WORLD_SIZE;
        const h = heightfield.heightAt(x, z);
        if (h <= 0) c.set(h > -20 ? '#4f9db5' : '#2d6c8c');
        else groundColor(h, heightfield.slopeAt(x, z), x, z, c);
        const k = (py * size + px) * 4;
        const contour = h > 0 && Math.floor(h / 150) !== Math.floor(heightfield.heightAt(x + 50, z) / 150) ? 0.75 : 1;
        img.data[k] = c.r * 255 * contour;
        img.data[k + 1] = c.g * 255 * contour;
        img.data[k + 2] = c.b * 255 * contour;
        img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }

  toChart(x, z) {
    return [(x / WORLD_SIZE + 0.5) * this.size, (z / WORLD_SIZE + 0.5) * this.size];
  }

  draw(g, x0, y0, plane, mission) {
    const s = this.size;
    g.save();
    g.fillStyle = 'rgba(10,14,18,0.7)';
    g.fillRect(x0 - 6, y0 - 22, s + 12, s + 28);
    g.drawImage(this.chart, x0, y0);
    g.strokeStyle = '#e9dfc6';
    g.strokeRect(x0, y0, s, s);
    g.fillStyle = '#e9dfc6';
    g.font = 'bold 11px "Trebuchet MS", sans-serif';
    g.textAlign = 'left';
    g.fillText('SALTWIND ISLES', x0, y0 - 8);
    g.textAlign = 'right';
    g.fillText('N↑', x0 + s, y0 - 8);
    g.beginPath();
    g.rect(x0, y0, s, s);
    g.clip();
    g.translate(x0, y0);
    for (const strip of AIRSTRIPS) {
      const f = headingVector(strip.heading);
      const [ax, ay] = this.toChart(strip.x - (f.x * strip.length) / 2, strip.z - (f.z * strip.length) / 2);
      const [bx, by] = this.toChart(strip.x + (f.x * strip.length) / 2, strip.z + (f.z * strip.length) / 2);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.font = '9px "Trebuchet MS", sans-serif';
      g.textAlign = 'center';
      g.fillText(strip.code, (ax + bx) / 2, (ay + by) / 2 - 7);
    }
    if (mission) mission.drawOnChart(g, this);
    const [px, py] = this.toChart(plane.pos.x, plane.pos.z);
    g.translate(px, py);
    g.rotate((plane.headingDeg * Math.PI) / 180);
    g.fillStyle = '#ff3b2f';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, -8);
    g.lineTo(6, 6);
    g.lineTo(0, 3);
    g.lineTo(-6, 6);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
}
