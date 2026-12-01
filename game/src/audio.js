// All sound is synthesised with WebAudio — no audio files, no network.
// Short oscillator / noise bursts for effects, plus a quiet pulsing bass line
// that starts on the first user gesture and stops when the game is muted.

const NOTE = {
  pickupBase: 620,
  dashSweep: 900,
  waveRoot: 220,
  overRoot: 174,
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.12;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function noise(dur, vol, filterFreq, slideTo) {
    if (!ctx || muted) return;
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
      if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
      src.stop(ctx.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  /** A soft bass pulse: root, fifth, root, octave — one bar per call, looped by timer. */
  function musicTick() {
    if (!ctx || muted) return;
    const roots = [45, 45, 43, 41]; // A2, A2, G2, F2
    const root = roots[musicStep % roots.length];
    musicStep += 1;
    const beat = 0.42;
    for (let i = 0; i < 4; i += 1) {
      const when = ctx.currentTime + i * beat;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(root + (i === 3 ? 12 : i === 1 ? 7 : 0)), when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(0.5, when + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, when + beat * 0.9);
        osc.connect(gain);
        gain.connect(musicGain);
        osc.start(when);
        osc.stop(when + beat);
      } catch {
        // Ignore.
      }
    }
  }

  return {
    /** Call from a user gesture; unlocks audio and starts the music loop. */
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!musicTimer) musicTimer = window.setInterval(musicTick, 1680);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get isMuted() {
      return muted;
    },
    pickup(combo) {
      if (!ensure()) return;
      const step = Math.min(combo, 8);
      tone(NOTE.pickupBase * Math.pow(1.059, step), 0.12, 'square', 0.16, NOTE.pickupBase * 1.5);
    },
    nearMiss() {
      if (!ensure()) return;
      tone(1180, 0.07, 'sine', 0.12, 1560);
    },
    dash() {
      if (!ensure()) return;
      noise(0.18, 0.22, NOTE.dashSweep, 240);
    },
    smash() {
      if (!ensure()) return;
      noise(0.22, 0.3, 700, 120);
      tone(180, 0.2, 'sawtooth', 0.18, 55);
    },
    hit() {
      if (!ensure()) return;
      noise(0.35, 0.4, 420, 90);
      tone(140, 0.35, 'sawtooth', 0.25, 40);
    },
    shield() {
      if (!ensure()) return;
      tone(520, 0.1, 'sine', 0.18, 780);
      tone(780, 0.14, 'sine', 0.14, 1040);
    },
    overdrive() {
      if (!ensure()) return;
      [523, 659, 784, 1046].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.14, 'triangle', 0.16), i * 70);
      });
    },
    wave() {
      if (!ensure()) return;
      [NOTE.waveRoot, NOTE.waveRoot * 1.25, NOTE.waveRoot * 1.5].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.22, 'triangle', 0.18), i * 90);
      });
    },
    gameOver() {
      if (!ensure()) return;
      [392, 311, 233, 174].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.3, 'triangle', 0.2), i * 160);
      });
    },
  };
}
