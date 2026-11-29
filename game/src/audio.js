// LUMEN DRIFT — sound, all synthesised with WebAudio, no audio files.
// One clear job: every zap, boom, chime and the bass-line music loop, plus mute.

export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.unlocked = false;
  }

  /** Create the context on the first user gesture (browsers require it). */
  unlock() {
    if (this.unlocked) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
      this.musicGain = this.context.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      this.unlocked = true;
      this.startMusic();
    } catch {
      this.context = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.context.currentTime, 0.02);
    }
  }

  /** A short oscillator blip with a pitch slide and a volume envelope. */
  blip(freqFrom, freqTo, duration, type, volume) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Filtered noise burst (explosions, hits). */
  noise(duration, volume, filterFreq) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  shoot() {
    this.blip(920, 240, 0.09, 'square', 0.10);
  }

  enemyDie() {
    this.noise(0.22, 0.28, 1400);
    this.blip(320, 60, 0.18, 'sawtooth', 0.14);
  }

  playerHit() {
    this.noise(0.3, 0.4, 900);
    this.blip(180, 40, 0.35, 'sawtooth', 0.25);
  }

  pickup() {
    this.blip(660, 660, 0.07, 'sine', 0.16);
    this.blip(990, 990, 0.10, 'sine', 0.16);
  }

  shard() {
    this.blip(1180, 1560, 0.08, 'sine', 0.10);
  }

  nova() {
    this.noise(0.7, 0.5, 700);
    this.blip(90, 28, 0.6, 'sine', 0.4);
  }

  dash() {
    this.noise(0.14, 0.16, 3200);
  }

  waveHorn() {
    this.blip(220, 440, 0.35, 'triangle', 0.2);
    this.blip(330, 660, 0.35, 'triangle', 0.14);
  }

  gameOver() {
    this.blip(392, 392, 0.25, 'triangle', 0.2);
    this.blip(311, 311, 0.25, 'triangle', 0.2);
    this.blip(233, 116, 0.6, 'triangle', 0.22);
  }

  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq, 0.3, 'triangle', 0.2), i * 130);
    });
  }

  /** A dark synthwave bass line: A minor, 8 steps, 132 BPM eighth notes. */
  startMusic() {
    if (this.musicTimer !== null || !this.context) return;
    const bass = [55, 55, 65.41, 55, 49, 49, 58.27, 73.42];
    const sparkle = [440, 0, 523.25, 0, 659.25, 0, 523.25, 392];
    this.musicTimer = window.setInterval(() => {
      if (!this.context || this.muted) return;
      const step = this.musicStep % 8;
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = bass[step];
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.5, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.25);
      const top = sparkle[step];
      if (top > 0) {
        const o2 = this.context.createOscillator();
        const g2 = this.context.createGain();
        o2.type = 'sine';
        o2.frequency.value = top;
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        o2.connect(g2);
        g2.connect(this.musicGain);
        o2.start(now);
        o2.stop(now + 0.22);
      }
      this.musicStep += 1;
    }, 227);
  }
}
