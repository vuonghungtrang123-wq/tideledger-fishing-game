export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.lastReelClick = 0;
  }

  ensure() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    if (this.context?.state === "suspended") this.context.resume();
    return this.context;
  }

  tone(frequency, duration = 0.12, type = "sine", gain = 0.045, slide = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration = 0.18, gain = 0.035, filterFrequency = 900) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = filterFrequency;
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start();
  }

  play(event) {
    if (!event) return;
    if (event.type === "cast") this.noise(0.22, 0.025, 1400);
    if (event.type === "splash") this.noise(0.28, 0.05, 700);
    if (event.type === "nibble") this.tone(520, 0.07, "sine", 0.025, 120);
    if (event.type === "bite") {
      this.tone(880, 0.1, "triangle", 0.06, 260);
      setTimeout(() => this.tone(1180, 0.12, "triangle", 0.05), 70);
    }
    if (event.type === "hook") this.tone(240, 0.16, "sawtooth", 0.035, 180);
    if (event.type === "warning") this.tone(392, 0.09, "square", 0.022);
    if (event.type === "surge") this.noise(0.32, 0.045, 500);
    if (event.type === "catch") {
      [523, 659, 784, 1046].forEach((note, index) => {
        setTimeout(() => this.tone(note, 0.16, "triangle", 0.05), index * 85);
      });
    }
    if (event.type === "escape" || event.type === "miss") this.tone(220, 0.22, "sine", 0.04, -90);
    if (event.type === "sell" || event.type === "buy") {
      this.tone(988, 0.08, "triangle", 0.045);
      setTimeout(() => this.tone(1318, 0.1, "triangle", 0.04), 65);
    }
    if (event.type === "select") this.tone(660, 0.05, "sine", 0.018);
    if (event.type === "denied") this.tone(180, 0.12, "square", 0.025);
  }

  reelTick(tension) {
    const now = performance.now();
    if (now - this.lastReelClick < 95) return;
    this.lastReelClick = now;
    this.tone(320 + tension * 4, 0.025, "square", 0.012);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
