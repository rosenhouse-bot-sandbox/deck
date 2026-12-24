// Taps everything the page sends to its speakers, and returns how loud it is.
export function tapSpeakers() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) {
      window.speakers ??= new AnalyserNode(target.context, { fftSize: 2048 });
      connect.call(this, window.speakers);
    }
    return connect.call(this, target, ...rest);
  };
  // Counts the sources that are playing, or waiting to.
  window.sources = 0;
  window.started = 0;
  const start = AudioScheduledSourceNode.prototype.start;
  AudioScheduledSourceNode.prototype.start = function (...args) {
    window.sources++;
    window.started++;
    this.addEventListener('ended', () => window.sources--);
    return start.apply(this, args);
  };
  window.loudness = () => {
    const samples = new Float32Array(2048);
    window.speakers?.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
  };
}
