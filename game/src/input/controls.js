// Keyboard and mouse input mapped to stick, rudder, throttle and switches.
// Mouse: hold the left button and drag for a virtual stick; the wheel sets throttle.

export class Controls {
  constructor(target) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseStick = { x: 0, y: 0, active: false };
    this.wheel = 0;
    window.addEventListener('keydown', (e) => {
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    target.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouseStick.active = true;
        this.origin = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('mouseup', () => {
      this.mouseStick.active = false;
      this.mouseStick.x = 0;
      this.mouseStick.y = 0;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.mouseStick.active) return;
      this.mouseStick.x = Math.max(-1, Math.min(1, (e.clientX - this.origin.x) / 160));
      this.mouseStick.y = Math.max(-1, Math.min(1, (e.clientY - this.origin.y) / 160));
    });
    target.addEventListener('wheel', (e) => {
      this.wheel += e.deltaY < 0 ? 0.05 : -0.05;
      e.preventDefault();
    }, { passive: false });
  }

  down(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // True once per key press.
  tap(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
    this.wheel = 0;
  }

  // Stick axes for the flight model: pitch up, roll right and yaw left are positive.
  axes() {
    let pitch = (this.down('KeyS', 'ArrowDown') ? 1 : 0) - (this.down('KeyW', 'ArrowUp') ? 1 : 0);
    let roll = (this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0);
    const yaw = (this.down('KeyQ') ? 1 : 0) - (this.down('KeyE') ? 1 : 0);
    if (this.mouseStick.active) {
      pitch += this.mouseStick.y;
      roll += this.mouseStick.x;
    }
    return {
      pitch: Math.max(-1, Math.min(1, pitch)),
      roll: Math.max(-1, Math.min(1, roll)),
      yaw,
    };
  }

  throttleDelta(dt) {
    const k = (this.down('ShiftLeft', 'ShiftRight', 'KeyR') ? 1 : 0) - (this.down('ControlLeft', 'ControlRight', 'KeyF') ? 1 : 0);
    return k * dt * 0.6 + this.wheel;
  }
}
