// Procedural sounds, all synthesized with WebAudio: no audio files to ship.
// The AudioContext is created lazily on the first player gesture, so the page
// never tries to play before the browser allows it.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    } catch {
      context = null;
    }
    return context;
  }

  /** A short sine blip that slides from `from` Hz to `to` Hz over `seconds`. */
  function blip(from, to, seconds, volume, when = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  /** A soft noise burst, used for the dash whoosh. */
  function whoosh(seconds, volume) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, start);
    filter.frequency.exponentialRampToValueAtTime(2400, start + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }

  return {
    /** Called on the first gesture so later sounds are allowed. */
    unlock() {
      ensure();
    },
    /** Pickup chime: the pitch climbs with the combo. */
    pickup(combo) {
      const base = 520 * Math.pow(1.059463, Math.min(combo, 8));
      blip(base, base * 1.5, 0.14, 0.16);
      blip(base * 2, base * 3, 0.1, 0.06, 0.02);
    },
    dash() {
      whoosh(0.16, 0.12);
    },
    /** A bat banished by a dash: a bright two-note ping. */
    banish() {
      blip(740, 1480, 0.16, 0.18);
      blip(1108, 2216, 0.12, 0.08, 0.05);
    },
    hit() {
      blip(220, 55, 0.3, 0.28);
    },
    /** Wave-up arpeggio: three rising notes. */
    wave() {
      blip(392, 392, 0.1, 0.12);
      blip(523, 523, 0.1, 0.12, 0.09);
      blip(659, 659, 0.14, 0.12, 0.18);
    },
    gameOver() {
      blip(392, 392, 0.22, 0.14);
      blip(311, 311, 0.22, 0.14, 0.2);
      blip(233, 116, 0.5, 0.16, 0.4);
    },
  };
}
