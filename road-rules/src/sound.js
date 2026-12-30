const NOTES = { c: 523.25, d: 587.33, e: 659.25, g: 783.99, c2: 1046.5 };
const note = (name, at, length = 0.3, level = 0.22) => ({ from: NOTES[name], to: NOTES[name], at, length, level });
const honk = (at, length) => [349.23, 440].map((from) => ({ type: 'sawtooth', from, to: from * 0.97, at, length, level: 0.13 }));

// Each tone glides `from` one frequency `to` another.
export const SOUNDS = {
  ask: [note('e', 0, 0.16), note('g', 0.12, 0.3)],
  pick: [{ from: 440, to: 660, length: 0.1, level: 0.22 }],
  oops: [...honk(0, 0.16), ...honk(0.22, 0.34)],
  done: ['c', 'e', 'g', 'c2'].map((name, i) => note(name, i * 0.1, i === 3 ? 0.6 : 0.3)),
  win: ['c', 'e', 'g', 'e', 'g', 'c2'].map((name, i) => note(name, i * 0.14, i === 5 ? 0.9 : 0.3)),
  siren: [0, 0.8].flatMap((at) => [{ from: 520, to: 940, at, length: 0.4, level: 0.12 }, { from: 940, to: 520, at: at + 0.4, length: 0.4, level: 0.12 }]),
  train: [[0, 0.35], [0.5, 0.9]].flatMap(([at, length]) => [311.13, 392, 466.16].map((from) => ({ type: 'triangle', from, to: from * 0.98, at, length, level: 0.12 }))),
  drive: [{ type: 'triangle', from: 90, to: 190, length: 0.7, level: 0.25 }, { type: 'triangle', from: 190, to: 110, at: 0.7, length: 0.7, level: 0.22 }],
};

export function createSound() {
  let context;
  return {
    // Browsers allow sound only after a tap.
    unlock() {
      context ??= new AudioContext();
      if (context.state !== 'running') context.resume().catch(console.warn);
    },
    play(name) {
      if (!context) return;
      for (const { type = 'sine', from, to, at = 0, length, level } of SOUNDS[name]) {
        const begin = context.currentTime + at;
        const end = begin + length;
        const tone = new OscillatorNode(context, { type, frequency: from });
        tone.frequency.setValueAtTime(from, begin);
        tone.frequency.exponentialRampToValueAtTime(to, end);
        const volume = new GainNode(context, { gain: 0 });
        volume.gain.setValueAtTime(0, begin);
        volume.gain.linearRampToValueAtTime(level, begin + 0.012);
        volume.gain.exponentialRampToValueAtTime(0.001, end);
        tone.connect(volume).connect(context.destination);
        tone.start(begin);
        tone.stop(end);
      }
    },
  };
}
