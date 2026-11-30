// Day/night clock: a full cycle is DAY_LEN seconds of day + NIGHT_LEN of night.
// Exposes the sky colour, how dark it is, and the sun/moon position for the HUD dial.
export const DAY_LEN = 75;
export const NIGHT_LEN = 45;
export const CYCLE = DAY_LEN + NIGHT_LEN;

export function cycleInfo(clock) {
  const t = clock % CYCLE;
  const isNight = t >= DAY_LEN;
  const day = Math.floor(clock / CYCLE) + 1;
  // 0 = high noon, 1 = midnight; smooth through dawn/dusk.
  const phase = isNight ? (t - DAY_LEN) / NIGHT_LEN : t / DAY_LEN;
  const darkness = isNight
    ? 0.55 + 0.25 * Math.sin(phase * Math.PI)
    : 0.12 * Math.sin((phase * Math.PI) / 2) * (phase > 0.85 ? 1 - (phase - 0.85) / 0.15 : 1);
  return { t, isNight, day, phase, darkness: Math.max(0, Math.min(0.8, darkness)) };
}

// Sky gradient stops for the current light: [top, horizon].
export function skyColors(info) {
  if (!info.isNight) {
    const dusk = info.phase > 0.8 ? (info.phase - 0.8) / 0.2 : 0;
    return {
      top: mix('#7ec8f7', '#ff9a5c', dusk),
      horizon: mix('#cfeeff', '#ffd9a0', dusk),
    };
  }
  return { top: '#0b1030', horizon: '#1c2a52' };
}

function mix(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * f));
  return `rgb(${out[0]},${out[1]},${out[2]})`;
}
