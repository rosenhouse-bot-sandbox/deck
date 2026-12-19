import { SOUNDS, engineLevel } from './sound.js';

// Engine settings glide to each frame's values over about this many seconds, so they never click.
const GLIDE = 0.04;
const FADE = 0.08;
const VIBRATO_CENTS = 25;
const NOISE_LEVEL = 0.5;
// Players' engines are detuned by up to this many cents, so they do not add up in phase.
const SPREAD_CENTS = 15;

const silentEngines = { update() {}, mute() {}, stop() {} };

// Plays sound effects and engines with Web Audio. Everything goes through a compressor, so a
// pile-up of sounds in a four-player race cannot clip.
export function createAudio() {
  let graph = null;

  // The context starts on first use, since browsers may not allow audio before then.
  function start() {
    if (!graph) {
      let context;
      try {
        context = new AudioContext();
      } catch {
        return null;
      }
      const compressor = new DynamicsCompressorNode(context, { threshold: -3, knee: 0, ratio: 20, attack: 0.001, release: 0.2 });
      const master = new GainNode(context, { gain: 0.8 });
      master.connect(compressor).connect(context.destination);
      const noise = new AudioBuffer({ length: context.sampleRate, sampleRate: context.sampleRate });
      noise.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));
      graph = { context, master, noise };
      // Engines only change on animation frames, which stop in a hidden page.
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) context.suspend();
      });
    }
    if (graph.context.state !== 'running' && !document.hidden) graph.context.resume().catch(() => {});
    return graph;
  }

  const noiseSource = ({ context, noise }) => new AudioBufferSourceNode(context, { buffer: noise, loop: true });

  function playLayer(graph, layer, out) {
    const { context } = graph;
    const begin = context.currentTime + layer.at;
    const end = begin + layer.duration;
    const envelope = new GainNode(context, { gain: 0 });
    envelope.gain.setValueAtTime(0, begin);
    envelope.gain.linearRampToValueAtTime(layer.gain, begin + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.001, end);
    envelope.connect(out);

    let source;
    let pitched;
    if (layer.wave === 'noise') {
      source = noiseSource(graph);
      const band = new BiquadFilterNode(context, { type: 'bandpass', Q: 1.5 });
      source.connect(band).connect(envelope);
      pitched = band.frequency;
    } else {
      source = new OscillatorNode(context, { type: layer.wave });
      source.connect(envelope);
      pitched = source.frequency;
    }
    pitched.setValueAtTime(layer.from, begin);
    pitched.exponentialRampToValueAtTime(layer.to, end);
    source.start(begin);
    source.stop(end);
  }

  // One engine: an oscillator and a sub-octave through a low-pass filter, plus band-passed noise.
  function createEngine(graph, engine, pan, bus) {
    const { context } = graph;
    const out = new StereoPannerNode(context, { pan });
    out.connect(bus);

    const body = new GainNode(context, { gain: 0 });
    const chug = new GainNode(context, { gain: 1 - engine.chug });
    const filter = new BiquadFilterNode(context, { type: 'lowpass', Q: 2 });
    filter.connect(body).connect(chug).connect(out);
    const detune = (Math.random() * 2 - 1) * SPREAD_CENTS;
    const main = new OscillatorNode(context, { type: engine.wave, detune });
    const sub = new OscillatorNode(context, { type: 'sine', detune });
    const subLevel = new GainNode(context, { gain: 0.6 });
    main.connect(filter);
    sub.connect(subLevel).connect(filter);
    const sources = [main, sub];

    // The chug beats the volume at a rate that follows the pitch.
    let beat = null;
    if (engine.chug) {
      beat = new OscillatorNode(context, { type: 'sine' });
      beat.connect(new GainNode(context, { gain: engine.chug })).connect(chug.gain);
      sources.push(beat);
    }

    if (engine.vibrato) {
      const wobble = new OscillatorNode(context, { frequency: engine.vibrato });
      const depth = new GainNode(context, { gain: VIBRATO_CENTS });
      wobble.connect(depth);
      depth.connect(main.detune);
      depth.connect(sub.detune);
      sources.push(wobble);
    }

    const hiss = noiseSource(graph);
    const band = new BiquadFilterNode(context, { type: 'bandpass', Q: 1 });
    const hissLevel = new GainNode(context, { gain: 0 });
    hiss.connect(band).connect(hissLevel).connect(out);

    const now = context.currentTime;
    for (const source of sources) source.start(now);
    hiss.start(now, Math.random());

    return {
      update(sound) {
        const at = context.currentTime;
        main.frequency.setTargetAtTime(sound.frequency, at, GLIDE);
        sub.frequency.setTargetAtTime(sound.frequency / 2, at, GLIDE);
        beat?.frequency.setTargetAtTime(sound.frequency * engine.chug, at, GLIDE);
        filter.frequency.setTargetAtTime(sound.cutoff, at, GLIDE);
        body.gain.setTargetAtTime(sound.gain, at, GLIDE);
        band.frequency.setTargetAtTime(sound.noiseFrequency, at, GLIDE);
        hissLevel.gain.setTargetAtTime(sound.noise * NOISE_LEVEL, at, GLIDE);
      },
      stop(at) {
        for (const source of [...sources, hiss]) source.stop(at);
        main.onended = () => out.disconnect();
      },
    };
  }

  return {
    // iOS lets audio start only in a touch or click handler.
    unlock() {
      start();
    },

    // Plays a sound from `SOUNDS`. `pan` runs from -1 (left) to 1 (right).
    play(name, pan = 0) {
      const graph = start();
      if (!graph) return;
      const out = new StereoPannerNode(graph.context, { pan });
      out.connect(graph.master);
      for (const layer of SOUNDS[name]) playLayer(graph, layer, out);
    },

    // Starts one engine for each of `voices`, a list of { engine, pan }.
    // `update(sounds)` takes one `engineSound` per voice, and unmutes them.
    engines(voices) {
      if (!start()) return silentEngines;
      const { context } = graph;
      const bus = new GainNode(context, { gain: 0 });
      bus.connect(graph.master);
      const level = engineLevel(voices.length);
      const engines = voices.map(({ engine, pan }) => createEngine(graph, engine, pan, bus));
      let muted = true;
      const fadeTo = (gain) => bus.gain.setTargetAtTime(gain, context.currentTime, FADE);
      return {
        update(sounds) {
          start();
          if (muted) fadeTo(level);
          muted = false;
          sounds.forEach((sound, i) => engines[i].update(sound));
        },
        mute() {
          if (!muted) fadeTo(0);
          muted = true;
        },
        stop() {
          fadeTo(0);
          const end = context.currentTime + FADE * 5;
          for (const engine of engines) engine.stop(end);
        },
      };
    },
  };
}
