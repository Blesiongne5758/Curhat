// src/lib/soundscapeEngine.ts
var SOUNDSCAPE_PRESETS = [
	{
		id: "rain_piano",
		title: "Hujan Sore & Hangat",
		subtitle: "Rintik hujan lembut dengan nada penenang hati",
		moodLabel: "Rileks",
		chordHz: [
			220,
			277.18,
			329.63,
			440
		],
		noiseCutoffHz: 900,
		noiseGain: .08
	},
	{
		id: "ocean_432",
		title: "Ombak Tenang 432Hz",
		subtitle: "Gelombang lembut untuk melepas beban pikiran",
		moodLabel: "Damai",
		chordHz: [
			216,
			272.1,
			324,
			432
		],
		noiseCutoffHz: 520,
		noiseGain: .11
	},
	{
		id: "night_lofi",
		title: "Malam Sunyi Lo-Fi",
		subtitle: "Akord senja pelan sebelum istirahat tidur",
		moodLabel: "Hangat",
		chordHz: [
			196,
			246.94,
			293.66,
			369.99
		],
		noiseCutoffHz: 680,
		noiseGain: .04
	},
	{
		id: "breath_calm",
		title: "Ruang Napas Pelan",
		subtitle: "Frekuensi stabil untuk menemani latihan napas 4-7-8",
		moodLabel: "Fokus",
		chordHz: [
			174,
			261.63,
			349.23
		],
		noiseCutoffHz: 420,
		noiseGain: .05
	}
];
var CalmingSoundscapeEngine = class {
	constructor() {
		this.ctx = null;
		this.masterGain = null;
		this.oscList = [];
		this.noiseSource = null;
		this.chimeTimer = null;
		this.activePreset = null;
		this.volume = .6;
	}
	ensureCtx() {
		if (!this.ctx || this.ctx.state === "closed") {
			const AudioCtx = window.AudioContext || window.webkitAudioContext;
			this.ctx = new AudioCtx();
			this.masterGain = this.ctx.createGain();
			this.masterGain.gain.value = this.volume;
			this.masterGain.connect(this.ctx.destination);
		}
		if (this.ctx.state === "suspended") this.ctx.resume();
		return this.ctx;
	}
	setVolume(percent) {
		this.volume = Math.max(0, Math.min(1, percent / 100));
		if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .08);
	}
	getActivePreset() {
		return this.activePreset;
	}
	start(presetId) {
		this.stop();
		const preset = SOUNDSCAPE_PRESETS.find((p) => p.id === presetId) || SOUNDSCAPE_PRESETS[0];
		const ctx = this.ensureCtx();
		const out = this.masterGain;
		this.activePreset = preset.id;
		preset.chordHz.forEach((freq, idx) => {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = idx % 2 === 0 ? "sine" : "triangle";
			osc.frequency.value = freq;
			gain.gain.value = .001;
			gain.gain.exponentialRampToValueAtTime(.035 / (idx * .4 + 1), ctx.currentTime + 1.4);
			osc.connect(gain);
			gain.connect(out);
			osc.start();
			this.oscList.push(osc);
		});
		const bufferSize = ctx.sampleRate * 3;
		const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
		const output = noiseBuffer.getChannelData(0);
		let b0 = 0;
		let b1 = 0;
		let b2 = 0;
		for (let i = 0; i < bufferSize; i++) {
			const white = Math.random() * 2 - 1;
			b0 = .99765 * b0 + white * .099046;
			b1 = .963 * b1 + white * .2965164;
			b2 = .57 * b2 + white * 1.0526913;
			output[i] = (b0 + b1 + b2 + white * .1848) * .06;
		}
		const noise = ctx.createBufferSource();
		noise.buffer = noiseBuffer;
		noise.loop = true;
		const filter = ctx.createBiquadFilter();
		filter.type = "lowpass";
		filter.frequency.value = preset.noiseCutoffHz;
		const noiseGain = ctx.createGain();
		noiseGain.gain.value = preset.noiseGain;
		noise.connect(filter);
		filter.connect(noiseGain);
		noiseGain.connect(out);
		noise.start();
		this.noiseSource = noise;
		let step = 0;
		this.chimeTimer = window.setInterval(() => {
			if (!this.ctx || !this.masterGain) return;
			const now = this.ctx.currentTime;
			const note = preset.chordHz[step % preset.chordHz.length] * 2;
			step += 1;
			const osc = this.ctx.createOscillator();
			const g = this.ctx.createGain();
			osc.type = "sine";
			osc.frequency.setValueAtTime(note, now);
			g.gain.setValueAtTime(5e-4, now);
			g.gain.exponentialRampToValueAtTime(.03, now + .12);
			g.gain.exponentialRampToValueAtTime(1e-4, now + 2.6);
			osc.connect(g);
			g.connect(this.masterGain);
			osc.start(now);
			osc.stop(now + 2.7);
		}, 3400);
	}
	stop() {
		this.activePreset = null;
		if (this.chimeTimer !== null) {
			window.clearInterval(this.chimeTimer);
			this.chimeTimer = null;
		}
		this.oscList.forEach((osc) => {
			try {
				osc.stop();
				osc.disconnect();
			} catch {}
		});
		this.oscList = [];
		if (this.noiseSource) {
			try {
				this.noiseSource.stop();
				this.noiseSource.disconnect();
			} catch {}
			this.noiseSource = null;
		}
	}
};
export { SOUNDSCAPE_PRESETS as n, CalmingSoundscapeEngine as t };
