// Synthesised sound: a flat-four drone that follows rpm, wind that follows
// airspeed, a stall horn, ring chimes and the crunch of a crash. No sound files.

export class EngineSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a key press or click.
  wake() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.osc1 = ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc2 = ctx.createOscillator();
    this.osc2.type = 'square';
    this.osc1.connect(filter);
    this.osc2.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.osc1.start();
    this.osc2.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.wind = ctx.createBufferSource();
    this.wind.buffer = noise;
    this.wind.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.wind.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.wind.start();
    this.noise = noise;

    this.horn = ctx.createOscillator();
    this.horn.type = 'square';
    this.horn.frequency.value = 880;
    this.hornGain = ctx.createGain();
    this.hornGain.gain.value = 0;
    this.horn.connect(this.hornGain);
    this.hornGain.connect(this.master);
    this.horn.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
  }

  update(plane, running) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = running ? plane.rpm : 0;
    this.osc1.frequency.setTargetAtTime(38 + rpm * 70, t, 0.08);
    this.osc2.frequency.setTargetAtTime(76 + rpm * 140, t, 0.08);
    this.engineGain.gain.setTargetAtTime(running && plane.fuel > 0 ? 0.05 + rpm * 0.12 : 0, t, 0.1);
    const s = running ? Math.min(1, plane.speed / 80) : 0;
    this.windGain.gain.setTargetAtTime(s * s * 0.35, t, 0.2);
    this.windFilter.frequency.setTargetAtTime(400 + s * 900, t, 0.2);
    this.hornGain.gain.setTargetAtTime(running && plane.stalled ? 0.05 : 0, t, 0.03);
  }

  chime(n) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 0.09].forEach((delay, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = 660 * Math.pow(1.122, n % 8) * (i ? 1.5 : 1);
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.exponentialRampToValueAtTime(0.25, t + delay + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.5);
      o.connect(g);
      g.connect(this.master);
      o.start(t + delay);
      o.stop(t + delay + 0.6);
    });
  }

  thump(strength) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 180 + strength * 600;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(Math.min(1, 0.2 + strength), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 + strength * 1.5);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 2);
  }
}
