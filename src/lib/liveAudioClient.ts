/**
 * Manual 16-bit PCM encoding (16kHz input) & gapless 24kHz PCM playback helper
 * for Gemini Live API WebSocket sessions.
 */
import {
  analyzeFrequencyBins,
  createAdaptiveSpeechMeter,
  IDLE_VOICE_FRAME,
  type EloraVoiceFrame,
} from './eloraLipSync';

export function float32ToPcm16Base64(float32: Float32Array): string {
  const len = float32.length;
  const buffer = new ArrayBuffer(len * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < len; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

export function buildWsUrl(pathWithQuery: string): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${pathWithQuery}`;
}

export interface Pcm24kPlayerCallbacks {
  onSpeakingChange?: (speaking: boolean) => void;
  onOutputLevel?: (level: number) => void;
  onOutputSpectrum?: (frame: EloraVoiceFrame) => void;
}

export class Pcm24kPlayer {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private nextStartTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private volume = 0.9;
  private callbacks: Pcm24kPlayerCallbacks = {};
  private isSpeaking = false;
  private idleTimer: number | null = null;
  private meterRaf: number | null = null;
  private speechMeter = createAdaptiveSpeechMeter();

  constructor(callbacks?: Pcm24kPlayerCallbacks) {
    if (callbacks) {
      this.callbacks = callbacks;
    }
  }

  public setCallbacks(callbacks: Pcm24kPlayerCallbacks) {
    this.callbacks = callbacks;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ sampleRate: 24000 });
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.34;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.nextStartTime = this.ctx.currentTime;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private startMeter() {
    if (this.meterRaf !== null) return;
    const tick = () => {
      if (!this.isSpeaking || !this.analyser || !this.freqData || !this.ctx) {
        this.meterRaf = null;
        return;
      }
      this.analyser.getByteFrequencyData(this.freqData);
      const frame = analyzeFrequencyBins(
        this.freqData,
        this.ctx.sampleRate,
        this.analyser.fftSize,
        this.speechMeter
      );
      this.callbacks.onOutputSpectrum?.(frame);
      this.callbacks.onOutputLevel?.(frame.level);
      this.meterRaf = window.requestAnimationFrame(tick);
    };
    this.meterRaf = window.requestAnimationFrame(tick);
  }

  private stopMeter() {
    if (this.meterRaf !== null) {
      window.cancelAnimationFrame(this.meterRaf);
      this.meterRaf = null;
    }
    this.speechMeter = createAdaptiveSpeechMeter();
    this.callbacks.onOutputSpectrum?.(IDLE_VOICE_FRAME);
    this.callbacks.onOutputLevel?.(0);
  }

  private markSpeakingStarted() {
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (!this.isSpeaking) {
      this.isSpeaking = true;
      this.callbacks.onSpeakingChange?.(true);
    }
    this.startMeter();
  }

  private scheduleSpeakingStopped() {
    if (this.activeSources.size > 0) return;
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
    }
    this.idleTimer = window.setTimeout(() => {
      this.idleTimer = null;
      if (this.activeSources.size === 0 && this.isSpeaking) {
        this.isSpeaking = false;
        this.stopMeter();
        this.callbacks.onSpeakingChange?.(false);
      }
    }, 180);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public enqueueBase64Pcm(base64: string) {
    const ctx = this.ensureContext();
    const samples = base64Pcm16ToFloat32(base64);
    if (samples.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.gainNode || ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.02;
    }
    const startAt = this.nextStartTime;
    this.nextStartTime = startAt + audioBuffer.duration;

    this.activeSources.add(source);
    this.markSpeakingStarted();
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0) {
        this.scheduleSpeakingStopped();
      }
    };
    source.start(startAt);
  }

  public interrupt() {
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeSources.clear();
    if (this.ctx) {
      this.nextStartTime = this.ctx.currentTime;
    }
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.stopMeter();
      this.callbacks.onSpeakingChange?.(false);
    }
  }

  public dispose() {
    this.interrupt();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.gainNode = null;
    this.analyser = null;
    this.freqData = null;
  }
}

export async function startMic16kCapture(
  onAudioBase64: (base64: string) => void,
  onLevel?: (level: number) => void
): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Browser tidak mendukung akses mikrofon langsung.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const inputCtx = new AudioCtx({ sampleRate: 16000 });
  if (inputCtx.state === 'suspended') {
    await inputCtx.resume();
  }

  const source = inputCtx.createMediaStreamSource(stream);
  const processor = inputCtx.createScriptProcessor(4096, 1, 1);

  // Silent sink so ScriptProcessor fires without mic self-echo
  const silentGain = inputCtx.createGain();
  silentGain.gain.value = 0;

  source.connect(processor);
  processor.connect(silentGain);
  silentGain.connect(inputCtx.destination);

  processor.onaudioprocess = (e) => {
    const channelData = e.inputBuffer.getChannelData(0);
    if (onLevel) {
      let sum = 0;
      for (let i = 0; i < channelData.length; i++) {
        sum += channelData[i] * channelData[i];
      }
      const rms = Math.sqrt(sum / channelData.length);
      onLevel(Math.min(100, Math.round(rms * 360)));
    }
    const base64 = float32ToPcm16Base64(channelData);
    onAudioBase64(base64);
  };

  return () => {
    try {
      processor.disconnect();
      source.disconnect();
      silentGain.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    stream.getTracks().forEach((t) => t.stop());
    if (inputCtx.state !== 'closed') {
      void inputCtx.close().catch(() => {});
    }
  };
}
