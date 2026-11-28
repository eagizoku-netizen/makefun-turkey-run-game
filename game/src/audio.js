// Tiny self-made sounds, all synthesized with WebAudio — no audio files, no network.
// A short blip per event; the jingles are a few notes played in sequence.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function note(frequency, start, duration, type, volume) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + start);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(ctx.currentTime + start);
    oscillator.stop(ctx.currentTime + start + duration + 0.05);
  }

  return {
    /** Call from any user gesture so the browser lets audio start. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      note(320, 0, 0.14, 'square', 0.06);
      note(520, 0.05, 0.12, 'square', 0.05);
    },
    dash() {
      note(180, 0, 0.1, 'sawtooth', 0.05);
      note(420, 0.06, 0.12, 'sawtooth', 0.05);
    },
    pickup() {
      note(660, 0, 0.09, 'sine', 0.08);
      note(880, 0.07, 0.12, 'sine', 0.08);
    },
    hide() {
      note(240, 0, 0.16, 'triangle', 0.06);
      note(180, 0.08, 0.16, 'triangle', 0.05);
    },
    hit() {
      note(140, 0, 0.22, 'sawtooth', 0.1);
      note(90, 0.1, 0.25, 'sawtooth', 0.09);
    },
    caught() {
      [392, 330, 262, 196].forEach((frequency, index) => note(frequency, index * 0.16, 0.2, 'triangle', 0.09));
    },
    escaped() {
      [523, 659, 784, 1047].forEach((frequency, index) => note(frequency, index * 0.13, 0.22, 'sine', 0.09));
    },
    stage() {
      note(523, 0, 0.1, 'sine', 0.07);
      note(784, 0.09, 0.16, 'sine', 0.07);
    },
  };
}
