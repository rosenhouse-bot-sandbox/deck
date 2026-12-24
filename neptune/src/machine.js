import { bootFiles, DONE, SAVE } from './game.js';

function show(ci, canvas) {
  const context = canvas.getContext('2d');
  let image;
  const resize = () => {
    // The size is zero until DOSBox sets a video mode.
    if (!ci.width()) return;
    canvas.width = ci.width();
    canvas.height = ci.height();
    image = context.createImageData(canvas.width, canvas.height);
  };
  resize();
  ci.events().onFrameSize(resize);
  ci.events().onFrame((rgb, rgba) => {
    if (!image) resize();
    const source = rgb ?? rgba;
    const step = rgb ? 3 : 4;
    for (let i = 0, j = 0; j < image.data.length; i += step, j += 4) {
      image.data[j] = source[i];
      image.data[j + 1] = source[i + 1];
      image.data[j + 2] = source[i + 2];
      image.data[j + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  });
}

function play(ci, audio) {
  let next = 0;
  ci.events().onSoundPush((samples) => {
    // A backlog is dropped, so that sound does not lag behind the picture.
    if (audio.state !== 'running' || next > audio.currentTime + 0.3) return;
    const buffer = audio.createBuffer(1, samples.length, ci.soundFrequency());
    buffer.copyToChannel(samples, 0);
    const source = new AudioBufferSourceNode(audio, { buffer });
    source.connect(audio.destination);
    next = Math.max(next, audio.currentTime + 0.05);
    source.start(next);
    next += buffer.duration;
  });
}

const same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i]);

// Runs the game. `keep` receives the progress file each time the game changes it.
export async function boot({ files, save, canvas, audio, keep, done }) {
  emulators.pathPrefix = new URL('emu/', import.meta.url).href;
  const ci = await emulators.dosboxWorker(bootFiles(files, save));
  show(ci, canvas);
  play(ci, audio);

  let kept = save ?? files[SAVE];
  let reading = Promise.resolve();
  // Resolves to whether the latest progress is stored.
  const flush = () => {
    reading = reading.then(async () => {
      const bytes = await ci.fsReadFile(SAVE);
      if (!same(bytes, kept)) await keep(bytes);
      kept = bytes;
      return true;
    }).catch((error) => {
      console.error(error);
      return false;
    });
    return reading;
  };
  setInterval(flush, 1000);

  let output = '';
  let ended = false;
  ci.events().onStdout((text) => {
    output = (output + text).slice(-200);
    if (ended || !output.includes(DONE)) return;
    ended = true;
    done();
  });

  return { send: (key, down) => ci.sendKeyEvent(key, down), pause: () => ci.pause(), resume: () => ci.resume(), flush };
}
