// src/lib/liveAudioClient.ts
/**
* Manual 16-bit PCM encoding (16kHz input) & gapless 24kHz PCM playback helper
* for Gemini Live API WebSocket sessions.
*/
function float32ToPcm16Base64(float32) {
	const len = float32.length;
	const buffer = new ArrayBuffer(len * 2);
	const view = new DataView(buffer);
	for (let i = 0; i < len; i++) {
		const s = Math.max(-1, Math.min(1, float32[i]));
		view.setInt16(i * 2, s < 0 ? s * 32768 : s * 32767, true);
	}
	const bytes = new Uint8Array(buffer);
	let binary = "";
	const chunk = 32768;
	for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
	return btoa(binary);
}
function base64Pcm16ToFloat32(base64) {
	const binary = atob(base64);
	const len = binary.length;
	const bytes = new Uint8Array(len);
	for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
	const sampleCount = Math.floor(bytes.byteLength / 2);
	const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
	const out = new Float32Array(sampleCount);
	for (let i = 0; i < sampleCount; i++) out[i] = view.getInt16(i * 2, true) / 32768;
	return out;
}
function buildWsUrl(pathWithQuery) {
	return `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}${pathWithQuery}`;
}
var Pcm24kPlayer = class {
	constructor(callbacks) {
		this.ctx = null;
		this.gainNode = null;
		this.analyser = null;
		this.freqData = null;
		this.nextStartTime = 0;
		this.activeSources = /* @__PURE__ */ new Set();
		this.volume = .9;
		this.callbacks = {};
		this.isSpeaking = false;
		this.idleTimer = null;
		this.meterRaf = null;
		if (callbacks) this.callbacks = callbacks;
	}
	setCallbacks(callbacks) {
		this.callbacks = callbacks;
	}
	ensureContext() {
		if (!this.ctx || this.ctx.state === "closed") {
			const AudioCtx = window.AudioContext || window.webkitAudioContext;
			this.ctx = new AudioCtx({ sampleRate: 24e3 });
			this.gainNode = this.ctx.createGain();
			this.gainNode.gain.value = this.volume;
			this.analyser = this.ctx.createAnalyser();
			this.analyser.fftSize = 64;
			this.analyser.smoothingTimeConstant = .72;
			this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
			this.gainNode.connect(this.analyser);
			this.analyser.connect(this.ctx.destination);
			this.nextStartTime = this.ctx.currentTime;
		}
		if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
		return this.ctx;
	}
	unlock() {
		this.ensureContext();
	}
	startMeter() {
		if (this.meterRaf !== null) return;
		const tick = () => {
			if (!this.isSpeaking || !this.analyser || !this.freqData) {
				this.meterRaf = null;
				return;
			}
			this.analyser.getByteFrequencyData(this.freqData);
			let sum = 0;
			for (let i = 0; i < this.freqData.length; i++) sum += this.freqData[i];
			const avg = sum / (this.freqData.length * 255);
			this.callbacks.onOutputLevel?.(Math.min(1, avg * 2.4));
			this.meterRaf = window.requestAnimationFrame(tick);
		};
		this.meterRaf = window.requestAnimationFrame(tick);
	}
	stopMeter() {
		if (this.meterRaf !== null) {
			window.cancelAnimationFrame(this.meterRaf);
			this.meterRaf = null;
		}
		this.callbacks.onOutputLevel?.(0);
	}
	markSpeakingStarted() {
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
	scheduleSpeakingStopped() {
		if (this.activeSources.size > 0) return;
		if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
		this.idleTimer = window.setTimeout(() => {
			this.idleTimer = null;
			if (this.activeSources.size === 0 && this.isSpeaking) {
				this.isSpeaking = false;
				this.stopMeter();
				this.callbacks.onSpeakingChange?.(false);
			}
		}, 180);
	}
	setVolume(vol) {
		this.volume = Math.max(0, Math.min(1, vol));
		if (this.gainNode && this.ctx) this.gainNode.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .03);
	}
	enqueueBase64Pcm(base64) {
		const ctx = this.ensureContext();
		const samples = base64Pcm16ToFloat32(base64);
		if (samples.length === 0) return;
		const audioBuffer = ctx.createBuffer(1, samples.length, 24e3);
		audioBuffer.getChannelData(0).set(samples);
		const source = ctx.createBufferSource();
		source.buffer = audioBuffer;
		source.connect(this.gainNode || ctx.destination);
		const now = ctx.currentTime;
		if (this.nextStartTime < now) this.nextStartTime = now + .02;
		const startAt = this.nextStartTime;
		this.nextStartTime = startAt + audioBuffer.duration;
		this.activeSources.add(source);
		this.markSpeakingStarted();
		source.onended = () => {
			this.activeSources.delete(source);
			if (this.activeSources.size === 0) this.scheduleSpeakingStopped();
		};
		source.start(startAt);
	}
	interrupt() {
		if (this.idleTimer !== null) {
			window.clearTimeout(this.idleTimer);
			this.idleTimer = null;
		}
		for (const src of this.activeSources) try {
			src.onended = null;
			src.stop();
		} catch {}
		this.activeSources.clear();
		if (this.ctx) this.nextStartTime = this.ctx.currentTime;
		if (this.isSpeaking) {
			this.isSpeaking = false;
			this.stopMeter();
			this.callbacks.onSpeakingChange?.(false);
		}
	}
	dispose() {
		this.interrupt();
		if (this.ctx && this.ctx.state !== "closed") this.ctx.close().catch(() => {});
		this.ctx = null;
		this.gainNode = null;
		this.analyser = null;
		this.freqData = null;
	}
};
async function startMic16kCapture(onAudioBase64, onLevel) {
	if (!navigator.mediaDevices?.getUserMedia) throw new Error("Browser tidak mendukung akses mikrofon langsung.");
	const stream = await navigator.mediaDevices.getUserMedia({ audio: {
		echoCancellation: true,
		noiseSuppression: true,
		autoGainControl: true
	} });
	const inputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16e3 });
	if (inputCtx.state === "suspended") await inputCtx.resume();
	const source = inputCtx.createMediaStreamSource(stream);
	const processor = inputCtx.createScriptProcessor(4096, 1, 1);
	const silentGain = inputCtx.createGain();
	silentGain.gain.value = 0;
	source.connect(processor);
	processor.connect(silentGain);
	silentGain.connect(inputCtx.destination);
	processor.onaudioprocess = (e) => {
		const channelData = e.inputBuffer.getChannelData(0);
		if (onLevel) {
			let sum = 0;
			for (let i = 0; i < channelData.length; i++) sum += channelData[i] * channelData[i];
			const rms = Math.sqrt(sum / channelData.length);
			onLevel(Math.min(100, Math.round(rms * 360)));
		}
		onAudioBase64(float32ToPcm16Base64(channelData));
	};
	return () => {
		try {
			processor.disconnect();
			source.disconnect();
			silentGain.disconnect();
		} catch {}
		stream.getTracks().forEach((t) => t.stop());
		if (inputCtx.state !== "closed") inputCtx.close().catch(() => {});
	};
}
export { buildWsUrl as n, startMic16kCapture as r, Pcm24kPlayer as t };
