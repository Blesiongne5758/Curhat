// Polyphonic Web Audio "Happy Birthday to You" + celebratory burst chimes

interface MelodyNote {
  freq: number;
  beats: number;
  chord?: number[];
}

const NOTE_FREQ = {
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
} as const;

// Classic "Happy Birthday to You" melody in F Major
const HAPPY_BIRTHDAY_MELODY: MelodyNote[] = [
  // Phrase 1: Hap-py Birth-day to you
  { freq: NOTE_FREQ.C4, beats: 0.75, chord: [NOTE_FREQ.F3, NOTE_FREQ.A3] },
  { freq: NOTE_FREQ.C4, beats: 0.25 },
  { freq: NOTE_FREQ.D4, beats: 1.0 },
  { freq: NOTE_FREQ.C4, beats: 1.0 },
  { freq: NOTE_FREQ.F4, beats: 1.0, chord: [NOTE_FREQ.F3, NOTE_FREQ.A3, NOTE_FREQ.C4] },
  { freq: NOTE_FREQ.E4, beats: 2.0, chord: [NOTE_FREQ.G3, NOTE_FREQ.C4] },

  // Phrase 2: Hap-py Birth-day to you
  { freq: NOTE_FREQ.C4, beats: 0.75 },
  { freq: NOTE_FREQ.C4, beats: 0.25 },
  { freq: NOTE_FREQ.D4, beats: 1.0 },
  { freq: NOTE_FREQ.C4, beats: 1.0 },
  { freq: NOTE_FREQ.G4, beats: 1.0, chord: [NOTE_FREQ.G3, NOTE_FREQ.Bb3, NOTE_FREQ.C4] },
  { freq: NOTE_FREQ.F4, beats: 2.0, chord: [NOTE_FREQ.F3, NOTE_FREQ.A3, NOTE_FREQ.C4] },

  // Phrase 3: Hap-py Birth-day dear friend
  { freq: NOTE_FREQ.C4, beats: 0.75 },
  { freq: NOTE_FREQ.C4, beats: 0.25 },
  { freq: NOTE_FREQ.C5, beats: 1.0, chord: [NOTE_FREQ.F3, NOTE_FREQ.A3, NOTE_FREQ.C4] },
  { freq: NOTE_FREQ.A4, beats: 1.0 },
  { freq: NOTE_FREQ.F4, beats: 1.0 },
  { freq: NOTE_FREQ.E4, beats: 1.0, chord: [NOTE_FREQ.Bb3, NOTE_FREQ.D4] },
  { freq: NOTE_FREQ.D4, beats: 2.0 },

  // Phrase 4: Hap-py Birth-day to you
  { freq: NOTE_FREQ.Bb4, beats: 0.75, chord: [NOTE_FREQ.Bb3, NOTE_FREQ.D4, NOTE_FREQ.F4] },
  { freq: NOTE_FREQ.Bb4, beats: 0.25 },
  { freq: NOTE_FREQ.A4, beats: 1.0, chord: [NOTE_FREQ.F3, NOTE_FREQ.A3, NOTE_FREQ.C4] },
  { freq: NOTE_FREQ.F4, beats: 1.0 },
  { freq: NOTE_FREQ.G4, beats: 1.0, chord: [NOTE_FREQ.G3, NOTE_FREQ.C4] },
  { freq: NOTE_FREQ.F4, beats: 2.6, chord: [NOTE_FREQ.F3, NOTE_FREQ.A3, NOTE_FREQ.C4] },
];

export type BirthdayAudioStatus = 'idle' | 'playing' | 'blocked' | 'finished' | 'muted';

export class BirthdayMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timers: number[] = [];
  private activeNodes: AudioNode[] = [];
  private status: BirthdayAudioStatus = 'idle';
  private onStatusChange?: (status: BirthdayAudioStatus) => void;

  constructor(onStatusChange?: (status: BirthdayAudioStatus) => void) {
    this.onStatusChange = onStatusChange;
  }

  private setStatus(next: BirthdayAudioStatus) {
    this.status = next;
    this.onStatusChange?.(next);
  }

  getStatus(): BirthdayAudioStatus {
    return this.status;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.34;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private clearScheduled() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.activeNodes = [];
  }

  private scheduleBellNote(ctx: AudioContext, dest: AudioNode, freq: number, startAt: number, dur: number) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startAt);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startAt);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.18, startAt);

    noteGain.gain.setValueAtTime(0.0001, startAt);
    noteGain.gain.linearRampToValueAtTime(0.45, startAt + 0.025);
    noteGain.gain.exponentialRampToValueAtTime(0.001, startAt + Math.max(0.2, dur * 1.15));

    osc1.connect(noteGain);
    osc2.connect(harmonicGain);
    harmonicGain.connect(noteGain);
    noteGain.connect(dest);

    osc1.start(startAt);
    osc2.start(startAt);
    const stopAt = startAt + Math.max(0.25, dur * 1.25);
    osc1.stop(stopAt);
    osc2.stop(stopAt);

    this.activeNodes.push(osc1, osc2, harmonicGain, noteGain);
  }

  private scheduleWarmChord(ctx: AudioContext, dest: AudioNode, freqs: number[], startAt: number, dur: number) {
    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const padGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      padGain.gain.setValueAtTime(0.0001, startAt);
      padGain.gain.linearRampToValueAtTime(0.075, startAt + 0.08);
      padGain.gain.exponentialRampToValueAtTime(0.0008, startAt + Math.max(0.4, dur));

      osc.connect(padGain);
      padGain.connect(dest);

      osc.start(startAt);
      osc.stop(startAt + Math.max(0.45, dur + 0.05));
      this.activeNodes.push(osc, padGain);
    });
  }

  triggerSparklePop() {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.status === 'muted') {
      return;
    }
    const now = this.ctx.currentTime;
    const sparkleFreqs = [880, 1174.66, 1396.91, 1760];
    sparkleFreqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
      this.activeNodes.push(osc, g);
    });
  }

  async play(): Promise<'playing' | 'blocked'> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      this.setStatus('blocked');
      return 'blocked';
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        this.setStatus('blocked');
        return 'blocked';
      }
    }

    if (ctx.state !== 'running') {
      this.setStatus('blocked');
      return 'blocked';
    }

    this.clearScheduled();
    this.masterGain.gain.setValueAtTime(0.36, ctx.currentTime);
    this.setStatus('playing');

    const beatSec = 0.46;
    let cursor = ctx.currentTime + 0.08;

    // Initial celebratory shimmer pop
    this.triggerSparklePop();

    HAPPY_BIRTHDAY_MELODY.forEach((note) => {
      const dur = note.beats * beatSec;
      this.scheduleBellNote(ctx, this.masterGain!, note.freq, cursor, dur);
      if (note.chord) {
        this.scheduleWarmChord(ctx, this.masterGain!, note.chord, cursor, dur * 2.2);
      }
      cursor += dur;
    });

    const totalMs = Math.ceil((cursor - ctx.currentTime) * 1000) + 150;
    const endTimer = window.setTimeout(() => {
      if (this.status === 'playing') {
        this.setStatus('finished');
      }
    }, totalMs);
    this.timers.push(endTimer);

    return 'playing';
  }

  mute() {
    this.clearScheduled();
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {
        // Ignore gain set failure
      }
    }
    this.setStatus('muted');
  }

  dispose() {
    this.clearScheduled();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
  }
}
