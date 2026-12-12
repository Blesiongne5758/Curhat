import { useCallback, useEffect, useRef, useState } from 'react';

export type MicStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'muted'
  | 'denied'
  | 'unavailable';

export type SoundMode = 'podcast' | 'karaoke';

export type MixerSceneId =
  | 'natural'
  | 'warm-broadcast'
  | 'karaoke-concert'
  | 'crisp-podcast';

export type VoiceFilterPresetId =
  | 'bypass'
  | 'studio-clear'
  | 'warm-radio'
  | 'telephone-lofi'
  | 'megaphone-stage'
  | 'whisper-soft';

export type VoiceChangerPresetId =
  | 'normal'
  | 'deep-baritone'
  | 'bright-anime'
  | 'chipmunk'
  | 'robot'
  | 'echo-ghost'
  | 'radio-retro'
  | 'custom';

export interface AudioDspSettings {
  // Digital Sound Engineering Mixer
  mixerScene: MixerSceneId;
  eqLowDb: number; // -12..+12 dB (120Hz shelf)
  eqMidDb: number; // -12..+12 dB (1.2kHz peaking)
  eqHighDb: number; // -12..+12 dB (4.8kHz shelf)
  compressorEnabled: boolean;
  compressorAmount: number; // 0..100
  reverbLevel: number; // 0..100
  musicLevel: number; // 0..100
  // Voice Digital Sound Filter
  highPassHz: number; // 20 | 80 | 120 | 180 Hz
  deEsserAmount: number; // 0..100
  voiceFilterPreset: VoiceFilterPresetId;
  // Digital Voice Changer (Pengubah Suara Digital)
  voiceChangerPreset: VoiceChangerPresetId;
  pitchSemitones: number; // -12..+12
  formantBrightness: number; // -100..+100
  robotModHz: number; // 0..120 Hz (0 = off)
}

export function getDefaultDspSettings(mode: SoundMode): AudioDspSettings {
  if (mode === 'karaoke') {
    return {
      mixerScene: 'karaoke-concert',
      eqLowDb: 2,
      eqMidDb: 0,
      eqHighDb: 4,
      compressorEnabled: true,
      compressorAmount: 55,
      reverbLevel: 42,
      musicLevel: 75,
      highPassHz: 80,
      deEsserAmount: 30,
      voiceFilterPreset: 'studio-clear',
      voiceChangerPreset: 'normal',
      pitchSemitones: 0,
      formantBrightness: 0,
      robotModHz: 0,
    };
  }
  return {
    mixerScene: 'warm-broadcast',
    eqLowDb: 3,
    eqMidDb: 1,
    eqHighDb: 3,
    compressorEnabled: true,
    compressorAmount: 65,
    reverbLevel: 12,
    musicLevel: 65,
    highPassHz: 100,
    deEsserAmount: 35,
    voiceFilterPreset: 'studio-clear',
    voiceChangerPreset: 'normal',
    pitchSemitones: 0,
    formantBrightness: 0,
    robotModHz: 0,
  };
}

export interface UseAudioSystemOptions {
  mode: SoundMode;
  initialMicGain?: number;
  initialEchoLevel?: number;
  initialSpeakerVolume?: number;
}

export interface AudioSystemState {
  // Mic state
  micStatus: MicStatus;
  micError: string | null;
  micLevel: number;
  micGain: number;
  micMonitorEnabled: boolean;
  // Speaker / Sound system state
  speakerEnabled: boolean;
  speakerVolume: number;
  speakerLevel: number;
  echoLevel: number;
  audioContextState: AudioContextState | 'uninitialized';
  isLoopPlaying: boolean;
  lastTestPlayedAt: number | null;
  // Digital Sound Engineering Mixer, Voice Filter & Voice Changer
  dsp: AudioDspSettings;
  pitchEngineReady: boolean;
  // Pre-broadcast voice test recording & playback
  voiceTestState: 'idle' | 'recording' | 'ready' | 'playing';
  voiceTestDurationSec: number;
  voiceTestUrl: string | null;
  voiceTestError: string | null;
  // Actions
  enableMic: () => Promise<MediaStream | null>;
  disableMic: () => void;
  toggleMic: () => Promise<void>;
  toggleMicMute: () => void;
  setMicGain: (val: number) => void;
  setMicMonitorEnabled: (enabled: boolean) => void;
  toggleSpeaker: () => void;
  setSpeakerEnabled: (enabled: boolean) => void;
  setSpeakerVolume: (val: number) => void;
  setEchoLevel: (val: number) => void;
  updateDsp: (patch: Partial<AudioDspSettings>) => void;
  applyMixerScene: (scene: MixerSceneId) => void;
  applyVoiceFilterPreset: (preset: VoiceFilterPresetId) => void;
  applyVoiceChangerPreset: (preset: VoiceChangerPresetId) => void;
  resetDsp: () => void;
  playTestSound: () => Promise<void>;
  startVoiceTestRecording: () => Promise<void>;
  stopVoiceTestRecording: () => void;
  toggleVoiceTestPlayback: () => Promise<void>;
  clearVoiceTest: () => void;
  setPlaybackActive: (active: boolean) => Promise<void>;
  getCaptureStream: () => Promise<MediaStream | null>;
}

const PITCH_WORKLET_NAME = 'lunea-pitch-shifter';

const PITCH_WORKLET_CODE = `
class LuneaPitchShifterProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      {
        name: 'semitones',
        defaultValue: 0,
        minValue: -12,
        maxValue: 12,
        automationRate: 'k-rate',
      },
    ];
  }

  constructor() {
    super();
    this.bufSize = 4096;
    this.winSize = 1536;
    this.buffers = [new Float32Array(this.bufSize), new Float32Array(this.bufSize)];
    this.writeIdx = 0;
    this.phase = 0;
  }

  readLinear(buf, idx) {
    const wrapped = ((idx % this.bufSize) + this.bufSize) % this.bufSize;
    const i0 = Math.floor(wrapped);
    const i1 = (i0 + 1) % this.bufSize;
    const frac = wrapped - i0;
    return buf[i0] + frac * (buf[i1] - buf[i0]);
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !output || output.length === 0) {
      return true;
    }

    const semitones = parameters.semitones[0] || 0;
    const bypass = Math.abs(semitones) < 0.05;
    const pitchRatio = Math.pow(2, semitones / 12);
    const phaseStep = (1 - pitchRatio) / this.winSize;
    const numChannels = Math.min(input.length, output.length, 2);
    const frames = input[0].length;

    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        this.buffers[ch][this.writeIdx] = input[ch][i];
      }

      if (bypass) {
        for (let ch = 0; ch < numChannels; ch++) {
          output[ch][i] = input[ch][i];
        }
      } else {
        const p1 = this.phase;
        const p2 = p1 + 0.5 >= 1 ? p1 - 0.5 : p1 + 0.5;
        const w1 = 0.5 * (1 - Math.cos(2 * Math.PI * p1));
        const w2 = 0.5 * (1 - Math.cos(2 * Math.PI * p2));
        const d1 = p1 * this.winSize + 64;
        const d2 = p2 * this.winSize + 64;

        for (let ch = 0; ch < numChannels; ch++) {
          const s1 = this.readLinear(this.buffers[ch], this.writeIdx - d1);
          const s2 = this.readLinear(this.buffers[ch], this.writeIdx - d2);
          output[ch][i] = s1 * w1 + s2 * w2;
        }

        this.phase += phaseStep;
        if (this.phase >= 1) this.phase -= Math.floor(this.phase);
        if (this.phase < 0) this.phase += Math.ceil(-this.phase);
      }

      this.writeIdx = (this.writeIdx + 1) % this.bufSize;
    }

    if (output.length > numChannels) {
      for (let ch = numChannels; ch < output.length; ch++) {
        output[ch].set(output[0]);
      }
    }

    return true;
  }
}

registerProcessor('${PITCH_WORKLET_NAME}', LuneaPitchShifterProcessor);
`;

function createSoftClipCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  if (drive <= 0.01) {
    for (let i = 0; i < samples; i++) {
      curve[i] = (i * 2) / (samples - 1) - 1;
    }
    return curve;
  }
  const k = drive * 32;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

function createStudioImpulseBuffer(ctx: AudioContext): AudioBuffer {
  const durationSec = 1.35;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const envelope = Math.pow(1 - t, 2.6);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.55 + white * 0.45;
      data[i] = lp * envelope * 0.55;
    }
  }
  return impulse;
}

function computeRmsLevel(analyser: AnalyserNode, buffer: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(buffer);
  let sumSquares = 0;
  for (let i = 0; i < buffer.length; i++) {
    const normalized = (buffer[i] - 128) / 128;
    sumSquares += normalized * normalized;
  }
  const rms = Math.sqrt(sumSquares / buffer.length);
  return Math.min(100, Math.round(rms * 260));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function useAudioSystem(options: UseAudioSystemOptions): AudioSystemState {
  const {
    mode,
    initialMicGain = 80,
    initialEchoLevel = 35,
    initialSpeakerVolume = 75,
  } = options;

  const storageKey = `lunea_dsp_${mode}_v1`;

  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [micError, setMicError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [micGain, setMicGainState] = useState(initialMicGain);
  const [micMonitorEnabled, setMicMonitorEnabledState] = useState(false);

  const [speakerEnabled, setSpeakerEnabledState] = useState(true);
  const [speakerVolume, setSpeakerVolumeState] = useState(initialSpeakerVolume);
  const [speakerLevel, setSpeakerLevel] = useState(0);
  const [echoLevel, setEchoLevelState] = useState(initialEchoLevel);
  const [audioContextState, setAudioContextState] = useState<AudioContextState | 'uninitialized'>('uninitialized');
  const [isLoopPlaying, setIsLoopPlaying] = useState(false);
  const [lastTestPlayedAt, setLastTestPlayedAt] = useState<number | null>(null);
  const [pitchEngineReady, setPitchEngineReady] = useState(false);

  const [dsp, setDspState] = useState<AudioDspSettings>(() => {
    const defaults = getDefaultDspSettings(mode);
    if (typeof window === 'undefined') return defaults;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<AudioDspSettings>;
      return { ...defaults, ...parsed };
    } catch {
      return defaults;
    }
  });

  const [voiceTestState, setVoiceTestState] = useState<'idle' | 'recording' | 'ready' | 'playing'>('idle');
  const [voiceTestDurationSec, setVoiceTestDurationSec] = useState(0);
  const [voiceTestUrl, setVoiceTestUrl] = useState<string | null>(null);
  const [voiceTestError, setVoiceTestError] = useState<string | null>(null);

  // Refs for Web Audio master graph
  const ctxRef = useRef<AudioContext | null>(null);
  const workletLoadedRef = useRef(false);
  const workletLoadingPromiseRef = useRef<Promise<boolean> | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const musicBusGainRef = useRef<GainNode | null>(null);
  const masterLimiterRef = useRef<DynamicsCompressorNode | null>(null);
  const masterAnalyserRef = useRef<AnalyserNode | null>(null);

  // Mic + DSP chain refs
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const highPassNodeRef = useRef<BiquadFilterNode | null>(null);
  const deEsserNodeRef = useRef<BiquadFilterNode | null>(null);
  const voiceFilterBandRef = useRef<BiquadFilterNode | null>(null);
  const voiceFilterToneRef = useRef<BiquadFilterNode | null>(null);
  const voiceDriveNodeRef = useRef<WaveShaperNode | null>(null);
  const eqLowNodeRef = useRef<BiquadFilterNode | null>(null);
  const eqMidNodeRef = useRef<BiquadFilterNode | null>(null);
  const eqHighNodeRef = useRef<BiquadFilterNode | null>(null);
  const pitchNodeRef = useRef<AudioWorkletNode | GainNode | null>(null);
  const formantNodeRef = useRef<BiquadFilterNode | null>(null);
  const robotModGainRef = useRef<GainNode | null>(null);
  const robotOscRef = useRef<OscillatorNode | null>(null);
  const robotDepthRef = useRef<GainNode | null>(null);
  const compressorNodeRef = useRef<DynamicsCompressorNode | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const processedDryGainRef = useRef<GainNode | null>(null);
  const monitorDryGainRef = useRef<GainNode | null>(null);
  const reverbConvolverRef = useRef<ConvolverNode | null>(null);
  const reverbMonitorGainRef = useRef<GainNode | null>(null);
  const reverbDestGainRef = useRef<GainNode | null>(null);
  const echoDelayRef = useRef<DelayNode | null>(null);
  const echoFeedbackRef = useRef<GainNode | null>(null);
  const echoMonitorGainRef = useRef<GainNode | null>(null);
  const echoDestGainRef = useRef<GainNode | null>(null);

  // Voice test recording/playback refs
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceRecordTimerRef = useRef<number | null>(null);
  const voiceTestAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceTestUrlRef = useRef<string | null>(null);

  // Loop scheduler refs
  const loopIntervalRef = useRef<number | null>(null);
  const loopStepRef = useRef(0);
  const meterRafRef = useRef<number | null>(null);

  // Latest values in refs
  const speakerEnabledRef = useRef(speakerEnabled);
  const speakerVolumeRef = useRef(speakerVolume);
  const micGainRef = useRef(micGain);
  const echoLevelRef = useRef(echoLevel);
  const micMonitorRef = useRef(micMonitorEnabled);
  const micStatusRef = useRef(micStatus);
  const dspRef = useRef(dsp);

  speakerEnabledRef.current = speakerEnabled;
  speakerVolumeRef.current = speakerVolume;
  micGainRef.current = micGain;
  echoLevelRef.current = echoLevel;
  micMonitorRef.current = micMonitorEnabled;
  micStatusRef.current = micStatus;
  dspRef.current = dsp;

  const syncGainNodes = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    const curDsp = dspRef.current;

    if (masterGainRef.current) {
      const targetMaster = speakerEnabledRef.current
        ? clamp(speakerVolumeRef.current / 100, 0, 1) * 0.92
        : 0;
      masterGainRef.current.gain.setTargetAtTime(targetMaster, now, 0.03);
    }

    if (musicBusGainRef.current) {
      const targetMusic = clamp(curDsp.musicLevel / 100, 0, 1);
      musicBusGainRef.current.gain.setTargetAtTime(targetMusic, now, 0.03);
    }

    if (micGainNodeRef.current) {
      const targetMic =
        micStatusRef.current === 'active'
          ? clamp((micGainRef.current / 100) * 1.45, 0, 1.7)
          : 0;
      micGainNodeRef.current.gain.setTargetAtTime(targetMic, now, 0.025);
    }

    // 1. Voice Digital Sound Filter chain
    if (highPassNodeRef.current) {
      highPassNodeRef.current.type = 'highpass';
      highPassNodeRef.current.frequency.setTargetAtTime(
        clamp(curDsp.highPassHz, 20, 400),
        now,
        0.025
      );
    }

    if (deEsserNodeRef.current) {
      deEsserNodeRef.current.type = 'peaking';
      deEsserNodeRef.current.frequency.setTargetAtTime(6500, now, 0.025);
      deEsserNodeRef.current.Q.setTargetAtTime(2.6, now, 0.025);
      deEsserNodeRef.current.gain.setTargetAtTime(
        -(clamp(curDsp.deEsserAmount, 0, 100) / 100) * 9.5,
        now,
        0.025
      );
    }

    if (voiceFilterBandRef.current && voiceFilterToneRef.current && voiceDriveNodeRef.current) {
      const band = voiceFilterBandRef.current;
      const tone = voiceFilterToneRef.current;
      const drive = voiceDriveNodeRef.current;

      switch (curDsp.voiceFilterPreset) {
        case 'studio-clear':
          band.type = 'peaking';
          band.frequency.setTargetAtTime(2800, now, 0.025);
          band.Q.setTargetAtTime(0.9, now, 0.025);
          band.gain.setTargetAtTime(2.5, now, 0.025);
          tone.type = 'highshelf';
          tone.frequency.setTargetAtTime(7500, now, 0.025);
          tone.gain.setTargetAtTime(2.0, now, 0.025);
          drive.curve = createSoftClipCurve(0);
          break;
        case 'warm-radio':
          band.type = 'lowshelf';
          band.frequency.setTargetAtTime(220, now, 0.025);
          band.gain.setTargetAtTime(4.5, now, 0.025);
          tone.type = 'lowpass';
          tone.frequency.setTargetAtTime(5200, now, 0.025);
          tone.Q.setTargetAtTime(0.7, now, 0.025);
          drive.curve = createSoftClipCurve(0.08);
          break;
        case 'telephone-lofi':
          band.type = 'bandpass';
          band.frequency.setTargetAtTime(1450, now, 0.025);
          band.Q.setTargetAtTime(1.4, now, 0.025);
          tone.type = 'peaking';
          tone.frequency.setTargetAtTime(1800, now, 0.025);
          tone.Q.setTargetAtTime(1.0, now, 0.025);
          tone.gain.setTargetAtTime(4.0, now, 0.025);
          drive.curve = createSoftClipCurve(0.32);
          break;
        case 'megaphone-stage':
          band.type = 'bandpass';
          band.frequency.setTargetAtTime(1750, now, 0.025);
          band.Q.setTargetAtTime(1.85, now, 0.025);
          tone.type = 'peaking';
          tone.frequency.setTargetAtTime(2300, now, 0.025);
          tone.Q.setTargetAtTime(1.2, now, 0.025);
          tone.gain.setTargetAtTime(5.5, now, 0.025);
          drive.curve = createSoftClipCurve(0.45);
          break;
        case 'whisper-soft':
          band.type = 'highshelf';
          band.frequency.setTargetAtTime(4200, now, 0.025);
          band.gain.setTargetAtTime(3.5, now, 0.025);
          tone.type = 'peaking';
          tone.frequency.setTargetAtTime(320, now, 0.025);
          tone.Q.setTargetAtTime(1.1, now, 0.025);
          tone.gain.setTargetAtTime(-2.5, now, 0.025);
          drive.curve = createSoftClipCurve(0);
          break;
        case 'bypass':
        default:
          band.type = 'peaking';
          band.frequency.setTargetAtTime(1000, now, 0.025);
          band.gain.setTargetAtTime(0, now, 0.025);
          tone.type = 'peaking';
          tone.frequency.setTargetAtTime(3000, now, 0.025);
          tone.gain.setTargetAtTime(0, now, 0.025);
          drive.curve = createSoftClipCurve(0);
          break;
      }
    }

    // 2. Digital Sound Engineering 3-Band EQ
    if (eqLowNodeRef.current) {
      eqLowNodeRef.current.gain.setTargetAtTime(clamp(curDsp.eqLowDb, -12, 12), now, 0.025);
    }
    if (eqMidNodeRef.current) {
      eqMidNodeRef.current.gain.setTargetAtTime(clamp(curDsp.eqMidDb, -12, 12), now, 0.025);
    }
    if (eqHighNodeRef.current) {
      eqHighNodeRef.current.gain.setTargetAtTime(clamp(curDsp.eqHighDb, -12, 12), now, 0.025);
    }

    // 3. Digital Voice Changer (Pitch, Formant & Robot Ring/AM Modulator)
    if (pitchNodeRef.current && 'parameters' in pitchNodeRef.current) {
      const semiParam = pitchNodeRef.current.parameters.get('semitones');
      if (semiParam) {
        semiParam.setTargetAtTime(clamp(curDsp.pitchSemitones, -12, 12), now, 0.025);
      }
    }

    if (formantNodeRef.current) {
      const fb = clamp(curDsp.formantBrightness, -100, 100);
      if (fb >= 0) {
        formantNodeRef.current.type = 'highshelf';
        formantNodeRef.current.frequency.setTargetAtTime(2200, now, 0.025);
        formantNodeRef.current.gain.setTargetAtTime((fb / 100) * 9, now, 0.025);
      } else {
        formantNodeRef.current.type = 'lowshelf';
        formantNodeRef.current.frequency.setTargetAtTime(420, now, 0.025);
        formantNodeRef.current.gain.setTargetAtTime((Math.abs(fb) / 100) * 8, now, 0.025);
      }
    }

    if (robotOscRef.current && robotDepthRef.current && robotModGainRef.current) {
      if (curDsp.robotModHz > 0) {
        robotOscRef.current.frequency.setTargetAtTime(clamp(curDsp.robotModHz, 12, 140), now, 0.02);
        robotDepthRef.current.gain.setTargetAtTime(0.44, now, 0.02);
        robotModGainRef.current.gain.setTargetAtTime(0.56, now, 0.02);
      } else {
        robotDepthRef.current.gain.setTargetAtTime(0, now, 0.02);
        robotModGainRef.current.gain.setTargetAtTime(1.0, now, 0.02);
      }
    }

    // 4. Studio Dynamics Compressor
    if (compressorNodeRef.current) {
      const comp = compressorNodeRef.current;
      if (curDsp.compressorEnabled && curDsp.compressorAmount > 0) {
        const amt = clamp(curDsp.compressorAmount, 0, 100) / 100;
        comp.threshold.setTargetAtTime(-12 - amt * 22, now, 0.03);
        comp.ratio.setTargetAtTime(2 + amt * 7, now, 0.03);
        comp.knee.setTargetAtTime(18, now, 0.03);
        comp.attack.setTargetAtTime(0.004, now, 0.03);
        comp.release.setTargetAtTime(0.18, now, 0.03);
      } else {
        comp.threshold.setTargetAtTime(0, now, 0.03);
        comp.ratio.setTargetAtTime(1, now, 0.03);
      }
    }

    // 5. Monitor, Reverb & Echo Routing (both recorded/WebRTC capture & optional headphone monitor)
    const monitorActive = micMonitorRef.current && micStatusRef.current === 'active';
    const reverbNorm = clamp(curDsp.reverbLevel, 0, 100) / 100;
    const echoNorm = clamp(echoLevelRef.current, 0, 100) / 100;

    if (monitorDryGainRef.current) {
      monitorDryGainRef.current.gain.setTargetAtTime(monitorActive ? 0.68 : 0, now, 0.025);
    }
    if (processedDryGainRef.current) {
      processedDryGainRef.current.gain.setTargetAtTime(1.0, now, 0.025);
    }

    if (reverbDestGainRef.current) {
      reverbDestGainRef.current.gain.setTargetAtTime(reverbNorm * 0.65, now, 0.03);
    }
    if (reverbMonitorGainRef.current) {
      reverbMonitorGainRef.current.gain.setTargetAtTime(
        monitorActive ? reverbNorm * 0.52 : 0,
        now,
        0.03
      );
    }

    if (echoFeedbackRef.current) {
      echoFeedbackRef.current.gain.setTargetAtTime(Math.min(0.55, echoNorm * 0.5), now, 0.03);
    }
    if (echoDestGainRef.current) {
      echoDestGainRef.current.gain.setTargetAtTime(echoNorm * 0.48, now, 0.03);
    }
    if (echoMonitorGainRef.current) {
      echoMonitorGainRef.current.gain.setTargetAtTime(
        monitorActive ? echoNorm * 0.45 : 0,
        now,
        0.03
      );
    }

    if (voiceTestAudioRef.current) {
      voiceTestAudioRef.current.volume = speakerEnabledRef.current
        ? clamp(speakerVolumeRef.current / 100, 0, 1)
        : 0;
    }
  }, []);

  const ensurePitchWorkletLoaded = useCallback(async (ctx: AudioContext): Promise<boolean> => {
    if (workletLoadedRef.current) return true;
    if (!ctx.audioWorklet) return false;
    if (workletLoadingPromiseRef.current) return workletLoadingPromiseRef.current;

    workletLoadingPromiseRef.current = (async () => {
      try {
        const blob = new Blob([PITCH_WORKLET_CODE], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        try {
          await ctx.audioWorklet.addModule(url);
          workletLoadedRef.current = true;
          setPitchEngineReady(true);
          return true;
        } finally {
          URL.revokeObjectURL(url);
        }
      } catch {
        setPitchEngineReady(false);
        return false;
      }
    })();

    return workletLoadingPromiseRef.current;
  }, []);

  const ensureAudioContext = useCallback(async (): Promise<AudioContext | null> => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    let ctx = ctxRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      ctxRef.current = ctx;
      workletLoadedRef.current = false;
      workletLoadingPromiseRef.current = null;

      const musicBus = ctx.createGain();
      const masterGain = ctx.createGain();
      const masterLimiter = ctx.createDynamicsCompressor();
      masterLimiter.threshold.value = -2;
      masterLimiter.knee.value = 6;
      masterLimiter.ratio.value = 12;
      masterLimiter.attack.value = 0.002;
      masterLimiter.release.value = 0.1;

      const masterAnalyser = ctx.createAnalyser();
      masterAnalyser.fftSize = 256;
      masterAnalyser.smoothingTimeConstant = 0.75;

      musicBus.connect(masterGain);
      masterGain.connect(masterLimiter);
      masterLimiter.connect(masterAnalyser);
      masterAnalyser.connect(ctx.destination);

      musicBusGainRef.current = musicBus;
      masterGainRef.current = masterGain;
      masterLimiterRef.current = masterLimiter;
      masterAnalyserRef.current = masterAnalyser;

      ctx.onstatechange = () => {
        if (ctxRef.current) {
          setAudioContextState(ctxRef.current.state);
        }
      };
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser may still require a user gesture
      }
    }

    await ensurePitchWorkletLoaded(ctx);
    setAudioContextState(ctx.state);
    syncGainNodes();
    return ctx;
  }, [ensurePitchWorkletLoaded, syncGainNodes]);

  // Real-time VU Meter loop for both Microphone Input & Sound System Output
  useEffect(() => {
    let micBuffer: Uint8Array<ArrayBuffer> | null = null;
    let outBuffer: Uint8Array<ArrayBuffer> | null = null;

    const tick = () => {
      if (micAnalyserRef.current && micStatusRef.current === 'active') {
        if (!micBuffer || micBuffer.length !== micAnalyserRef.current.frequencyBinCount) {
          micBuffer = new Uint8Array(new ArrayBuffer(micAnalyserRef.current.frequencyBinCount));
        }
        setMicLevel(computeRmsLevel(micAnalyserRef.current, micBuffer));
      } else {
        setMicLevel(0);
      }

      if (masterAnalyserRef.current && speakerEnabledRef.current) {
        if (!outBuffer || outBuffer.length !== masterAnalyserRef.current.frequencyBinCount) {
          outBuffer = new Uint8Array(new ArrayBuffer(masterAnalyserRef.current.frequencyBinCount));
        }
        setSpeakerLevel(computeRmsLevel(masterAnalyserRef.current, outBuffer));
      } else {
        setSpeakerLevel(0);
      }

      meterRafRef.current = window.requestAnimationFrame(tick);
    };

    meterRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (meterRafRef.current !== null) {
        window.cancelAnimationFrame(meterRafRef.current);
      }
    };
  }, []);

  const stopSoundLoop = useCallback(() => {
    if (loopIntervalRef.current !== null) {
      window.clearInterval(loopIntervalRef.current);
      loopIntervalRef.current = null;
    }
    setIsLoopPlaying(false);
  }, []);

  const playSoftNote = useCallback(
    (freq: number, durationSec: number, volume = 0.08, type: OscillatorType = 'sine', delayOffset = 0) => {
      const ctx = ctxRef.current;
      const bus = musicBusGainRef.current || masterGainRef.current;
      if (!ctx || !bus || ctx.state !== 'running') return;

      const startAt = ctx.currentTime + delayOffset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, startAt);

      env.gain.setValueAtTime(0.0001, startAt);
      env.gain.linearRampToValueAtTime(volume, startAt + Math.min(0.18, durationSec * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

      osc.connect(filter);
      filter.connect(env);
      env.connect(bus);

      osc.start(startAt);
      osc.stop(startAt + durationSec + 0.04);
    },
    []
  );

  const playSoundStep = useCallback(() => {
    const step = loopStepRef.current;
    loopStepRef.current += 1;

    if (mode === 'karaoke') {
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 329.63],
      ];
      const chord = chords[step % chords.length];
      chord.forEach((f, idx) => {
        playSoftNote(f, 2.5, 0.048, idx === 0 ? 'triangle' : 'sine', idx * 0.06);
      });
      const bell = chord[(step + 2) % chord.length] * 2;
      playSoftNote(bell, 1.1, 0.032, 'sine', 0.85);
    } else {
      const pads = [
        [196.0, 246.94, 293.66],
        [174.61, 220.0, 261.63],
        [164.81, 196.0, 246.94],
        [146.83, 220.0, 261.63],
      ];
      const triad = pads[step % pads.length];
      triad.forEach((f, idx) => {
        playSoftNote(f, 3.3, 0.038, 'sine', idx * 0.12);
      });
    }
  }, [mode, playSoftNote]);

  const setPlaybackActive = useCallback(
    async (active: boolean) => {
      if (!active) {
        stopSoundLoop();
        return;
      }

      const ctx = await ensureAudioContext();
      if (!ctx) return;

      if (loopIntervalRef.current !== null) {
        return;
      }

      setIsLoopPlaying(true);
      playSoundStep();
      const intervalMs = mode === 'karaoke' ? 2400 : 3200;
      loopIntervalRef.current = window.setInterval(() => {
        playSoundStep();
      }, intervalMs);
    },
    [ensureAudioContext, mode, playSoundStep, stopSoundLoop]
  );

  const playTestSound = useCallback(async () => {
    const ctx = await ensureAudioContext();
    if (!ctx) return;
    if (!speakerEnabledRef.current) {
      setSpeakerEnabledState(true);
      speakerEnabledRef.current = true;
      syncGainNodes();
    }
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playSoftNote(freq, 0.45, 0.11, 'sine', idx * 0.11);
    });
    setLastTestPlayedAt(Date.now());
  }, [ensureAudioContext, playSoftNote, syncGainNodes]);

  const cleanupMicNodes = useCallback(() => {
    try {
      robotOscRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    const nodes: Array<AudioNode | null> = [
      micSourceRef.current,
      highPassNodeRef.current,
      deEsserNodeRef.current,
      voiceFilterBandRef.current,
      voiceFilterToneRef.current,
      voiceDriveNodeRef.current,
      eqLowNodeRef.current,
      eqMidNodeRef.current,
      eqHighNodeRef.current,
      pitchNodeRef.current,
      formantNodeRef.current,
      robotModGainRef.current,
      robotOscRef.current,
      robotDepthRef.current,
      compressorNodeRef.current,
      micGainNodeRef.current,
      micAnalyserRef.current,
      processedDryGainRef.current,
      monitorDryGainRef.current,
      reverbConvolverRef.current,
      reverbMonitorGainRef.current,
      reverbDestGainRef.current,
      echoDelayRef.current,
      echoFeedbackRef.current,
      echoMonitorGainRef.current,
      echoDestGainRef.current,
    ];
    for (const node of nodes) {
      try {
        node?.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }

    micSourceRef.current = null;
    highPassNodeRef.current = null;
    deEsserNodeRef.current = null;
    voiceFilterBandRef.current = null;
    voiceFilterToneRef.current = null;
    voiceDriveNodeRef.current = null;
    eqLowNodeRef.current = null;
    eqMidNodeRef.current = null;
    eqHighNodeRef.current = null;
    pitchNodeRef.current = null;
    formantNodeRef.current = null;
    robotModGainRef.current = null;
    robotOscRef.current = null;
    robotDepthRef.current = null;
    compressorNodeRef.current = null;
    micGainNodeRef.current = null;
    micAnalyserRef.current = null;
    micDestRef.current = null;
    processedDryGainRef.current = null;
    monitorDryGainRef.current = null;
    reverbConvolverRef.current = null;
    reverbMonitorGainRef.current = null;
    reverbDestGainRef.current = null;
    echoDelayRef.current = null;
    echoFeedbackRef.current = null;
    echoMonitorGainRef.current = null;
    echoDestGainRef.current = null;

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, []);

  const disableMic = useCallback(() => {
    if (voiceRecordTimerRef.current !== null) {
      window.clearInterval(voiceRecordTimerRef.current);
      voiceRecordTimerRef.current = null;
    }
    if (voiceRecorderRef.current && voiceRecorderRef.current.state !== 'inactive') {
      try {
        voiceRecorderRef.current.stop();
      } catch {
        // Ignore already stopped recorder
      }
    }
    cleanupMicNodes();
    setMicStatus('idle');
    micStatusRef.current = 'idle';
    setMicLevel(0);
    setMicError(null);
  }, [cleanupMicNodes]);

  const enableMic = useCallback(async (): Promise<MediaStream | null> => {
    if (micStreamRef.current && (micStatusRef.current === 'active' || micStatusRef.current === 'muted')) {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      setMicStatus('active');
      micStatusRef.current = 'active';
      setMicError(null);
      syncGainNodes();
      return micStreamRef.current;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus('unavailable');
      micStatusRef.current = 'unavailable';
      setMicError('Browser atau perangkat tidak mendukung akses mikrofon.');
      return null;
    }

    setMicStatus('requesting');
    micStatusRef.current = 'requesting';
    setMicError(null);

    try {
      const ctx = await ensureAudioContext();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      cleanupMicNodes();
      micStreamRef.current = stream;

      if (ctx && masterGainRef.current) {
        const source = ctx.createMediaStreamSource(stream);

        // 1. Digital Voice Filter nodes
        const highPass = ctx.createBiquadFilter();
        highPass.type = 'highpass';
        const deEsser = ctx.createBiquadFilter();
        deEsser.type = 'peaking';
        const voiceFilterBand = ctx.createBiquadFilter();
        const voiceFilterTone = ctx.createBiquadFilter();
        const voiceDrive = ctx.createWaveShaper();
        voiceDrive.oversample = '2x';

        // 2. 3-Band Sound Engineering Mixer EQ
        const eqLow = ctx.createBiquadFilter();
        eqLow.type = 'lowshelf';
        eqLow.frequency.value = 120;

        const eqMid = ctx.createBiquadFilter();
        eqMid.type = 'peaking';
        eqMid.frequency.value = 1200;
        eqMid.Q.value = 1.0;

        const eqHigh = ctx.createBiquadFilter();
        eqHigh.type = 'highshelf';
        eqHigh.frequency.value = 4800;

        // 3. Real-Time Digital Pitch Shifter + Formant + Robot Ring/AM Modulator
        let pitchNode: AudioWorkletNode | GainNode;
        if (workletLoadedRef.current) {
          try {
            pitchNode = new AudioWorkletNode(ctx, PITCH_WORKLET_NAME, {
              numberOfInputs: 1,
              numberOfOutputs: 1,
              outputChannelCount: [2],
            });
          } catch {
            pitchNode = ctx.createGain();
          }
        } else {
          pitchNode = ctx.createGain();
        }

        const formant = ctx.createBiquadFilter();
        formant.type = 'highshelf';

        const robotModGain = ctx.createGain();
        robotModGain.gain.value = 1.0;
        const robotOsc = ctx.createOscillator();
        robotOsc.type = 'sawtooth';
        robotOsc.frequency.value = 55;
        const robotDepth = ctx.createGain();
        robotDepth.gain.value = 0;
        robotOsc.connect(robotDepth);
        robotDepth.connect(robotModGain.gain);
        robotOsc.start();

        // 4. Studio Compressor & Fader Gain
        const compressor = ctx.createDynamicsCompressor();
        const micGainNode = ctx.createGain();
        const micAnalyser = ctx.createAnalyser();
        micAnalyser.fftSize = 256;
        micAnalyser.smoothingTimeConstant = 0.65;

        // 5. Processed Output + Monitor + Reverb + Echo Sends
        const processedDest = ctx.createMediaStreamDestination();
        const processedDryGain = ctx.createGain();
        const monitorDry = ctx.createGain();

        const reverbConvolver = ctx.createConvolver();
        reverbConvolver.buffer = createStudioImpulseBuffer(ctx);
        const reverbMonitorGain = ctx.createGain();
        const reverbDestGain = ctx.createGain();

        const delay = ctx.createDelay(1.0);
        delay.delayTime.value = 0.22;
        const feedback = ctx.createGain();
        const echoMonitorGain = ctx.createGain();
        const echoDestGain = ctx.createGain();

        // Connect serial voice DSP chain
        source
          .connect(highPass)
          .connect(deEsser)
          .connect(voiceFilterBand)
          .connect(voiceFilterTone)
          .connect(voiceDrive)
          .connect(eqLow)
          .connect(eqMid)
          .connect(eqHigh)
          .connect(pitchNode)
          .connect(formant)
          .connect(robotModGain)
          .connect(compressor)
          .connect(micGainNode);

        micGainNode.connect(micAnalyser);

        // Dry path to Capture Stream & Monitor
        micGainNode.connect(processedDryGain);
        processedDryGain.connect(processedDest);

        micGainNode.connect(monitorDry);
        monitorDry.connect(masterGainRef.current);

        // Reverb wet path to Capture Stream & Monitor
        micGainNode.connect(reverbConvolver);
        reverbConvolver.connect(reverbDestGain);
        reverbDestGain.connect(processedDest);
        reverbConvolver.connect(reverbMonitorGain);
        reverbMonitorGain.connect(masterGainRef.current);

        // Echo wet path to Capture Stream & Monitor
        micGainNode.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(echoDestGain);
        echoDestGain.connect(processedDest);
        delay.connect(echoMonitorGain);
        echoMonitorGain.connect(masterGainRef.current);

        micSourceRef.current = source;
        highPassNodeRef.current = highPass;
        deEsserNodeRef.current = deEsser;
        voiceFilterBandRef.current = voiceFilterBand;
        voiceFilterToneRef.current = voiceFilterTone;
        voiceDriveNodeRef.current = voiceDrive;
        eqLowNodeRef.current = eqLow;
        eqMidNodeRef.current = eqMid;
        eqHighNodeRef.current = eqHigh;
        pitchNodeRef.current = pitchNode;
        formantNodeRef.current = formant;
        robotModGainRef.current = robotModGain;
        robotOscRef.current = robotOsc;
        robotDepthRef.current = robotDepth;
        compressorNodeRef.current = compressor;
        micGainNodeRef.current = micGainNode;
        micAnalyserRef.current = micAnalyser;
        micDestRef.current = processedDest;
        processedDryGainRef.current = processedDryGain;
        monitorDryGainRef.current = monitorDry;
        reverbConvolverRef.current = reverbConvolver;
        reverbMonitorGainRef.current = reverbMonitorGain;
        reverbDestGainRef.current = reverbDestGain;
        echoDelayRef.current = delay;
        echoFeedbackRef.current = feedback;
        echoMonitorGainRef.current = echoMonitorGain;
        echoDestGainRef.current = echoDestGain;
      }

      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          disableMic();
        };
      });

      setMicStatus('active');
      micStatusRef.current = 'active';
      syncGainNodes();
      return stream;
    } catch (err) {
      const domName = err instanceof DOMException ? err.name : '';
      if (domName === 'NotAllowedError' || domName === 'PermissionDeniedError' || domName === 'SecurityError') {
        setMicStatus('denied');
        micStatusRef.current = 'denied';
        setMicError('Izin mikrofon ditolak browser. Izinkan akses mikrofon di ikon gembok/alamat browser.');
      } else if (domName === 'NotFoundError' || domName === 'DevicesNotFoundError') {
        setMicStatus('unavailable');
        micStatusRef.current = 'unavailable';
        setMicError('Perangkat mikrofon tidak ditemukan pada perangkat ini.');
      } else {
        setMicStatus('unavailable');
        micStatusRef.current = 'unavailable';
        setMicError('Tidak dapat mengakses mikrofon saat ini.');
      }
      return null;
    }
  }, [cleanupMicNodes, disableMic, ensureAudioContext, syncGainNodes]);

  const toggleMicMute = useCallback(() => {
    if (!micStreamRef.current) return;
    if (micStatusRef.current === 'active') {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setMicStatus('muted');
      micStatusRef.current = 'muted';
      setMicLevel(0);
    } else if (micStatusRef.current === 'muted') {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      setMicStatus('active');
      micStatusRef.current = 'active';
    }
    syncGainNodes();
  }, [syncGainNodes]);

  const toggleMic = useCallback(async () => {
    if (micStatusRef.current === 'active' || micStatusRef.current === 'muted') {
      disableMic();
    } else {
      await enableMic();
    }
  }, [disableMic, enableMic]);

  const getCaptureStream = useCallback(async (): Promise<MediaStream | null> => {
    const rawStream = await enableMic();
    if (!rawStream) return null;
    return micDestRef.current?.stream || rawStream;
  }, [enableMic]);

  const setMicGain = useCallback(
    (val: number) => {
      const clamped = clamp(val, 0, 100);
      setMicGainState(clamped);
      micGainRef.current = clamped;
      syncGainNodes();
    },
    [syncGainNodes]
  );

  const setMicMonitorEnabled = useCallback(
    (enabled: boolean) => {
      setMicMonitorEnabledState(enabled);
      micMonitorRef.current = enabled;
      void ensureAudioContext().then(() => syncGainNodes());
    },
    [ensureAudioContext, syncGainNodes]
  );

  const setSpeakerEnabled = useCallback(
    (enabled: boolean) => {
      setSpeakerEnabledState(enabled);
      speakerEnabledRef.current = enabled;
      void ensureAudioContext().then(() => syncGainNodes());
    },
    [ensureAudioContext, syncGainNodes]
  );

  const toggleSpeaker = useCallback(() => {
    setSpeakerEnabled(!speakerEnabledRef.current);
  }, [setSpeakerEnabled]);

  const setSpeakerVolume = useCallback(
    (val: number) => {
      const clamped = clamp(val, 0, 100);
      setSpeakerVolumeState(clamped);
      speakerVolumeRef.current = clamped;
      if (clamped > 0 && !speakerEnabledRef.current) {
        setSpeakerEnabledState(true);
        speakerEnabledRef.current = true;
      }
      syncGainNodes();
    },
    [syncGainNodes]
  );

  const setEchoLevel = useCallback(
    (val: number) => {
      const clamped = clamp(val, 0, 100);
      setEchoLevelState(clamped);
      echoLevelRef.current = clamped;
      syncGainNodes();
    },
    [syncGainNodes]
  );

  const persistDsp = useCallback(
    (next: AudioDspSettings) => {
      dspRef.current = next;
      setDspState(next);
      syncGainNodes();
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [storageKey, syncGainNodes]
  );

  const updateDsp = useCallback(
    (patch: Partial<AudioDspSettings>) => {
      const prev = dspRef.current;
      const next: AudioDspSettings = {
        ...prev,
        ...patch,
        eqLowDb: patch.eqLowDb !== undefined ? clamp(patch.eqLowDb, -12, 12) : prev.eqLowDb,
        eqMidDb: patch.eqMidDb !== undefined ? clamp(patch.eqMidDb, -12, 12) : prev.eqMidDb,
        eqHighDb: patch.eqHighDb !== undefined ? clamp(patch.eqHighDb, -12, 12) : prev.eqHighDb,
        compressorAmount:
          patch.compressorAmount !== undefined
            ? clamp(patch.compressorAmount, 0, 100)
            : prev.compressorAmount,
        reverbLevel:
          patch.reverbLevel !== undefined ? clamp(patch.reverbLevel, 0, 100) : prev.reverbLevel,
        musicLevel:
          patch.musicLevel !== undefined ? clamp(patch.musicLevel, 0, 100) : prev.musicLevel,
        deEsserAmount:
          patch.deEsserAmount !== undefined
            ? clamp(patch.deEsserAmount, 0, 100)
            : prev.deEsserAmount,
        pitchSemitones:
          patch.pitchSemitones !== undefined
            ? clamp(patch.pitchSemitones, -12, 12)
            : prev.pitchSemitones,
        formantBrightness:
          patch.formantBrightness !== undefined
            ? clamp(patch.formantBrightness, -100, 100)
            : prev.formantBrightness,
        robotModHz:
          patch.robotModHz !== undefined ? clamp(patch.robotModHz, 0, 120) : prev.robotModHz,
      };
      persistDsp(next);
    },
    [persistDsp]
  );

  const applyMixerScene = useCallback(
    (scene: MixerSceneId) => {
      const prev = dspRef.current;
      let patch: Partial<AudioDspSettings>;
      switch (scene) {
        case 'warm-broadcast':
          patch = {
            mixerScene: 'warm-broadcast',
            eqLowDb: 4,
            eqMidDb: 1,
            eqHighDb: 3,
            compressorEnabled: true,
            compressorAmount: 65,
            reverbLevel: 12,
          };
          setEchoLevel(15);
          break;
        case 'karaoke-concert':
          patch = {
            mixerScene: 'karaoke-concert',
            eqLowDb: 3,
            eqMidDb: -1,
            eqHighDb: 5,
            compressorEnabled: true,
            compressorAmount: 55,
            reverbLevel: 55,
          };
          setEchoLevel(42);
          break;
        case 'crisp-podcast':
          patch = {
            mixerScene: 'crisp-podcast',
            eqLowDb: -2,
            eqMidDb: 3,
            eqHighDb: 4,
            compressorEnabled: true,
            compressorAmount: 75,
            reverbLevel: 8,
          };
          setEchoLevel(10);
          break;
        case 'natural':
        default:
          patch = {
            mixerScene: 'natural',
            eqLowDb: 0,
            eqMidDb: 0,
            eqHighDb: 0,
            compressorEnabled: false,
            compressorAmount: 20,
            reverbLevel: 8,
          };
          setEchoLevel(10);
          break;
      }
      persistDsp({ ...prev, ...patch });
    },
    [persistDsp, setEchoLevel]
  );

  const applyVoiceFilterPreset = useCallback(
    (preset: VoiceFilterPresetId) => {
      const prev = dspRef.current;
      let highPassHz = prev.highPassHz;
      let deEsserAmount = prev.deEsserAmount;
      if (preset === 'bypass') {
        highPassHz = 20;
        deEsserAmount = 0;
      } else if (preset === 'studio-clear') {
        highPassHz = 80;
        deEsserAmount = 35;
      } else if (preset === 'warm-radio') {
        highPassHz = 100;
        deEsserAmount = 40;
      } else if (preset === 'telephone-lofi' || preset === 'megaphone-stage') {
        highPassHz = 180;
        deEsserAmount = 20;
      } else if (preset === 'whisper-soft') {
        highPassHz = 120;
        deEsserAmount = 55;
      }
      persistDsp({
        ...prev,
        voiceFilterPreset: preset,
        highPassHz,
        deEsserAmount,
      });
    },
    [persistDsp]
  );

  const applyVoiceChangerPreset = useCallback(
    (preset: VoiceChangerPresetId) => {
      const prev = dspRef.current;
      let patch: Partial<AudioDspSettings>;
      switch (preset) {
        case 'deep-baritone':
          patch = {
            voiceChangerPreset: 'deep-baritone',
            pitchSemitones: -4,
            formantBrightness: -55,
            robotModHz: 0,
          };
          break;
        case 'bright-anime':
          patch = {
            voiceChangerPreset: 'bright-anime',
            pitchSemitones: 5,
            formantBrightness: 55,
            robotModHz: 0,
          };
          break;
        case 'chipmunk':
          patch = {
            voiceChangerPreset: 'chipmunk',
            pitchSemitones: 9,
            formantBrightness: 80,
            robotModHz: 0,
          };
          break;
        case 'robot':
          patch = {
            voiceChangerPreset: 'robot',
            pitchSemitones: -1,
            formantBrightness: 25,
            robotModHz: 58,
          };
          break;
        case 'echo-ghost':
          patch = {
            voiceChangerPreset: 'echo-ghost',
            pitchSemitones: -2,
            formantBrightness: -25,
            robotModHz: 0,
            reverbLevel: Math.max(prev.reverbLevel, 72),
          };
          setEchoLevel(Math.max(echoLevelRef.current, 58));
          break;
        case 'radio-retro':
          patch = {
            voiceChangerPreset: 'radio-retro',
            pitchSemitones: 1,
            formantBrightness: 10,
            robotModHz: 0,
            voiceFilterPreset: 'telephone-lofi',
            highPassHz: 180,
          };
          break;
        case 'custom':
          patch = {
            voiceChangerPreset: 'custom',
          };
          break;
        case 'normal':
        default:
          patch = {
            voiceChangerPreset: 'normal',
            pitchSemitones: 0,
            formantBrightness: 0,
            robotModHz: 0,
          };
          break;
      }
      persistDsp({ ...prev, ...patch });
    },
    [persistDsp, setEchoLevel]
  );

  const resetDsp = useCallback(() => {
    const defaults = getDefaultDspSettings(mode);
    setMicGain(initialMicGain);
    setEchoLevel(initialEchoLevel);
    persistDsp(defaults);
  }, [initialEchoLevel, initialMicGain, mode, persistDsp, setEchoLevel, setMicGain]);

  const stopVoiceTestRecording = useCallback(() => {
    if (voiceRecordTimerRef.current !== null) {
      window.clearInterval(voiceRecordTimerRef.current);
      voiceRecordTimerRef.current = null;
    }
    const recorder = voiceRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore already stopped recorder
      }
    }
  }, []);

  const clearVoiceTest = useCallback(() => {
    stopVoiceTestRecording();
    if (voiceTestAudioRef.current) {
      voiceTestAudioRef.current.pause();
      voiceTestAudioRef.current.currentTime = 0;
      voiceTestAudioRef.current = null;
    }
    if (voiceTestUrlRef.current) {
      URL.revokeObjectURL(voiceTestUrlRef.current);
      voiceTestUrlRef.current = null;
    }
    setVoiceTestUrl(null);
    setVoiceTestDurationSec(0);
    setVoiceTestError(null);
    setVoiceTestState('idle');
  }, [stopVoiceTestRecording]);

  const startVoiceTestRecording = useCallback(async () => {
    setVoiceTestError(null);

    if (voiceTestAudioRef.current) {
      voiceTestAudioRef.current.pause();
      voiceTestAudioRef.current.currentTime = 0;
      voiceTestAudioRef.current = null;
    }

    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      setVoiceTestError('Browser ini belum mendukung perekaman uji suara. Gunakan tombol Pantau Suara Mic untuk mendengar langsung.');
      return;
    }

    const stream = await getCaptureStream();
    if (!stream) {
      setVoiceTestError('Aktifkan izin mikrofon terlebih dahulu untuk merekam uji suara.');
      return;
    }

    if (voiceTestUrlRef.current) {
      URL.revokeObjectURL(voiceTestUrlRef.current);
      voiceTestUrlRef.current = null;
      setVoiceTestUrl(null);
    }

    voiceChunksRef.current = [];
    setVoiceTestDurationSec(0);

    const candidateMimeTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    const supportedType =
      typeof MediaRecorder.isTypeSupported === 'function'
        ? candidateMimeTypes.find((type) => MediaRecorder.isTypeSupported(type))
        : undefined;

    let recorder: MediaRecorder;
    try {
      recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        setVoiceTestError('Gagal memulai perekam suara di browser ini.');
        return;
      }
    }

    voiceRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        voiceChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      if (voiceRecordTimerRef.current !== null) {
        window.clearInterval(voiceRecordTimerRef.current);
        voiceRecordTimerRef.current = null;
      }
      const chunks = voiceChunksRef.current;
      if (chunks.length === 0) {
        setVoiceTestError('Suara tidak terekam. Pastikan mic tidak dimute dan coba lagi.');
        setVoiceTestState('idle');
        return;
      }
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const nextUrl = URL.createObjectURL(blob);
      if (voiceTestUrlRef.current) {
        URL.revokeObjectURL(voiceTestUrlRef.current);
      }
      voiceTestUrlRef.current = nextUrl;
      setVoiceTestUrl(nextUrl);
      setVoiceTestState('ready');
    };

    recorder.onerror = () => {
      if (voiceRecordTimerRef.current !== null) {
        window.clearInterval(voiceRecordTimerRef.current);
        voiceRecordTimerRef.current = null;
      }
      setVoiceTestError('Terjadi kendala saat merekam suara uji coba.');
      setVoiceTestState('idle');
    };

    recorder.start(200);
    setVoiceTestState('recording');

    let sec = 0;
    voiceRecordTimerRef.current = window.setInterval(() => {
      sec += 1;
      setVoiceTestDurationSec(sec);
      if (sec >= 10) {
        stopVoiceTestRecording();
      }
    }, 1000);
  }, [getCaptureStream, stopVoiceTestRecording]);

  const toggleVoiceTestPlayback = useCallback(async () => {
    if (!voiceTestUrlRef.current) return;
    setVoiceTestError(null);

    if (!speakerEnabledRef.current) {
      setSpeakerEnabledState(true);
      speakerEnabledRef.current = true;
      syncGainNodes();
    }

    if (voiceTestAudioRef.current && !voiceTestAudioRef.current.paused) {
      voiceTestAudioRef.current.pause();
      voiceTestAudioRef.current.currentTime = 0;
      setVoiceTestState('ready');
      return;
    }

    const audioEl = voiceTestAudioRef.current || new Audio(voiceTestUrlRef.current);
    if (audioEl.src !== voiceTestUrlRef.current) {
      audioEl.src = voiceTestUrlRef.current;
    }
    audioEl.volume = speakerEnabledRef.current
      ? clamp(speakerVolumeRef.current / 100, 0, 1)
      : 0;
    audioEl.onended = () => {
      setVoiceTestState('ready');
    };
    audioEl.onerror = () => {
      setVoiceTestError('Tidak dapat memutar ulang rekaman suara di browser ini.');
      setVoiceTestState('ready');
    };
    voiceTestAudioRef.current = audioEl;

    try {
      audioEl.currentTime = 0;
      await audioEl.play();
      setVoiceTestState('playing');
    } catch {
      setVoiceTestError('Klik Putar lagi untuk mendengarkan rekaman suara Anda.');
      setVoiceTestState('ready');
    }
  }, [syncGainNodes]);

  // Full cleanup when unmounting screen
  useEffect(() => {
    return () => {
      stopVoiceTestRecording();
      if (voiceTestAudioRef.current) {
        voiceTestAudioRef.current.pause();
        voiceTestAudioRef.current = null;
      }
      if (voiceTestUrlRef.current) {
        URL.revokeObjectURL(voiceTestUrlRef.current);
        voiceTestUrlRef.current = null;
      }
      stopSoundLoop();
      cleanupMicNodes();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close().catch(() => undefined);
      }
    };
  }, [cleanupMicNodes, stopSoundLoop, stopVoiceTestRecording]);

  return {
    micStatus,
    micError,
    micLevel,
    micGain,
    micMonitorEnabled,
    speakerEnabled,
    speakerVolume,
    speakerLevel,
    echoLevel,
    audioContextState,
    isLoopPlaying,
    lastTestPlayedAt,
    dsp,
    pitchEngineReady,
    voiceTestState,
    voiceTestDurationSec,
    voiceTestUrl,
    voiceTestError,
    enableMic,
    disableMic,
    toggleMic,
    toggleMicMute,
    setMicGain,
    setMicMonitorEnabled,
    toggleSpeaker,
    setSpeakerEnabled,
    setSpeakerVolume,
    setEchoLevel,
    updateDsp,
    applyMixerScene,
    applyVoiceFilterPreset,
    applyVoiceChangerPreset,
    resetDsp,
    playTestSound,
    startVoiceTestRecording,
    stopVoiceTestRecording,
    toggleVoiceTestPlayback,
    clearVoiceTest,
    setPlaybackActive,
    getCaptureStream,
  };
}
