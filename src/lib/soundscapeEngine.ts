/**
 * Calming Web Audio Soundscape Engine for Lunea
 * Generates soothing harmonic drones, soft rain noise, and gentle chimes
 * to comfort users during stress, anxiety, journaling, or relaxation.
 */

export type SoundscapePresetId = 'rain_piano' | 'ocean_432' | 'night_lofi' | 'breath_calm';

export interface SoundscapePreset {
  id: SoundscapePresetId;
  title: string;
  subtitle: string;
  moodLabel: string;
  chordHz: number[];
  noiseCutoffHz: number;
  noiseGain: number;
}

export const SOUNDSCAPE_PRESETS: SoundscapePreset[] = [
  {
    id: 'rain_piano',
    title: 'Hujan Sore & Hangat',
    subtitle: 'Rintik hujan lembut dengan nada penenang hati',
    moodLabel: 'Rileks',
    chordHz: [220, 277.18, 329.63, 440],
    noiseCutoffHz: 900,
    noiseGain: 0.08,
  },
  {
    id: 'ocean_432',
    title: 'Ombak Tenang 432Hz',
    subtitle: 'Gelombang lembut untuk melepas beban pikiran',
    moodLabel: 'Damai',
    chordHz: [216, 272.1, 324, 432],
    noiseCutoffHz: 520,
    noiseGain: 0.11,
  },
  {
    id: 'night_lofi',
    title: 'Malam Sunyi Lo-Fi',
    subtitle: 'Akord senja pelan sebelum istirahat tidur',
    moodLabel: 'Hangat',
    chordHz: [196, 246.94, 293.66, 369.99],
    noiseCutoffHz: 680,
    noiseGain: 0.04,
  },
  {
    id: 'breath_calm',
    title: 'Ruang Napas Pelan',
    subtitle: 'Frekuensi stabil untuk menemani latihan napas 4-7-8',
    moodLabel: 'Fokus',
    chordHz: [174, 261.63, 349.23],
    noiseCutoffHz: 420,
    noiseGain: 0.05,
  },
];

export class CalmingSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscList: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;
  private chimeTimer: number | null = null;
  private activePreset: SoundscapePresetId | null = null;
  private volume = 0.6;

  private ensureCtx(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(percent: number) {
    this.volume = Math.max(0, Math.min(1, percent / 100));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getActivePreset(): SoundscapePresetId | null {
    return this.activePreset;
  }

  public start(presetId: SoundscapePresetId) {
    this.stop();
    const preset = SOUNDSCAPE_PRESETS.find((p) => p.id === presetId) || SOUNDSCAPE_PRESETS[0];
    const ctx = this.ensureCtx();
    const out = this.masterGain!;
    this.activePreset = preset.id;

    // Gentle warm harmonic pad
    preset.chordHz.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      gain.gain.value = 0.001;
      gain.gain.exponentialRampToValueAtTime(0.035 / (idx * 0.4 + 1), ctx.currentTime + 1.4);
      osc.connect(gain);
      gain.connect(out);
      osc.start();
      this.oscList.push(osc);
    });

    // Soft filtered pink-ish rain/ocean noise bed
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.06;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = preset.noiseCutoffHz;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = preset.noiseGain;

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(out);
    noise.start();
    this.noiseSource = noise;

    // Subtle periodic warm chime notes
    let step = 0;
    this.chimeTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const note = preset.chordHz[step % preset.chordHz.length] * 2;
      step += 1;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.exponentialRampToValueAtTime(0.03, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.7);
    }, 3400);
  }

  public stop() {
    this.activePreset = null;
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    this.oscList.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore
      }
    });
    this.oscList = [];
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // Ignore
      }
      this.noiseSource = null;
    }
  }
}
