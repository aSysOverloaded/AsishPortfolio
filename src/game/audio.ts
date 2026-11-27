/* Tiny WebAudio synth: sound effects plus a looping chiptune. No audio files. */

export type Sfx =
  | "jump"
  | "djump"
  | "coin"
  | "stomp"
  | "hurt"
  | "chai"
  | "skill"
  | "open"
  | "checkpoint"
  | "finish"
  | "panic"
  | "slash";

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// C - G - Am - F, one bar each, eighth notes: bright and major for the daytime levels.
const CHORDS = [
  [60, 64, 67],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
];
const ARP = [0, 1, 2, 1, 0, 2, 1, 2];

export class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private timer: number | null = null;
  private nextNote = 0;
  private step = 0;
  muted = false;
  musicOn = true;

  /** Must be called from a user gesture. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.22;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  startMusic() {
    if (!this.ctx || this.timer !== null || !this.musicOn) return;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  destroy() {
    this.stopMusic();
    void this.ctx?.close();
    this.ctx = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const eighth = 60 / 132 / 2;
    while (this.nextNote < ctx.currentTime + 0.12) {
      const bar = Math.floor(this.step / 8) % 4;
      const i = this.step % 8;
      const chord = CHORDS[bar];
      const t = this.nextNote;
      // Pulsing bass on every eighth.
      this.voice(this.musicBus, "triangle", midi(chord[0] - 12), midi(chord[0] - 12), t, eighth * 0.9, 0.5);
      // Arpeggio two octaves up, sixteenths.
      for (let s = 0; s < 2; s++) {
        const note = chord[ARP[(i * 2 + s) % 8]] + 12;
        this.voice(this.musicBus, "square", midi(note), midi(note), t + (s * eighth) / 2, eighth * 0.35, 0.08);
      }
      // Hats on off-beats, kick-ish thump on beats.
      if (i % 2 === 1) this.noise(this.musicBus, t, 0.03, 0.12, 7000);
      if (i % 4 === 0) this.voice(this.musicBus, "sine", 140, 45, t, 0.12, 0.55);
      this.nextNote += eighth;
      this.step++;
    }
  }

  private voice(dest: AudioNode, type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dest: AudioNode, t: number, dur: number, vol: number, hp = 1000) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name: Sfx) {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t = ctx.currentTime;
    const m = this.master;
    const seq = (notes: number[], gap: number, type: OscillatorType = "square", vol = 0.18) =>
      notes.forEach((n, i) => this.voice(m, type, midi(n), midi(n), t + i * gap, gap * 1.6, vol));
    switch (name) {
      case "jump":
        this.voice(m, "square", 260, 620, t, 0.13, 0.16);
        break;
      case "djump":
        this.voice(m, "square", 420, 900, t, 0.11, 0.14);
        break;
      case "coin":
        seq([83, 88], 0.055, "square", 0.13);
        break;
      case "stomp":
        this.noise(m, t, 0.12, 0.35, 600);
        this.voice(m, "triangle", 220, 60, t, 0.16, 0.5);
        break;
      case "hurt":
        this.voice(m, "sawtooth", 420, 70, t, 0.32, 0.2);
        this.noise(m, t, 0.2, 0.2, 2000);
        break;
      case "chai":
        seq([72, 76, 79, 84, 88], 0.06, "square", 0.14);
        break;
      case "skill":
        seq([76, 81, 88], 0.07, "triangle", 0.3);
        break;
      case "open":
        seq([81, 88], 0.04, "square", 0.1);
        break;
      case "checkpoint":
        seq([72, 79, 84], 0.09, "triangle", 0.3);
        break;
      case "finish":
        seq([72, 76, 79, 84, 79, 84, 88, 91], 0.1, "square", 0.15);
        break;
      case "slash":
        this.noise(m, t, 0.09, 0.22, 3000);
        this.voice(m, "square", 900, 300, t, 0.08, 0.08);
        break;
      case "panic":
        this.voice(m, "sawtooth", 300, 40, t, 0.9, 0.25);
        this.noise(m, t, 0.6, 0.25, 300);
        break;
    }
  }
}

/** One synth for the whole site, so music and mute survive moving between the map and levels. */
export const synth = new Synth();
