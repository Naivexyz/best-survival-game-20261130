// Emberfall Vale — sound, synthesized with WebAudio: no audio files, no
// network. A pluck for pickups, a thud for hits, a howl for the night.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  pickup() { tone(660, 0.12, 'sine', 0.12, 990); },
  chop() { tone(180, 0.08, 'square', 0.08, 120); },
  craft() { tone(520, 0.1, 'triangle', 0.12); setTimeout(() => tone(780, 0.14, 'triangle', 0.12), 90); },
  hurt() { tone(140, 0.25, 'sawtooth', 0.14, 70); },
  wolf() { tone(320, 0.7, 'sawtooth', 0.05, 520); },
  eat() { tone(440, 0.08, 'sine', 0.1, 330); },
  dawn() { tone(392, 0.3, 'triangle', 0.1, 587); },
  click() { tone(880, 0.05, 'sine', 0.07); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
