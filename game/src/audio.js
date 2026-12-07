// All sounds are synthesized with WebAudio — no audio files, no network.
// The context is created lazily on the first user gesture, so browsers that
// block autoplay never throw.

function makeNoiseBuffer(context) {
  const length = context.sampleRate;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createAudio() {
  let context = null;
  let noise = null;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      noise = makeNoiseBuffer(context);
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, volume = 0.3, when = 0 }) {
    if (!ensure()) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function noiseBurst({ duration = 0.12, volume = 0.4, filterFreq = 800, when = 0, type = 'lowpass' }) {
    if (!ensure()) return;
    const t0 = context.currentTime + when;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
    source.stop(t0 + duration + 0.05);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    /** A boot thump when the ball is kicked. */
    kick(power = 1) {
      noiseBurst({ duration: 0.09, volume: 0.35 * power + 0.1, filterFreq: 500 });
      tone({ freq: 130, endFreq: 55, type: 'triangle', duration: 0.12, volume: 0.4 * power });
    },
    /** A short referee whistle: one blast, or two for full time. */
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i += 1) {
        const when = i * 0.28;
        tone({ freq: 2350, type: 'square', duration: 0.22, volume: 0.12, when });
        tone({ freq: 2470, type: 'square', duration: 0.22, volume: 0.08, when });
      }
    },
    /** The crowd swells after a goal: noise rising through a band filter. */
    cheer() {
      noiseBurst({ duration: 1.6, volume: 0.5, filterFreq: 1200, type: 'bandpass' });
      tone({ freq: 392, endFreq: 784, type: 'triangle', duration: 0.5, volume: 0.16, when: 0.05 });
      tone({ freq: 523, endFreq: 1046, type: 'triangle', duration: 0.5, volume: 0.12, when: 0.12 });
    },
    /** A soft blip for menu presses. */
    click() {
      tone({ freq: 660, endFreq: 880, type: 'sine', duration: 0.07, volume: 0.18 });
    },
    /** A dull thud when the keeper parries a shot. */
    parry() {
      noiseBurst({ duration: 0.14, volume: 0.45, filterFreq: 350 });
      tone({ freq: 90, endFreq: 45, type: 'triangle', duration: 0.16, volume: 0.4 });
    },
  };
}
