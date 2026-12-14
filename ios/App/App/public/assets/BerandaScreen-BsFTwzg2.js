import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { S as isChristmasThemeActive, a as LuneaBrand, b as ChristmasFestiveBanner, l as INITIAL_CHRISTMAS_SETTINGS, n as MOOD_OPTIONS, r as getMoodOption, s as ResilientImage, t as moderateEloraText, u as LUNEA_IMAGES } from "./index-CRgxip9D.js";
import { t as CalmingSoundscapeEngine } from "./soundscapeEngine-dmsUQ5Wv.js";
import { t as RandomSpotlightBanner } from "./RandomSpotlightBanner-kOJx5Da8.js";
import { t as compressImageFileToDataUrl } from "./imageUpload-3Fz9oHJK.js";
import { n as buildWsUrl, r as startMic16kCapture, t as Pcm24kPlayer } from "./liveAudioClient-BeMEVdHR.js";
// src/components/GuidedCalmSessionCard.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var BREATHING_PATTERNS = [
	{
		id: "4-7-8",
		name: "Napas 4-7-8",
		cadenceLabel: "4s Tarik · 7s Tahan · 8s Hembus",
		benefit: "Membantu meredakan cemas dan menurunkan ketegangan tubuh",
		phases: [
			{
				key: "inhale",
				label: "Tarik Napas",
				hint: "Hirup perlahan lewat hidung",
				seconds: 4
			},
			{
				key: "hold",
				label: "Tahan Lembut",
				hint: "Rasakan dada mengembang tenang",
				seconds: 7
			},
			{
				key: "exhale",
				label: "Hembuskan",
				hint: "Keluarkan napas pelan lewat mulut",
				seconds: 8
			}
		]
	},
	{
		id: "box",
		name: "Box Breathing",
		cadenceLabel: "4s Tarik · 4s Tahan · 4s Hembus · 4s Jeda",
		benefit: "Menyeimbangkan fokus saat pikiran terasa penuh",
		phases: [
			{
				key: "inhale",
				label: "Tarik Napas",
				hint: "Isi paru-paru dengan lembut",
				seconds: 4
			},
			{
				key: "hold",
				label: "Tahan",
				hint: "Jaga bahu tetap rileks",
				seconds: 4
			},
			{
				key: "exhale",
				label: "Hembuskan",
				hint: "Lepaskan ketegangan perlahan",
				seconds: 4
			},
			{
				key: "rest",
				label: "Jeda Tenang",
				hint: "Nikmati hening sejenak",
				seconds: 4
			}
		]
	},
	{
		id: "coherent",
		name: "Napas Koheren",
		cadenceLabel: "5s Tarik · 5s Hembus",
		benefit: "Ritme halus untuk menenangkan detak jantung sepanjang hari",
		phases: [{
			key: "inhale",
			label: "Tarik Napas",
			hint: "Tarik napas dalam dan teratur",
			seconds: 5
		}, {
			key: "exhale",
			label: "Hembuskan",
			hint: "Hembuskan perlahan hingga tuntas",
			seconds: 5
		}]
	}
];
var MEDITATION_PROGRAMS = [
	{
		id: "grounding",
		name: "Jeda Grounding",
		durationLabel: "3 menit · 4 tahap",
		focusLabel: "Mengembalikan rasa aman ke momen saat ini",
		steps: [
			{
				title: "Duduk Nyaman & Rasakan Pijakan",
				prompt: "Sandarkan punggung dengan rileks. Rasakan telapak kakimu menyentuh lantai atau alas dengan stabil.",
				durationSec: 40
			},
			{
				title: "Kendurkan Bahu & Rahang",
				prompt: "Tarik napas pelan, lalu turunkan kedua bahumu menjauh dari telinga. Lemaskan rahang dan otot dahimu.",
				durationSec: 45
			},
			{
				title: "Amati Sekitar Tanpa Menghakimi",
				prompt: "Sadari suara lembut di sekitarmu dan suhu udara di kulit. Biarkan pikiran datang dan pergi seperti awan.",
				durationSec: 50
			},
			{
				title: "Niat Lembut untuk Hari Ini",
				prompt: "Katakan dalam hati: aku aman di detik ini, dan aku berhak mengambil langkah pelan-pelan.",
				durationSec: 45
			}
		]
	},
	{
		id: "body-scan",
		name: "Body Scan Relaksasi",
		durationLabel: "4 menit · 4 tahap",
		focusLabel: "Melepas lelah fisik dari kepala hingga kaki",
		steps: [
			{
				title: "Kesadaran Kepala & Wajah",
				prompt: "Pejamkan mata sejenak jika nyaman. Lemaskan kelopak mata, pipi, dan bagian belakang lehermu.",
				durationSec: 55
			},
			{
				title: "Dada & Punggung Atas",
				prompt: "Arahkan perhatian ke detak napas di dada. Setiap kali menghembuskan napas, bayangkan beban ikut luruh.",
				durationSec: 65
			},
			{
				title: "Perut & Kedua Tangan",
				prompt: "Lemaskan perut agar napas bergerak bebas. Biarkan kedua telapak tangan terbuka ringan di pangkuan.",
				durationSec: 60
			},
			{
				title: "Tungkai Hingga Ujung Kaki",
				prompt: "Rasakan rasa hangat menjalar lembut ke lutut, betis, hingga jari kaki. Tubuhmu kini jauh lebih ringan.",
				durationSec: 60
			}
		]
	},
	{
		id: "self-compassion",
		name: "Kasih Diri",
		durationLabel: "2 menit · 3 tahap",
		focusLabel: "Menenangkan suara kritik di dalam pikiran",
		steps: [
			{
				title: "Letakkan Tangan di Dada",
				prompt: "Sentuhkan telapak tangan dengan lembut di dada atau bahu. Rasakan kehangatan sentuhanmu sendiri.",
				durationSec: 40
			},
			{
				title: "Terima Perasaan yang Hadir",
				prompt: "Apa pun yang sedang terasa berat hari ini wajar terjadi. Kamu tidak harus sempurna untuk tetap berharga.",
				durationSec: 45
			},
			{
				title: "Pelukan Tenang Penutup",
				prompt: "Tarik satu napas hangat, lalu hembuskan dengan senyum tipis. Terima kasih sudah bertahan hingga detik ini.",
				durationSec: 35
			}
		]
	}
];
var BREATH_DURATION_OPTIONS = [
	{
		label: "1 mnt",
		seconds: 60
	},
	{
		label: "3 mnt",
		seconds: 180
	},
	{
		label: "5 mnt",
		seconds: 300
	}
];
var COMPLETION_MOODS = [
	"Lebih Tenang",
	"Rileks",
	"Lega"
];
function formatClock(totalSeconds) {
	const safe = Math.max(0, Math.floor(totalSeconds));
	return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}
