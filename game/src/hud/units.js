// Unit conversions and number formatting shared by the HUD and the debrief.

export const toKnots = (ms) => ms * 1.9438;
export const toFeet = (m) => m * 3.2808;
export const toFpm = (ms) => ms * 196.85;

export function pad3(deg) {
  return String(Math.round(((deg % 360) + 360) % 360) % 360).padStart(3, '0');
}

export function clock(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
}
