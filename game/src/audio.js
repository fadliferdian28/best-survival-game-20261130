// Tiny WebAudio blips — no sound files, everything synthesized.
// Silent until the first user gesture creates the AudioContext.
export function newSfx() {
  return { ctx: null, enabled: true };
}

export function ensureAudio(sfx) {
  try {
    if (!sfx.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      sfx.ctx = new AC();
    }
    if (sfx.ctx.state === 'suspended') void sfx.ctx.resume();
  } catch {
    sfx.enabled = false;
  }
}

function blip(sfx, freq, dur, type, vol) {
  if (!sfx.enabled || !sfx.ctx) return;
  try {
    const t = sfx.ctx.currentTime;
    const osc = sfx.ctx.createOscillator();
    const gain = sfx.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.6), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(sfx.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch {
    // Sound is garnish; never let it break the game.
  }
}

export function playSfx(sfx, name) {
  if (name === 'gather') blip(sfx, 520, 0.12, 'triangle', 0.14);
  else if (name === 'craft') {
    blip(sfx, 330, 0.12, 'square', 0.08);
    setTimeout(() => blip(sfx, 495, 0.16, 'square', 0.08), 90);
  } else if (name === 'eat') blip(sfx, 660, 0.1, 'sine', 0.12);
  else if (name === 'hurt') blip(sfx, 140, 0.25, 'sawtooth', 0.14);
  else if (name === 'swing') blip(sfx, 880, 0.08, 'sine', 0.07);
}
