// Each color has its own note. Any of them sound good together.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28];
const noteOf = (step) => 261.63 * 2 ** (SCALE[step] / 12);

// Each tone glides `from` one frequency `to` another.
export const SOUNDS = {
  color: (step) => [{ from: noteOf(step), to: noteOf(step), length: 0.35, level: 0.3 }],
  pick: () => [0, 2, 4].map((step, i) => ({ from: noteOf(step), to: noteOf(step), at: i * 0.07, length: 0.25, level: 0.25 })),
  back: () => [{ from: 420, to: 260, length: 0.16, level: 0.25 }],
  undo: () => [{ from: 300, to: 520, length: 0.14, level: 0.22 }],
  pipe: () => [
    { from: 520, to: 180, at: 1.1, length: 0.35, level: 0.35 },
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ from: 150 + (i % 2) * 40, to: 210 + (i % 2) * 40, at: 1.45 + i * 0.26, length: 0.2, level: 0.3 })),
  ],
  splash: () => [
    { from: 180, to: 900, length: 0.18, level: 0.4 },
    ...[4, 5, 7, 9].map((step, i) => ({ from: noteOf(step), to: noteOf(step), at: 0.15 + i * 0.09, length: 0.4, level: 0.25 })),
  ],
  fish: () => [
    { from: 420, to: 1100, length: 0.16, level: 0.28 },
    { from: 500, to: 1400, at: 0.14, length: 0.16, level: 0.22 },
  ],
  food: () => [{ from: 900, to: 420, length: 0.09, level: 0.2 }],
  eat: () => [{ from: 260, to: 620, length: 0.07, level: 0.2 }],
};

export function createSound() {
  let context;
  return {
    // Browsers allow sound only after a tap.
    unlock() {
      context ??= new AudioContext();
      if (context.state !== 'running') context.resume().catch(console.warn);
    },
    play(name, ...details) {
      if (!context) return;
      for (const { from, to, at = 0, length, level } of SOUNDS[name](...details)) {
        const begin = context.currentTime + at;
        const end = begin + length;
        const tone = new OscillatorNode(context, { type: 'sine', frequency: from });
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