function playSoftPhaseChime(ctx, phase) {
	if (!ctx) return;
	try {
		if (ctx.state === "suspended") ctx.resume();
		const now = ctx.currentTime;
		const freqMap = {
			inhale: 392,
			hold: 440,
			exhale: 329.63,
			rest: 293.66,
			done: 523.25
		};
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sine";
		osc.frequency.setValueAtTime(freqMap[phase], now);
		gain.gain.setValueAtTime(1e-4, now);
		gain.gain.exponentialRampToValueAtTime(.045, now + .08);
		gain.gain.exponentialRampToValueAtTime(1e-4, now + .9);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .95);
	} catch {}
}
function CalmingWaterWaves({ active, tideLevel = .5 }) {
	const tideOffsetY = Math.round((1 - tideLevel) * 14);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"aria-hidden": "true",
		className: `pointer-events-none absolute inset-x-0 bottom-0 h-28 overflow-hidden transition-opacity duration-700 ${active ? "opacity-100" : "opacity-45"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-x-0 bottom-0 h-24 transition-transform duration-1000 ease-out",
				style: { transform: `translate3d(0, ${tideOffsetY}px, 0)` },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lunea-wave-track-slow flex w-[200%] h-full text-light-secondary-container/75 dark:text-dark-secondary-container/55",
					style: { animationPlayState: active ? "running" : "paused" },
					children: [0, 1].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
						viewBox: "0 0 600 120",
						preserveAspectRatio: "none",
						className: "w-1/2 h-full shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							fill: "currentColor",
							d: "M0,48 C75,18 150,76 225,48 C300,20 375,74 450,48 C525,22 562,62 600,48 L600,120 L0,120 Z"
						})
					}, idx))
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-x-0 bottom-0 h-20 transition-transform duration-1000 ease-out",
				style: { transform: `translate3d(0, ${Math.round(tideOffsetY * .65)}px, 0)` },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lunea-wave-track flex w-[200%] h-full text-light-primary/15 dark:text-dark-primary/18",
					style: { animationPlayState: active ? "running" : "paused" },
					children: [0, 1].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
						viewBox: "0 0 600 120",
						preserveAspectRatio: "none",
						className: "w-1/2 h-full shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							fill: "currentColor",
							d: "M0,56 C100,82 200,24 300,56 C400,88 500,26 600,56 L600,120 L0,120 Z"
						})
					}, idx))
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-x-0 bottom-0 h-14",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lunea-wave-track-slow flex w-[200%] h-full text-light-primary/10 dark:text-dark-primary/12",
					style: { animationPlayState: active ? "running" : "paused" },
					children: [0, 1].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
						viewBox: "0 0 600 120",
						preserveAspectRatio: "none",
						className: "w-1/2 h-full shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							fill: "currentColor",
							d: "M0,62 C120,36 220,86 340,58 C440,34 520,82 600,62 L600,120 L0,120 Z"
						})
					}, idx))
				})
			})
		]
	});
}
function GuidedCalmSessionCard() {
	const [mode, setMode] = (0, import_react.useState)(null);
	const [closingMode, setClosingMode] = (0, import_react.useState)(null);
	const [lastMode, setLastMode] = (0, import_react.useState)("breathing");
	const [panelExpanded, setPanelExpanded] = (0, import_react.useState)(false);
	const closeTimerRef = (0, import_react.useRef)(null);
	const openRafRef = (0, import_react.useRef)(null);
	const renderedMode = mode ?? closingMode;
	const [patternId, setPatternId] = (0, import_react.useState)(BREATHING_PATTERNS[0].id);
	const [breathTargetSec, setBreathTargetSec] = (0, import_react.useState)(BREATH_DURATION_OPTIONS[0].seconds);
	const [breathRunning, setBreathRunning] = (0, import_react.useState)(false);
	const [breathState, setBreathState] = (0, import_react.useState)({
		elapsedSec: 0,
		phaseIndex: 0,
		phaseRemainingSec: BREATHING_PATTERNS[0].phases[0].seconds,
		cyclesCompleted: 0,
		finished: false
	});
	const [meditationId, setMeditationId] = (0, import_react.useState)(MEDITATION_PROGRAMS[0].id);
	const [meditationRunning, setMeditationRunning] = (0, import_react.useState)(false);
	const [meditationState, setMeditationState] = (0, import_react.useState)({
		stepIndex: 0,
		stepRemainingSec: MEDITATION_PROGRAMS[0].steps[0].durationSec,
		finished: false
	});
	const [ambientEnabled, setAmbientEnabled] = (0, import_react.useState)(true);
	const [chimeEnabled, setChimeEnabled] = (0, import_react.useState)(true);
	const [selectedPostMood, setSelectedPostMood] = (0, import_react.useState)(null);
	const [completedSessionsCount, setCompletedSessionsCount] = (0, import_react.useState)(0);
	const chimeCtxRef = (0, import_react.useRef)(null);
	const soundscapeRef = (0, import_react.useRef)(null);
	const breathCountedRef = (0, import_react.useRef)(false);
	const meditationCountedRef = (0, import_react.useRef)(false);
	const activePattern = (0, import_react.useMemo)(() => BREATHING_PATTERNS.find((p) => p.id === patternId) || BREATHING_PATTERNS[0], [patternId]);
	const activePhase = activePattern.phases[breathState.phaseIndex] || activePattern.phases[0];
	const activeMeditation = (0, import_react.useMemo)(() => MEDITATION_PROGRAMS.find((m) => m.id === meditationId) || MEDITATION_PROGRAMS[0], [meditationId]);
	const activeMeditationStep = activeMeditation.steps[meditationState.stepIndex] || activeMeditation.steps[0];
	const totalMeditationSeconds = (0, import_react.useMemo)(() => activeMeditation.steps.reduce((acc, s) => acc + s.durationSec, 0), [activeMeditation]);
	const remainingMeditationSeconds = (0, import_react.useMemo)(() => {
		return activeMeditation.steps.slice(meditationState.stepIndex + 1).reduce((acc, s) => acc + s.durationSec, 0) + meditationState.stepRemainingSec;
	}, [
		activeMeditation,
		meditationState.stepIndex,
		meditationState.stepRemainingSec
	]);
	const ensureChimeCtx = (0, import_react.useCallback)(() => {
		if (!chimeCtxRef.current || chimeCtxRef.current.state === "closed") {
			const AudioCtx = window.AudioContext || window.webkitAudioContext;
			if (AudioCtx) chimeCtxRef.current = new AudioCtx();
		}
		return chimeCtxRef.current;
	}, []);
	const syncAmbientSoundscape = (0, import_react.useCallback)((shouldPlay, targetMode) => {
		if (!shouldPlay || !ambientEnabled) {
			soundscapeRef.current?.stop();
			return;
		}
		if (!soundscapeRef.current) soundscapeRef.current = new CalmingSoundscapeEngine();
		soundscapeRef.current.setVolume(45);
		soundscapeRef.current.start(targetMode === "breathing" ? "breath_calm" : "ocean_432");
	}, [ambientEnabled]);
	const isAnyRunning = mode === "breathing" ? breathRunning : mode === "meditation" ? meditationRunning : false;
	(0, import_react.useEffect)(() => {
		syncAmbientSoundscape(isAnyRunning, mode ?? lastMode);
	}, [
		isAnyRunning,
		mode,
		lastMode,
		syncAmbientSoundscape
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
			if (openRafRef.current !== null) window.cancelAnimationFrame(openRafRef.current);
			soundscapeRef.current?.stop();
			if (chimeCtxRef.current && chimeCtxRef.current.state !== "closed") chimeCtxRef.current.close().catch(() => {});
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!breathRunning) return;
		const id = window.setInterval(() => {
			setBreathState((prev) => {
				const nextElapsed = prev.elapsedSec + 1;
				if (nextElapsed >= breathTargetSec) return {
					...prev,
					elapsedSec: breathTargetSec,
					phaseRemainingSec: 0,
					finished: true
				};
				if (prev.phaseRemainingSec > 1) return {
					...prev,
					elapsedSec: nextElapsed,
					phaseRemainingSec: prev.phaseRemainingSec - 1
				};
				const nextIdx = (prev.phaseIndex + 1) % activePattern.phases.length;
				return {
					elapsedSec: nextElapsed,
					phaseIndex: nextIdx,
					phaseRemainingSec: activePattern.phases[nextIdx].seconds,
					cyclesCompleted: nextIdx === 0 ? prev.cyclesCompleted + 1 : prev.cyclesCompleted,
					finished: false
				};
			});
		}, 1e3);
		return () => window.clearInterval(id);
	}, [
		breathRunning,
		breathTargetSec,
		activePattern
	]);
	(0, import_react.useEffect)(() => {
		if (breathState.finished) {
			setBreathRunning(false);
			if (!breathCountedRef.current) {
				breathCountedRef.current = true;
				setCompletedSessionsCount((c) => c + 1);
				if (chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), "done");
			}
			return;
		}
		if (breathRunning && breathState.elapsedSec > 0 && chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), activePhase.key);
	}, [
		breathState.phaseIndex,
		breathState.finished,
		chimeEnabled,
		ensureChimeCtx
	]);
	(0, import_react.useEffect)(() => {
		if (!meditationRunning) return;
		const id = window.setInterval(() => {
			setMeditationState((prev) => {
				if (prev.stepRemainingSec > 1) return {
					...prev,
					stepRemainingSec: prev.stepRemainingSec - 1
				};
				if (prev.stepIndex + 1 < activeMeditation.steps.length) {
					const nextIdx = prev.stepIndex + 1;
					return {
						stepIndex: nextIdx,
						stepRemainingSec: activeMeditation.steps[nextIdx].durationSec,
						finished: false
					};
				}
				return {
					...prev,
					stepRemainingSec: 0,
					finished: true
				};
			});
		}, 1e3);
		return () => window.clearInterval(id);
	}, [meditationRunning, activeMeditation]);
	(0, import_react.useEffect)(() => {
		if (meditationState.finished) {
			setMeditationRunning(false);
			if (!meditationCountedRef.current) {
				meditationCountedRef.current = true;
				setCompletedSessionsCount((c) => c + 1);
				if (chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), "done");
			}
			return;
		}
		if (meditationRunning && meditationState.stepIndex > 0 && chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), "hold");
	}, [
		meditationState.stepIndex,
		meditationState.finished,
		chimeEnabled,
		ensureChimeCtx
	]);
	const resetBreathing = (nextPatternId = patternId) => {
		const targetPattern = BREATHING_PATTERNS.find((p) => p.id === nextPatternId) || BREATHING_PATTERNS[0];
		breathCountedRef.current = false;
		setBreathRunning(false);
		setBreathState({
			elapsedSec: 0,
			phaseIndex: 0,
			phaseRemainingSec: targetPattern.phases[0].seconds,
			cyclesCompleted: 0,
			finished: false
		});
		setSelectedPostMood(null);
	};
	const resetMeditation = (nextMeditationId = meditationId) => {
		const targetProgram = MEDITATION_PROGRAMS.find((m) => m.id === nextMeditationId) || MEDITATION_PROGRAMS[0];
		meditationCountedRef.current = false;
		setMeditationRunning(false);
		setMeditationState({
			stepIndex: 0,
			stepRemainingSec: targetProgram.steps[0].durationSec,
			finished: false
		});
		setSelectedPostMood(null);
	};
	const handleSelectMode = (nextMode) => {
		if (closeTimerRef.current !== null) {
			window.clearTimeout(closeTimerRef.current);
			closeTimerRef.current = null;
		}
		if (openRafRef.current !== null) {
			window.cancelAnimationFrame(openRafRef.current);
			openRafRef.current = null;
		}
		const targetMode = nextMode !== null && nextMode === mode ? null : nextMode;
		setBreathRunning(false);
		setMeditationRunning(false);
		if (targetMode === null) {
			if (mode !== null) {
				setClosingMode(mode);
				setPanelExpanded(false);
				closeTimerRef.current = window.setTimeout(() => {
					setClosingMode(null);
					closeTimerRef.current = null;
				}, 340);
			} else setPanelExpanded(false);
			setMode(null);
			return;
		}
		const wasClosed = mode === null && closingMode === null;
		setLastMode(targetMode);
		setClosingMode(null);
		setMode(targetMode);
		if (wasClosed) {
			setPanelExpanded(false);
			openRafRef.current = window.requestAnimationFrame(() => {
				openRafRef.current = window.requestAnimationFrame(() => {
					setPanelExpanded(true);
					openRafRef.current = null;
				});
			});
		} else setPanelExpanded(true);
	};
	const handleToggleBreathing = () => {
		if (breathState.finished) {
			breathCountedRef.current = false;
			setBreathState({
				elapsedSec: 0,
				phaseIndex: 0,
				phaseRemainingSec: activePattern.phases[0].seconds,
				cyclesCompleted: 0,
				finished: false
			});
			setSelectedPostMood(null);
			setBreathRunning(true);
			if (chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), activePattern.phases[0].key);
			return;
		}
		const next = !breathRunning;
		setBreathRunning(next);
		if (next && chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), activePhase.key);
	};
	const handleToggleMeditation = () => {
		if (meditationState.finished) {
			meditationCountedRef.current = false;
			setMeditationState({
				stepIndex: 0,
				stepRemainingSec: activeMeditation.steps[0].durationSec,
				finished: false
			});
			setSelectedPostMood(null);
			setMeditationRunning(true);
			if (chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), "inhale");
			return;
		}
		const next = !meditationRunning;
		setMeditationRunning(next);
		if (next && chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), "inhale");
	};
	const breathOrbScale = (0, import_react.useMemo)(() => {
		if (!breathRunning) return .86;
		if (activePhase.key === "inhale" || activePhase.key === "hold") return 1.12;
		return .78;
	}, [breathRunning, activePhase.key]);
	const breathOrbDurationMs = breathRunning ? Math.max(600, activePhase.seconds * 900) : 350;
	const breathRemainingTotal = Math.max(0, breathTargetSec - breathState.elapsedSec);
	const meditationElapsedSec = totalMeditationSeconds - remainingMeditationSeconds;
	const meditationProgressPct = totalMeditationSeconds ? Math.min(100, Math.round(meditationElapsedSec / totalMeditationSeconds * 100)) : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Latihan Pernapasan dan Meditasi Terpandu",
		className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
					children: "Ruang Tenang · Napas & Meditasi"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
					children: completedSessionsCount > 0 ? `${completedSessionsCount} sesi selesai hari ini · Ambil jeda sejenak untuk menenangkan pikiran` : "Ambil jeda 1–5 menit untuk meredakan cemas dan menenangkan diri"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-gutter-xs shrink-0 self-start sm:self-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "tablist",
					"aria-label": "Pilih mode ketenangan",
					className: "inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": mode === "breathing",
						"aria-expanded": mode === "breathing",
						onClick: () => handleSelectMode("breathing"),
						className: `min-h-[40px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${mode === "breathing" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
						children: "Pernapasan"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": mode === "meditation",
						"aria-expanded": mode === "meditation",
						onClick: () => handleSelectMode("meditation"),
						className: `min-h-[40px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${mode === "meditation" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
						children: "Meditasi"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": panelExpanded ? "Tutup Ruang Meditasi" : "Buka Ruang Meditasi",
					"aria-expanded": panelExpanded,
					title: panelExpanded ? "Tutup Ruang Meditasi" : "Buka Ruang Meditasi",
					onClick: () => handleSelectMode(mode !== null ? null : lastMode),
					className: "w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface flex items-center justify-center transition-colors shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: panelExpanded ? "expand_less" : "expand_more"
					})
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"aria-hidden": !panelExpanded,
			className: `grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${panelExpanded ? "grid-rows-[1fr] opacity-100 translate-y-0" : "grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-hidden",
				children: renderedMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `pt-gutter-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${panelExpanded ? "translate-y-0" : "-translate-y-3"}`,
					children: renderedMode === "breathing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs",
								children: BREATHING_PATTERNS.map((pattern) => {
									const selected = pattern.id === activePattern.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setPatternId(pattern.id);
											resetBreathing(pattern.id);
										},
										className: `min-h-[48px] text-left rounded-lg border px-gutter-md py-gutter-sm transition-colors ${selected ? "bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
											children: pattern.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
											children: pattern.cadenceLabel
										})]
									}, pattern.id);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-lg flex flex-col sm:flex-row items-center gap-gutter-lg",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalmingWaterWaves, {
										active: breathRunning,
										tideLevel: !breathRunning ? .45 : activePhase.key === "inhale" || activePhase.key === "hold" ? .92 : .32
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 w-36 h-36 flex items-center justify-center shrink-0",
										children: [
											breathRunning && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												"aria-hidden": "true",
												className: "lunea-ripple-ring absolute inset-2 rounded-full border border-light-primary/35 dark:border-dark-primary/40"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												"aria-hidden": "true",
												className: "lunea-ripple-ring absolute inset-2 rounded-full border border-light-primary/25 dark:border-dark-primary/30",
												style: { animationDelay: "2.25s" }
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												"aria-hidden": "true",
												className: "absolute inset-3 rounded-full bg-light-secondary-container/80 dark:bg-dark-secondary-container/80",
												style: {
													transform: `scale(${breathOrbScale})`,
													opacity: breathRunning ? .92 : .65,
													transition: `transform ${breathOrbDurationMs}ms cubic-bezier(0.4, 0, 0.2, 1), opacity 300ms ease`
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												"aria-hidden": "true",
												className: "absolute inset-7 rounded-full bg-light-primary/20 dark:bg-dark-primary/20 border border-light-primary/35 dark:border-dark-primary/35",
												style: {
													transform: `scale(${breathOrbScale})`,
													transition: `transform ${breathOrbDurationMs}ms cubic-bezier(0.4, 0, 0.2, 1)`
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative z-10 flex flex-col items-center justify-center text-center px-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums",
													children: breathState.finished ? "0" : breathState.phaseRemainingSec
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-md text-light-primary dark:text-dark-primary",
													children: breathState.finished ? "Selesai" : activePhase.label
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 flex-1 flex flex-col gap-gutter-sm text-center sm:text-left min-w-0 w-full",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
												children: breathState.finished ? "Sesi pernapasan selesai dengan tenang" : breathRunning ? activePhase.hint : `${activePattern.name} · Siap dimulai`
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5",
												children: activePattern.benefit
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
												children: [
													"Sisa waktu ",
													formatClock(breathRemainingTotal),
													" · ",
													breathState.cyclesCompleted,
													" siklus selesai"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap items-center justify-center sm:justify-start gap-gutter-xs",
												children: BREATH_DURATION_OPTIONS.map((opt) => {
													const active = breathTargetSec === opt.seconds;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => {
															setBreathTargetSec(opt.seconds);
															resetBreathing();
														},
														className: `min-h-[40px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${active ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
														children: opt.label
													}, opt.seconds);
												})
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleToggleBreathing,
										className: "min-h-[44px] inline-flex items-center gap-1.5 px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: breathRunning ? "pause" : breathState.finished ? "replay" : "play_arrow"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: breathRunning ? "Jeda" : breathState.finished ? "Ulangi Sesi" : breathState.elapsedSec > 0 ? "Lanjutkan" : "Mulai Napas" })]
									}), (breathState.elapsedSec > 0 || breathState.finished) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => resetBreathing(),
										className: "min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: "restart_alt"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset" })]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": ambientEnabled,
										onClick: () => setAmbientEnabled((prev) => !prev),
										className: `min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${ambientEnabled ? "bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 border-light-primary/40 text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: ambientEnabled ? "spa" : "volume_off"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Musik Tenang" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": chimeEnabled,
										onClick: () => setChimeEnabled((prev) => !prev),
										"aria-label": "Bunyi tanda pergantian fase napas",
										className: `min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${chimeEnabled ? "bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 border-light-primary/40 text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: chimeEnabled ? "notifications_active" : "notifications_off"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Bel Fase" })]
									})]
								})]
							}),
							breathState.finished && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm",
									children: "Bagus sekali! Bagaimana perasaanmu setelah latihan napas?"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs",
									children: COMPLETION_MOODS.map((mood) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setSelectedPostMood(mood),
										className: `min-h-[36px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${selectedPostMood === mood ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container-lowest text-light-on-surface"}`,
										children: mood
									}, mood))
								})]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs",
								children: MEDITATION_PROGRAMS.map((program) => {
									const selected = program.id === activeMeditation.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setMeditationId(program.id);
											resetMeditation(program.id);
										},
										className: `min-h-[48px] text-left rounded-lg border px-gutter-md py-gutter-sm transition-colors ${selected ? "bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
											children: program.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
											children: program.durationLabel
										})]
									}, program.id);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-lg pb-10 flex flex-col gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalmingWaterWaves, {
										active: meditationRunning,
										tideLevel: meditationRunning ? .72 : .4
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 flex items-center justify-between gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-label text-label-md text-light-primary dark:text-dark-primary",
											children: [
												"Tahap ",
												meditationState.stepIndex + 1,
												" dari ",
												activeMeditation.steps.length,
												" ·",
												" ",
												activeMeditation.focusLabel
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0",
											children: formatClock(remainingMeditationSeconds)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 flex flex-col gap-gutter-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
											children: meditationState.finished ? "Meditasi Selesai dengan Damai" : activeMeditationStep.title
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty",
											children: meditationState.finished ? "Buka matamu perlahan jika sebelumnya terpejam. Bawa ketenangan ini ke aktivitasmu berikutnya." : activeMeditationStep.prompt
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all duration-300",
												style: { width: `${meditationState.finished ? 100 : meditationProgressPct}%` }
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Tahap ini: ", formatClock(meditationState.stepRemainingSec)] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [meditationState.finished ? 100 : meditationProgressPct, "% selesai"] })]
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: handleToggleMeditation,
											className: "min-h-[44px] inline-flex items-center gap-1.5 px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-md",
												"aria-hidden": "true",
												children: meditationRunning ? "pause" : meditationState.finished ? "replay" : "self_improvement"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: meditationRunning ? "Jeda" : meditationState.finished ? "Ulangi Meditasi" : meditationState.stepIndex > 0 || meditationState.stepRemainingSec < activeMeditation.steps[0].durationSec ? "Lanjutkan" : "Mulai Meditasi" })]
										}),
										!meditationState.finished && meditationState.stepIndex + 1 < activeMeditation.steps.length && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												const nextIdx = meditationState.stepIndex + 1;
												setMeditationState({
													stepIndex: nextIdx,
													stepRemainingSec: activeMeditation.steps[nextIdx].durationSec,
													finished: false
												});
												if (chimeEnabled) playSoftPhaseChime(ensureChimeCtx(), "hold");
											},
											className: "min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tahap Berikutnya" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "skip_next"
											})]
										}),
										(meditationState.stepIndex > 0 || meditationState.stepRemainingSec < activeMeditation.steps[0].durationSec || meditationState.finished) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => resetMeditation(),
											className: "min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "restart_alt"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset" })]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": ambientEnabled,
									onClick: () => setAmbientEnabled((prev) => !prev),
									className: `min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${ambientEnabled ? "bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 border-light-primary/40 text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-sm",
										"aria-hidden": "true",
										children: ambientEnabled ? "spa" : "volume_off"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Ombak 432Hz" })]
								})]
							}),
							meditationState.finished && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm",
									children: "Terima kasih sudah meluangkan waktu untuk dirimu. Apa yang kamu rasakan?"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs",
									children: COMPLETION_MOODS.map((mood) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setSelectedPostMood(mood),
										className: `min-h-[36px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${selectedPostMood === mood ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container-lowest text-light-on-surface"}`,
										children: mood
									}, mood))
								})]
							})
						]
					})
				}, renderedMode)
			})
		})]
	});
}
// src/screens/BerandaScreen.tsx
var FEATURE_TILES = [
	{
		label: "Diary",
		icon: "menu_book",
		screen: "diary"
	},
	{
		label: "Curhat Anonim",
		icon: "smart_toy",
		accent: true,
		screen: "elora"
	},
	{
		label: "Karaoke",
		icon: "music_note",
		screen: "karaoke"
	},
	{
		label: "Pets",
		icon: "pets",
		screen: "pets"
	},
	{
		label: "Petshop",
		icon: "storefront",
		accent: true,
		screen: "petshop"
	},
	{
		label: "Tantangan",
		icon: "emoji_events",
		accent: true,
		screen: "tantangan",
		tantanganTab: "tantangan"
	},
	{
		label: "Jejak Pendapat",
		icon: "bar_chart",
		screen: "tantangan",
		tantanganTab: "polling"
	},
	{
		label: "Komunitas",
		icon: "forum",
		screen: "beranda"
	},
	{
		label: "Podcast",
		icon: "podcasts",
		accent: true,
		screen: "podcast"
	}
];
function BerandaScreen({ user, posts, notifications, spotlightOffer, spotlightFeedback, christmasSettings = INITIAL_CHRISTMAS_SETTINGS, upcomingSchedules = [], onAppendVoiceTurn, onNavigate, onToggleLikePost, onToggleBookmarkPost, onAddComment, onCreatePost, onDeletePost, onReportPost, onExpandComments, onAcceptSpotlight, onRejectSpotlight, onRerollSpotlight, onRespondEntrySpotlight, onMarkNotificationsRead }) {
	const [showNotifDrawer, setShowNotifDrawer] = (0, import_react.useState)(false);
	const [xmasBannerDismissed, setXmasBannerDismissed] = (0, import_react.useState)(false);
	const [showNewPostModal, setShowNewPostModal] = (0, import_react.useState)(false);
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [selectedMood, setSelectedMood] = (0, import_react.useState)("all");
	const [newPostText, setNewPostText] = (0, import_react.useState)("");
	const [newPostMood, setNewPostMood] = (0, import_react.useState)("tenang");
	const [newPostImageUrl, setNewPostImageUrl] = (0, import_react.useState)(void 0);
	const [newPostAllowSpotlight, setNewPostAllowSpotlight] = (0, import_react.useState)(true);
	const [imageUploading, setImageUploading] = (0, import_react.useState)(false);
	const [imageError, setImageError] = (0, import_react.useState)(null);
	const [confirmDeletePostId, setConfirmDeletePostId] = (0, import_react.useState)(null);
	const [activeCommentPostId, setActiveCommentPostId] = (0, import_react.useState)(null);
	const [commentDraft, setCommentDraft] = (0, import_react.useState)("");
	const [reportTargetId, setReportTargetId] = (0, import_react.useState)(null);
	const [reportReason, setReportReason] = (0, import_react.useState)("");
	const [reportSent, setReportSent] = (0, import_react.useState)(false);
	const [feedFilter, setFeedFilter] = (0, import_react.useState)("semua");
	const [previewImage, setPreviewImage] = (0, import_react.useState)(null);
	const postImageInputRef = (0, import_react.useRef)(null);
	const [holdProgress, setHoldProgress] = (0, import_react.useState)(0);
	const [eloraSessionState, setEloraSessionState] = (0, import_react.useState)("idle");
	const [isEloraSpeaking, setIsEloraSpeaking] = (0, import_react.useState)(false);
	const [eloraVoiceLevel, setEloraVoiceLevel] = (0, import_react.useState)(0);
	const [micReady, setMicReady] = (0, import_react.useState)(false);
	const [micDeniedNotice, setMicDeniedNotice] = (0, import_react.useState)(null);
	const [isMicMuted, setIsMicMuted] = (0, import_react.useState)(false);
	const [micLevel, setMicLevel] = (0, import_react.useState)(0);
	const [liveInputTranscript, setLiveInputTranscript] = (0, import_react.useState)("");
	const [liveOutputTranscript, setLiveOutputTranscript] = (0, import_react.useState)("");
	const [homeChatTurns, setHomeChatTurns] = (0, import_react.useState)([]);
	const [homeChatInput, setHomeChatInput] = (0, import_react.useState)("");
	const [eloraVoiceError, setEloraVoiceError] = (0, import_react.useState)(null);
	const holdStartRef = (0, import_react.useRef)(null);
	const holdRafRef = (0, import_react.useRef)(null);
	const wsRef = (0, import_react.useRef)(null);
	const stopMicRef = (0, import_react.useRef)(null);
	const playerRef = (0, import_react.useRef)(null);
	const isMicMutedRef = (0, import_react.useRef)(false);
	const liveInputBufferRef = (0, import_react.useRef)("");
	const liveOutputBufferRef = (0, import_react.useRef)("");
	const onAppendVoiceTurnRef = (0, import_react.useRef)(onAppendVoiceTurn);
	onAppendVoiceTurnRef.current = onAppendVoiceTurn;
	const isChristmasActive = (0, import_react.useMemo)(() => isChristmasThemeActive(christmasSettings), [christmasSettings]);
	(0, import_react.useEffect)(() => {
		setXmasBannerDismissed(false);
	}, [
		christmasSettings.enabled,
		christmasSettings.showFestiveBanner,
		christmasSettings.headlineText
	]);
	const flushLiveBuffers = (0, import_react.useCallback)(() => {
		const userText = liveInputBufferRef.current.trim();
		const modelText = liveOutputBufferRef.current.trim();
		if (userText || modelText) setHomeChatTurns((prev) => {
			const next = [...prev];
			if (userText) next.push({
				id: `home-u-${Date.now()}-${Math.random()}`,
				role: "user",
				text: userText
			});
			if (modelText) next.push({
				id: `home-m-${Date.now()}-${Math.random()}`,
				role: "model",
				text: modelText
			});
			return next.slice(-6);
		});
		if (userText) {
			onAppendVoiceTurnRef.current?.("user", userText);
			liveInputBufferRef.current = "";
			setLiveInputTranscript("");
		}
		if (modelText) {
			onAppendVoiceTurnRef.current?.("model", modelText);
			liveOutputBufferRef.current = "";
			setLiveOutputTranscript("");
		}
	}, []);
	const stopEloraStandbySession = (0, import_react.useCallback)(() => {
		stopMicRef.current?.();
		stopMicRef.current = null;
		if (wsRef.current) {
			try {
				wsRef.current.onclose = null;
				wsRef.current.onerror = null;
				wsRef.current.onmessage = null;
				wsRef.current.close();
			} catch {}
			wsRef.current = null;
		}
		playerRef.current?.dispose();
		playerRef.current = null;
		flushLiveBuffers();
		isMicMutedRef.current = false;
		setIsMicMuted(false);
		setMicReady(false);
		setMicDeniedNotice(null);
		setMicLevel(0);
		setIsEloraSpeaking(false);
		setEloraVoiceLevel(0);
		setEloraSessionState("idle");
	}, [flushLiveBuffers]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (holdRafRef.current !== null) window.cancelAnimationFrame(holdRafRef.current);
			stopEloraStandbySession();
		};
	}, [stopEloraStandbySession]);
	const primeLivePlayerFromGesture = () => {
		try {
			if (!playerRef.current) {
				playerRef.current = new Pcm24kPlayer({
					onSpeakingChange: (speaking) => setIsEloraSpeaking(speaking),
					onOutputLevel: (lvl) => setEloraVoiceLevel(lvl)
				});
				playerRef.current.setVolume(.95);
			}
			playerRef.current.unlock();
		} catch {}
	};
	const attachHomeMicrophone = (0, import_react.useCallback)(async (ws) => {
		stopMicRef.current?.();
		stopMicRef.current = null;
		try {
			const stopCapture = await startMic16kCapture((base64Audio) => {
				if (!isMicMutedRef.current && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ audio: base64Audio }));
			}, (lvl) => {
				setMicLevel(isMicMutedRef.current ? 0 : lvl);
			});
			if (ws.readyState !== WebSocket.OPEN && ws.readyState !== WebSocket.CONNECTING) {
				stopCapture();
				return;
			}
			stopMicRef.current = stopCapture;
			setMicReady(true);
			setMicDeniedNotice(null);
		} catch {
			setMicReady(false);
			setMicLevel(0);
			setMicDeniedNotice("Mikrofon belum aktif — Elora tetap standby di sini, ketik pesanmu di bawah atau izinkan mic.");
		}
	}, []);
	const activateEloraHomeStandby = (0, import_react.useCallback)(() => {
		stopEloraStandbySession();
		setEloraVoiceError(null);
		setMicDeniedNotice(null);
		setHomeChatTurns([]);
		liveInputBufferRef.current = "";
		liveOutputBufferRef.current = "";
		setLiveInputTranscript("");
		setLiveOutputTranscript("");
		setEloraSessionState("connecting");
		const player = new Pcm24kPlayer({
			onSpeakingChange: (speaking) => setIsEloraSpeaking(speaking),
			onOutputLevel: (lvl) => setEloraVoiceLevel(lvl)
		});
		player.setVolume(.95);
		player.unlock();
		playerRef.current = player;
		const hour = (/* @__PURE__ */ new Date()).getHours();
		const timeSlot = hour < 11 ? "pagi" : hour < 15 ? "siang" : hour < 19 ? "sore" : "malam";
		const topSchedule = upcomingSchedules[0] ? `${upcomingSchedules[0].title} (${upcomingSchedules[0].date}${upcomingSchedules[0].time ? ` ${upcomingSchedules[0].time}` : ""})` : "";
		const query = `/ws/elora-live?source=home&autoGreet=1&listenMode=normal&voice=Zephyr&userName=${encodeURIComponent(user.displayName || "Bestie")}&timeSlot=${encodeURIComponent(timeSlot)}` + (topSchedule ? `&scheduleHint=${encodeURIComponent(topSchedule)}` : "");
		try {
			const ws = new WebSocket(buildWsUrl(query));
			wsRef.current = ws;
			ws.onmessage = (event) => {
				try {
					const msg = JSON.parse(event.data);
					if (msg.type === "ready") {
						setEloraSessionState("active");
						attachHomeMicrophone(ws);
					} else if (msg.type === "audio" && msg.data) playerRef.current?.enqueueBase64Pcm(msg.data);
					else if (msg.type === "interrupted") playerRef.current?.interrupt();
					else if (msg.type === "inputTranscript" && msg.text) {
						liveInputBufferRef.current += msg.text;
						setLiveInputTranscript(liveInputBufferRef.current);
					} else if (msg.type === "outputTranscript" && msg.text) {
						liveOutputBufferRef.current += msg.text;
						setLiveOutputTranscript(liveOutputBufferRef.current);
					} else if (msg.type === "turnComplete") flushLiveBuffers();
					else if (msg.type === "error" && msg.message) {
						setEloraVoiceError(msg.message);
						stopEloraStandbySession();
					} else if (msg.type === "closed") stopEloraStandbySession();
				} catch {}
			};
			ws.onerror = () => {
				setEloraVoiceError("Gagal menghubungkan suara langsung Elora di Beranda.");
				stopEloraStandbySession();
			};
			ws.onclose = () => {
				if (wsRef.current === ws) stopEloraStandbySession();
			};
		} catch (err) {
			setEloraVoiceError(err instanceof Error ? err.message : "Gagal mengaktifkan Elora.");
			stopEloraStandbySession();
		}
	}, [
		attachHomeMicrophone,
		flushLiveBuffers,
		stopEloraStandbySession,
		upcomingSchedules,
		user.displayName
	]);
	const handleToggleHomeMicMute = () => {
		if (!micReady && wsRef.current?.readyState === WebSocket.OPEN) {
			attachHomeMicrophone(wsRef.current);
			return;
		}
		const nextMuted = !isMicMutedRef.current;
		isMicMutedRef.current = nextMuted;
		setIsMicMuted(nextMuted);
		if (nextMuted) setMicLevel(0);
	};
	const handleSendHomeChatText = () => {
		const trimmed = homeChatInput.trim();
		if (!trimmed || wsRef.current?.readyState !== WebSocket.OPEN) return;
		const mod = moderateEloraText(trimmed, "elora_chat");
		const cleanText = mod.allowed ? trimmed : mod.sanitizedText;
		setHomeChatInput("");
		setHomeChatTurns((prev) => [...prev.slice(-5), {
			id: `home-u-${Date.now()}`,
			role: "user",
			text: cleanText
		}]);
		onAppendVoiceTurnRef.current?.("user", cleanText);
		wsRef.current.send(JSON.stringify({ text: cleanText }));
	};
	const cancelEloraHold = () => {
		if (holdRafRef.current !== null) {
			window.cancelAnimationFrame(holdRafRef.current);
			holdRafRef.current = null;
		}
		holdStartRef.current = null;
		setHoldProgress(0);
	};
	const handleEloraPhotoPointerDown = (e) => {
		if (e.pointerType === "mouse" && e.button !== 0) return;
		e.stopPropagation();
		primeLivePlayerFromGesture();
		if (eloraSessionState === "active" || eloraSessionState === "connecting") {
			stopEloraStandbySession();
			return;
		}
		setEloraVoiceError(null);
		const start = performance.now();
		holdStartRef.current = start;
		setHoldProgress(.02);
		const HOLD_DURATION_MS = 3e3;
		const tick = (now) => {
			if (holdStartRef.current === null) return;
			const elapsed = now - holdStartRef.current;
			const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
			setHoldProgress(progress);
			if (progress >= 1) {
				holdRafRef.current = null;
				holdStartRef.current = null;
				setHoldProgress(0);
				try {
					navigator.vibrate?.(45);
				} catch {}
				activateEloraHomeStandby();
				return;
			}
			holdRafRef.current = window.requestAnimationFrame(tick);
		};
		holdRafRef.current = window.requestAnimationFrame(tick);
	};
	(0, import_react.useEffect)(() => {
		if (!previewImage) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") setPreviewImage(null);
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [previewImage]);
	const unreadCount = (0, import_react.useMemo)(() => notifications.filter((n) => !n.read).length, [notifications]);
	const bookmarkedCount = (0, import_react.useMemo)(() => posts.filter((p) => p.isBookmarked).length, [posts]);
	const normalizedQuery = searchQuery.trim().toLowerCase();
	const hasActiveFilter = feedFilter === "tersimpan" || selectedMood !== "all" || normalizedQuery.length > 0;
	const filteredPosts = (0, import_react.useMemo)(() => posts.filter((post) => {
		if (feedFilter === "tersimpan" && !post.isBookmarked) return false;
		const moodMeta = getMoodOption(post.mood, post.content);
		if (selectedMood !== "all" && moodMeta.id !== selectedMood) return false;
		if (normalizedQuery) {
			if (!`${post.content} ${post.authorLabel} ${moodMeta.label} ${moodMeta.emoji}`.toLowerCase().includes(normalizedQuery)) return false;
		}
		return true;
	}), [
		posts,
		feedFilter,
		selectedMood,
		normalizedQuery
	]);
	const handleOpenNotifs = () => {
		setShowNotifDrawer(true);
		onMarkNotificationsRead();
	};
	const handlePostPhotoSelect = async (file) => {
		setImageError(null);
		setImageUploading(true);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setNewPostImageUrl(compressed);
		} catch (err) {
			setImageError(err instanceof Error ? err.message : "Gagal memproses foto.");
		} finally {
			setImageUploading(false);
		}
	};
	const handlePublishPost = async () => {
		const trimmed = newPostText.trim();
		if (!trimmed) return;
		await onCreatePost(trimmed, {
			mood: newPostMood,
			imageDataUrl: newPostImageUrl,
			allowRandomSpotlight: newPostAllowSpotlight
		});
		setNewPostText("");
		setNewPostMood("tenang");
		setNewPostImageUrl(void 0);
		setNewPostAllowSpotlight(true);
		setImageError(null);
		setShowNewPostModal(false);
	};
	const handleSendComment = (postId) => {
		const trimmed = commentDraft.trim();
		if (!trimmed) return;
		onAddComment(postId, trimmed);
		setCommentDraft("");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col relative",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "relative z-10 flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center md:hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LuneaBrand, { size: "sm" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden md:flex items-center gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
							children: "Beranda"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: ["· Selamat datang kembali, ", user.displayName]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowNewPostModal(true),
							className: "inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container transition-colors min-h-[40px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "edit_note"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "whitespace-nowrap",
								children: "Curhat"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-label": "Notifikasi",
							onClick: handleOpenNotifs,
							className: "relative w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg text-light-on-surface dark:text-dark-on-surface",
								"aria-hidden": "true",
								children: "notifications"
							}), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-on-accent font-label text-label-sm flex items-center justify-center tabular-nums",
								children: unreadCount
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "relative z-10 flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full",
				children: [isChristmasActive && christmasSettings.showFestiveBanner && !xmasBannerDismissed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasFestiveBanner, {
					settings: christmasSettings,
					onOpenCalendar: () => onNavigate("profil"),
					onTalkToElora: () => onNavigate("elora"),
					onDismiss: () => setXmasBannerDismissed(true)
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-7 flex flex-col gap-gutter-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								"aria-label": "Sapaan Elora",
								className: "w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-12 items-center gap-gutter-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onNavigate("elora"),
										className: "col-span-7 text-left flex flex-col gap-gutter-xs rounded-lg p-1 -m-1 hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-high/50 transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
													children: "Halo, Bestie Elora!"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined material-symbols-filled text-title-md text-accent",
													"aria-hidden": "true",
													children: "favorite"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty",
												children: "Apa yang sedang kamu rasakan hari ini?"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "mt-1 inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary",
												children: ["Mulai bercerita", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "arrow_forward"
												})]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-5 flex flex-col items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onPointerDown: handleEloraPhotoPointerDown,
											onPointerUp: cancelEloraHold,
											onPointerCancel: cancelEloraHold,
											onPointerLeave: cancelEloraHold,
											onContextMenu: (e) => e.preventDefault(),
											"aria-label": eloraSessionState !== "idle" ? "Elora sedang aktif berbicara dan standby mendengar, ketuk untuk menonaktifkan" : "Tekan dan tahan foto Elora selama 3 detik agar Elora aktif berbicara dan standby mendengar",
											className: `relative w-full aspect-square max-h-40 rounded-xl p-[3px] touch-none select-none transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E] ${isEloraSpeaking ? "lunea-elora-neon-green-frame" : eloraSessionState === "active" ? "lunea-elora-standby-aura bg-gradient-to-br from-[#22C55E]/75 via-[#10B981]/60 to-[#4ADE80]/75" : eloraSessionState === "connecting" ? "ring-2 ring-[#22C55E]/70 shadow-[0_0_16px_rgba(34,197,94,0.45)]" : holdProgress > 0 ? "scale-[0.98]" : "hover:opacity-95"}`,
											style: isEloraSpeaking ? { boxShadow: `0 0 ${Math.round(16 + eloraVoiceLevel * 28)}px rgba(0, 255, 136, ${(.68 + eloraVoiceLevel * .3).toFixed(2)}), 0 0 ${Math.round(30 + eloraVoiceLevel * 42)}px rgba(34, 197, 94, ${(.42 + eloraVoiceLevel * .4).toFixed(2)})` } : void 0,
											children: [
												isEloraSpeaking && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													className: "absolute inset-0 rounded-xl overflow-hidden pointer-events-none",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-elora-neon-green-rim absolute -inset-[45%] block" })
												}),
												holdProgress > 0 && eloraSessionState === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													className: "absolute inset-0 rounded-xl pointer-events-none",
													style: { background: `conic-gradient(#22C55E ${Math.round(holdProgress * 360)}deg, rgba(34, 197, 94, 0.16) 0deg)` }
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative z-10 w-full h-full rounded-[9px] overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant/60",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
															src: LUNEA_IMAGES.eloraBanner,
															alt: "Ilustrasi anime Elora dengan headphone mendengarkan dengan hangat",
															fallbackIcon: "smart_toy",
															className: "w-full h-full object-cover object-top"
														}),
														holdProgress > 0 && eloraSessionState === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "absolute inset-0 bg-black/35 backdrop-blur-[1px] flex flex-col items-center justify-center text-white px-2 text-center",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-title text-title-md tabular-nums",
																children: [Math.max(1, Math.ceil((1 - holdProgress) * 3)), " dtk"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-[11px] leading-tight mt-0.5",
																children: "Tahan agar Elora aktif"
															})]
														}),
														eloraSessionState === "connecting" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "absolute inset-x-0 bottom-0 bg-black/55 backdrop-blur-xs py-1 px-2 text-center",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-[11px] text-[#86EFAC]",
																children: "Elora bersiap..."
															})
														}),
														eloraSessionState === "active" && isEloraSpeaking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-xs py-1 px-2 flex items-center justify-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-end gap-0.5 h-3",
																"aria-hidden": "true",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "w-1 bg-[#4ADE80] rounded-full transition-all duration-75",
																		style: { height: `${Math.round(5 + eloraVoiceLevel * 7)}px` }
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "w-1 bg-[#00FF88] rounded-full transition-all duration-75",
																		style: { height: `${Math.round(8 + eloraVoiceLevel * 4)}px` }
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "w-1 bg-[#4ADE80] rounded-full transition-all duration-75",
																		style: { height: `${Math.round(6 + eloraVoiceLevel * 6)}px` }
																	})
																]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-[11px] text-[#86EFAC] whitespace-nowrap",
																children: "Elora Berbicara"
															})]
														}),
														eloraSessionState === "active" && !isEloraSpeaking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "absolute inset-x-0 bottom-0 bg-black/55 backdrop-blur-xs py-1 px-2 flex items-center justify-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `w-2 h-2 rounded-full ${isMicMuted ? "bg-amber-400" : "bg-[#22C55E] animate-pulse"}`,
																"aria-hidden": "true"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-[11px] text-[#86EFAC] whitespace-nowrap",
																children: isMicMuted ? "Mic Dibisukan" : "Standby · Mendengar"
															})]
														})
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-center leading-tight",
											children: eloraSessionState !== "idle" ? "Ketuk foto untuk matikan" : "Tahan foto 3 detik untuk ngobrol"
										})]
									})]
								}), (eloraSessionState !== "idle" || homeChatTurns.length > 0 || liveInputTranscript || liveOutputTranscript || eloraVoiceError) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-2",
												children: [eloraSessionState === "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `w-2.5 h-2.5 rounded-full ${isEloraSpeaking ? "bg-[#00FF88] shadow-[0_0_8px_#00FF88]" : isMicMuted ? "bg-amber-500" : "bg-[#22C55E] animate-pulse"}`,
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-sm text-[#15803D] dark:text-[#4ADE80]",
													children: eloraSessionState === "connecting" ? "Menghubungkan Elora di Beranda..." : isEloraSpeaking ? "Elora aktif berbicara" : eloraSessionState === "active" ? isMicMuted ? "Elora standby (Mic dibisukan)" : "Elora aktif & standby mendengarkan — silakan langsung bicara" : "Obrolan terakhir dengan Elora"
												})]
											}), eloraSessionState === "active" && micReady && !isMicMuted && !isEloraSpeaking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5",
												"aria-label": "Indikator suara mikrofon",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Suaramu"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-16 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full bg-[#22C55E] transition-all duration-75",
														style: { width: `${Math.max(8, micLevel)}%` }
													})
												})]
											})]
										}),
										eloraVoiceError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-error dark:text-dark-error",
											children: eloraVoiceError
										}),
										micDeniedNotice && eloraSessionState === "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: micDeniedNotice
										}),
										(homeChatTurns.length > 0 || liveInputTranscript || liveOutputTranscript) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "max-h-36 overflow-y-auto flex flex-col gap-1.5 rounded-lg bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/50 p-2.5",
											children: [
												homeChatTurns.slice(-4).map((turn) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: `font-body text-body-sm text-pretty ${turn.role === "user" ? "text-light-on-surface-variant dark:text-dark-on-surface-variant" : "text-light-on-surface dark:text-dark-on-surface"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "font-label text-label-sm mr-1",
														children: turn.role === "user" ? "Kamu:" : "Elora:"
													}), turn.text]
												}, turn.id)),
												liveInputTranscript && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant italic",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "font-label text-label-sm not-italic mr-1",
														children: "Kamu:"
													}), liveInputTranscript]
												}),
												liveOutputTranscript && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "font-label text-label-sm mr-1",
														children: "Elora:"
													}), liveOutputTranscript]
												})
											]
										}),
										eloraSessionState === "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: homeChatInput,
												onChange: (e) => setHomeChatInput(e.target.value),
												onKeyDown: (e) => {
													if (e.key === "Enter") {
														e.preventDefault();
														handleSendHomeChatText();
													}
												},
												placeholder: "Bicara langsung atau ketik ke Elora di beranda...",
												"aria-label": "Kirim pesan teks ke Elora di beranda",
												className: "flex-1 min-h-[38px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-[#22C55E] focus:outline-none"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: handleSendHomeChatText,
												disabled: !homeChatInput.trim(),
												"aria-label": "Kirim ke Elora",
												className: "min-h-[38px] px-3.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm disabled:opacity-45",
												children: "Kirim"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [eloraSessionState === "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: handleToggleHomeMicMute,
													className: "min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-body-md",
														"aria-hidden": "true",
														children: !micReady || isMicMuted ? "mic_off" : "mic"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: !micReady ? "Aktifkan Mic" : isMicMuted ? "Nyalakan Mic" : "Bisukan Mic" })]
												}), eloraSessionState !== "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: stopEloraStandbySession,
													className: "min-h-[36px] px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm",
													children: "Matikan"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													stopEloraStandbySession();
													onNavigate("elora");
												},
												className: "min-h-[36px] px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm",
												children: "Buka Ruang Elora"
											})]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
								"aria-label": "Fitur Utama",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-gutter-md",
									children: FEATURE_TILES.map((tile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											if (tile.label === "Komunitas") {
												setShowNewPostModal(true);
												return;
											}
											onNavigate(tile.screen, tile.tantanganTab ? { tantanganTab: tile.tantanganTab } : void 0);
										},
										className: "flex flex-col items-center gap-gutter-xs text-center group min-h-[44px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-12 h-12 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-center group-hover:bg-light-secondary-container dark:group-hover:bg-dark-secondary-container transition-colors duration-state-change",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `material-symbols-outlined text-headline-md ${tile.accent ? "text-accent" : "text-light-primary dark:text-dark-primary"}`,
												"aria-hidden": "true",
												children: tile.icon
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: tile.label
										})]
									}, tile.label))
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuidedCalmSessionCard, {})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "lg:col-span-5 flex flex-col gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
									children: "Postingan Terbaru"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										role: "tablist",
										"aria-label": "Filter tampilan postingan",
										className: "inline-flex items-center rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high p-0.5 border border-light-outline-variant dark:border-dark-outline-variant",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											role: "tab",
											"aria-selected": feedFilter === "semua",
											onClick: () => setFeedFilter("semua"),
											className: `min-h-[36px] px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors ${feedFilter === "semua" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
											children: "Semua"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											role: "tab",
											"aria-selected": feedFilter === "tersimpan",
											onClick: () => setFeedFilter("tersimpan"),
											className: `min-h-[36px] inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors ${feedFilter === "tersimpan" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-label-md",
												"aria-hidden": "true",
												children: "bookmark"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Tersimpan (",
												bookmarkedCount,
												")"
											] })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onNavigate("tantangan", { tantanganTab: "tantangan" }),
										className: "inline-flex items-center gap-0.5 text-light-primary dark:text-dark-primary hover:underline min-h-[40px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md hidden sm:inline",
											children: "Tantangan"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "chevron_right"
										})]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
											"aria-hidden": "true",
											children: "search"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											value: searchQuery,
											onChange: (e) => setSearchQuery(e.target.value),
											placeholder: "Cari curhatan komunitas atau kata kunci...",
											"aria-label": "Cari curhat komunitas",
											className: "w-full min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-10 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
										}),
										searchQuery && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Hapus pencarian curhat",
											onClick: () => setSearchQuery(""),
											className: "absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-md",
												"aria-hidden": "true",
												children: "close"
											})
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "group",
									"aria-label": "Filter curhat berdasarkan emoji atau suasana hati",
									className: "flex flex-wrap items-center gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": selectedMood === "all",
										onClick: () => setSelectedMood("all"),
										className: `min-h-[40px] px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${selectedMood === "all" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
										children: "Semua"
									}), MOOD_OPTIONS.map((mood) => {
										const isActive = selectedMood === mood.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-pressed": isActive,
											onClick: () => setSelectedMood((prev) => prev === mood.id ? "all" : mood.id),
											className: `min-h-[40px] inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: mood.emoji
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mood.label })]
										}, mood.id);
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RandomSpotlightBanner, {
								offer: spotlightOffer,
								lastFeedback: spotlightFeedback,
								onAccept: onAcceptSpotlight,
								onReject: onRejectSpotlight,
								onReroll: onRerollSpotlight,
								onNavigateToResult: (target) => onNavigate("tantangan", { tantanganTab: target })
							}),
							filteredPosts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary",
										"aria-hidden": "true",
										children: hasActiveFilter ? "search_off" : "forum"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: feedFilter === "tersimpan" ? "Belum ada postingan tersimpan" : hasActiveFilter ? "Tidak ada curhatan yang cocok" : "Belum ada curhatan di komunitas"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: feedFilter === "tersimpan" ? "Tekan ikon bookmark pada curhatan yang ingin kamu simpan untuk dibaca lagi nanti." : hasActiveFilter ? "Coba ganti kata kunci atau pilih kategori suasana hati yang lain." : "Jadilah yang pertama membagikan ceritamu secara anonim hari ini."
									}),
									hasActiveFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setFeedFilter("semua");
											setSearchQuery("");
											setSelectedMood("all");
										},
										className: "mt-1 min-h-[44px] px-gutter-lg py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
										children: "Reset Filter"
									})
								]
							}) : filteredPosts.map((post) => {
								const showComments = activeCommentPostId === post.id;
								const postMood = getMoodOption(post.mood, post.content);
								const isOwnPost = post.authorId === user.uid || post.authorId === "me" || post.authorId === "local-dreamer";
								const canDelete = isOwnPost || user.role === "admin";
								const resolvedPostImage = post.imageDataUrl || (post.imageKey === "lake" ? LUNEA_IMAGES.challengeLake : post.imageKey === "sunset" ? LUNEA_IMAGES.diarySunset : null);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "w-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
											className: "flex items-center justify-between gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
														"aria-hidden": "true",
														children: "person"
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
													children: post.authorLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: [
														post.timeLabel,
														" · ",
														postMood.emoji,
														" ",
														postMood.label,
														post.isChallengeFeatured ? " · Tantangan Harian" : ""
													]
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-label": "Laporkan postingan",
													onClick: () => {
														setReportTargetId(post.id);
														setReportReason("");
														setReportSent(false);
													},
													className: "w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md",
														"aria-hidden": "true",
														children: "flag"
													})
												}), canDelete && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-label": "Hapus postingan",
													onClick: () => setConfirmDeletePostId((prev) => prev === post.id ? null : post.id),
													className: "w-9 h-9 rounded-full flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container/40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md",
														"aria-hidden": "true",
														children: "delete"
													})
												})]
											})]
										}),
										confirmDeletePostId === post.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-light-error-container/50 text-light-on-error-container p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-body text-body-sm",
												children: "Hapus postingan curhat ini secara permanen?"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setConfirmDeletePostId(null),
													className: "px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm",
													children: "Batal"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: async () => {
														await onDeletePost(post.id);
														setConfirmDeletePostId(null);
													},
													className: "px-gutter-md py-1 rounded-full bg-light-error text-white font-label text-label-sm",
													children: "Ya, Hapus"
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty",
											children: post.content
										}),
										resolvedPostImage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setPreviewImage({
												src: resolvedPostImage,
												alt: `Foto postingan curhat dari ${post.authorLabel}`,
												subtitle: `${post.authorLabel} · ${postMood.emoji} ${postMood.label}`
											}),
											"aria-label": `Lihat foto curhat dari ${post.authorLabel} ke layar penuh`,
											className: "relative w-full rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant cursor-zoom-in group block text-left",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
												src: resolvedPostImage,
												alt: `Foto postingan curhat dari ${post.authorLabel}`,
												fallbackIcon: "image",
												className: "w-full max-h-72 object-cover group-hover:scale-[1.01] transition-transform duration-300"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-xs",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "fullscreen"
												})
											})]
										}),
										isOwnPost && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-sm py-gutter-xs flex flex-wrap items-center justify-between gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: post.randomSpotlightStatus === "accepted" ? `Disetujui untuk ${post.spotlightTarget === "polling" ? "Jejak Pendapat" : "Tantangan Harian"}` : post.randomSpotlightStatus === "rejected" ? "Ditolak untuk pemilihan acak sistem" : "Dapat dipilih acak sistem untuk Tantangan / Polling"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1",
												children: [post.randomSpotlightStatus !== "accepted" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void onRespondEntrySpotlight("post", post.id, "accept", "tantangan"),
													className: "px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm",
													children: "Terima Acak"
												}), post.randomSpotlightStatus !== "rejected" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void onRespondEntrySpotlight("post", post.id, "reject"),
													className: "px-2.5 py-1 rounded-full border border-light-outline-variant text-light-error font-label text-label-sm",
													children: "Tolak"
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
											className: "flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-lg",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => onToggleLikePost(post.id),
													className: `inline-flex items-center gap-gutter-xs min-h-[40px] transition-colors ${post.isLiked ? "text-accent" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-accent"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `material-symbols-outlined text-title-md ${post.isLiked ? "material-symbols-filled" : ""}`,
														"aria-hidden": "true",
														children: "favorite"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-label text-label-md tabular-nums",
														children: post.likesCount
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														const nextId = showComments ? null : post.id;
														setActiveCommentPostId(nextId);
														if (nextId) onExpandComments(nextId);
													},
													className: "inline-flex items-center gap-gutter-xs min-h-[40px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md",
														"aria-hidden": "true",
														children: "chat_bubble_outline"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-label text-label-md tabular-nums",
														children: post.comments.length || post.commentsCount
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Simpan postingan",
												onClick: () => onToggleBookmarkPost(post.id),
												className: `min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors ${post.isBookmarked ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-lg",
													"aria-hidden": "true",
													children: post.isBookmarked ? "bookmark" : "bookmark_border"
												})
											})]
										}),
										showComments && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm",
											children: [post.comments.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-label text-label-md text-light-primary dark:text-dark-primary",
														children: c.authorLabel
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: c.createdAtLabel
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5",
													children: c.content
												})]
											}, c.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-xs pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: commentDraft,
													onChange: (e) => setCommentDraft(e.target.value),
													onKeyDown: (e) => {
														if (e.key === "Enter") handleSendComment(post.id);
													},
													placeholder: "Tulis komentar hangat...",
													className: "flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => handleSendComment(post.id),
													"aria-label": "Kirim komentar",
													className: "w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md",
														"aria-hidden": "true",
														children: "send"
													})
												})]
											})]
										})
									]
								}, post.id);
							})
						]
					})]
				})]
			}),
			showNotifDrawer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "notif-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "notif-title",
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
							children: "Notifikasi"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup",
							onClick: () => setShowNotifDrawer(false),
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-col gap-gutter-sm",
						children: notifications.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setShowNotifDrawer(false);
								if (n.targetScreen) onNavigate(n.targetScreen);
							},
							className: "text-left rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md hover:bg-light-secondary-container/50 transition-colors flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface",
									children: n.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: n.timeLabel
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: n.body
							})]
						}, n.id))
					})]
				})
			}),
			showNewPostModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "new-post-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								id: "new-post-title",
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Bagikan Cerita Anonim"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => {
									setShowNewPostModal(false);
									setImageError(null);
								},
								className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Suasana Hati Saat Ini"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-gutter-xs",
								children: MOOD_OPTIONS.map((mood) => {
									const isActive = newPostMood === mood.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": isActive,
										onClick: () => setNewPostMood(mood.id),
										className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: mood.emoji
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mood.label })]
									}, mood.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 4,
							value: newPostText,
							onChange: (e) => setNewPostText(e.target.value),
							placeholder: "Ceritakan apa yang ada di hatimu secara anonim...",
							className: "w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: imageUploading,
										onClick: () => postImageInputRef.current?.click(),
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "add_photo_alternate"
										}), imageUploading ? "Memproses Foto..." : newPostImageUrl ? "Ganti Foto" : "Upload Foto / Gambar"]
									}), newPostImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setNewPostImageUrl(void 0),
										className: "min-h-[36px] px-gutter-sm py-1 rounded-full text-light-error font-label text-label-sm hover:bg-light-error-container/30",
										children: "Hapus Foto"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: postImageInputRef,
									type: "file",
									accept: "image/*",
									className: "hidden",
									onChange: (e) => {
										const file = e.target.files?.[0];
										e.target.value = "";
										if (file) handlePostPhotoSelect(file);
									}
								}),
								imageError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error",
									children: imageError
								}),
								newPostImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: newPostImageUrl,
										alt: "Pratinjau foto curhat",
										className: "w-full max-h-52 object-cover"
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: newPostAllowSpotlight,
								onChange: (e) => setNewPostAllowSpotlight(e.target.checked),
								className: "mt-1 rounded-sm text-light-primary"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Izinkan sistem mengusulkan postingan ini secara acak untuk Tantangan Harian atau Jejak Pendapat (tetap anonim & menunggu persetujuanmu)."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !newPostText.trim() || imageUploading,
							onClick: () => void handlePublishPost(),
							className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50",
							children: "Bagikan ke Komunitas"
						})
					]
				})
			}),
			reportTargetId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
							children: "Laporkan Konten"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup",
							onClick: () => setReportTargetId(null),
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}), reportSent ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Terima kasih sudah menjaga keamanan komunitas. Laporanmu telah dikirim ke moderator."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setReportTargetId(null),
							className: "w-full min-h-[44px] py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-lg",
							children: "Selesai"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						value: reportReason,
						onChange: (e) => setReportReason(e.target.value),
						placeholder: "Jelaskan alasan pelaporan...",
						className: "w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: async () => {
							await onReportPost(reportTargetId, reportReason.trim() || "Konten memerlukan peninjauan moderator.");
							setReportSent(true);
						},
						className: "w-full min-h-[44px] py-2 rounded-full bg-accent text-on-accent font-label text-label-lg",
						children: "Kirim Laporan"
					})] })]
				})
			}),
			previewImage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 bg-black/95 backdrop-blur-xs flex flex-col items-center justify-center p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Pratinjau foto curhat layar penuh",
				onClick: () => setPreviewImage(null),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-4xl flex items-center justify-between gap-4 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-title text-title-md text-white truncate",
						children: previewImage.subtitle || "Foto Komunitas Lunea"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Tutup pratinjau layar penuh",
						onClick: () => setPreviewImage(null),
						className: "w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "close"
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-full max-w-4xl max-h-[82vh] flex items-center justify-center",
					onClick: (e) => e.stopPropagation(),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
						src: previewImage.src,
						alt: previewImage.alt,
						fallbackIcon: "image",
						className: "max-w-full max-h-[80vh] w-auto h-auto rounded-lg object-contain shadow-2xl"
					})
				})]
			})
		]
	});
}
export { BerandaScreen };
