import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { D as formatScheduleCategoryLabel, i as NeonHeartLoader, s as ResilientImage, t as moderateEloraText, u as LUNEA_IMAGES } from "./index-1-meD9M3.js";
import { n as buildWsUrl, r as startMic16kCapture, t as Pcm24kPlayer } from "./liveAudioClient-BDx-uCmr.js";
import { n as SOUNDSCAPE_PRESETS, t as CalmingSoundscapeEngine } from "./soundscapeEngine-dmsUQ5Wv.js";
// src/screens/EloraScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var MOOD_OPTIONS = [
	{
		id: "Lelah & Berat",
		label: "Lelah & Berat",
		icon: "nights_stay"
	},
	{
		id: "Cemas",
		label: "Cemas",
		icon: "air"
	},
	{
		id: "Sedih",
		label: "Sedih",
		icon: "water_drop"
	},
	{
		id: "Butuh Teman",
		label: "Butuh Teman",
		icon: "favorite"
	},
	{
		id: "Syukur",
		label: "Mulai Tenang",
		icon: "spa"
	}
];
var COMFORT_PROMPTS = [
	"Aku sedang lelah dan kewalahan menghadapi banyak hal. Temani aku sebentar.",
	"Bantu aku menenangkan pikiran yang terus cemas malam ini.",
	"Beri aku satu langkah kecil yang lembut supaya aku bisa mulai bangkit pelan-pelan."
];
var ELORA_VOICES = [
	{
		id: "Zephyr",
		label: "Zephyr · Lembut & Menenangkan"
	},
	{
		id: "Kore",
		label: "Kore · Hangat & Jernih"
	},
	{
		id: "Puck",
		label: "Puck · Ramah & Ringan"
	}
];
var TRANSLATE_LANGUAGES = [
	{
		code: "en",
		label: "English (Inggris)"
	},
	{
		code: "id",
		label: "Bahasa Indonesia"
	},
	{
		code: "ja",
		label: "日本語 (Jepang)"
	},
	{
		code: "ko",
		label: "한국어 (Korea)"
	},
	{
		code: "ar",
		label: "العربية (Arab)"
	},
	{
		code: "es",
		label: "Español (Spanyol)"
	},
	{
		code: "zh",
		label: "中文 (Mandarin)"
	}
];
function EloraScreen({ user, messages, upcomingReminders = [], onSendMessage, onAppendVoiceTurn, onNavigate, onMarkScheduleComplete, isSending, errorMsg }) {
	const [mode, setMode] = (0, import_react.useState)("chat");
	const [selectedMood, setSelectedMood] = (0, import_react.useState)("Butuh Teman");
	const [selectedVoice, setSelectedVoice] = (0, import_react.useState)("Zephyr");
	const [targetLang, setTargetLang] = (0, import_react.useState)("en");
	const [input, setInput] = (0, import_react.useState)("");
	const [showCalmTools, setShowCalmTools] = (0, import_react.useState)(false);
	const [isBreathingActive, setIsBreathingActive] = (0, import_react.useState)(false);
	const [breathStepIndex, setBreathStepIndex] = (0, import_react.useState)(0);
	const [breathCountdown, setBreathCountdown] = (0, import_react.useState)(4);
	const [playingPreset, setPlayingPreset] = (0, import_react.useState)(null);
	const [soundscapeVol, setSoundscapeVol] = (0, import_react.useState)(55);
	const [isLiveActive, setIsLiveActive] = (0, import_react.useState)(false);
	const [isLiveConnecting, setIsLiveConnecting] = (0, import_react.useState)(false);
	const [liveError, setLiveError] = (0, import_react.useState)(null);
	const [micLevel, setMicLevel] = (0, import_react.useState)(0);
	const [liveInputTranscript, setLiveInputTranscript] = (0, import_react.useState)("");
	const [liveOutputTranscript, setLiveOutputTranscript] = (0, import_react.useState)("");
	const [patientListeningMode, setPatientListeningMode] = (0, import_react.useState)(true);
	const [storyDraftChunks, setStoryDraftChunks] = (0, import_react.useState)([]);
	const [moderationNotice, setModerationNotice] = (0, import_react.useState)(null);
	const [speakingMessageId, setSpeakingMessageId] = (0, import_react.useState)(null);
	const messagesEndRef = (0, import_react.useRef)(null);
	const wsRef = (0, import_react.useRef)(null);
	const stopMicRef = (0, import_react.useRef)(null);
	const playerRef = (0, import_react.useRef)(null);
	const ttsAudioRef = (0, import_react.useRef)(null);
	const soundscapeRef = (0, import_react.useRef)(null);
	const liveInputBufferRef = (0, import_react.useRef)("");
	const liveOutputBufferRef = (0, import_react.useRef)("");
	const onAppendVoiceTurnRef = (0, import_react.useRef)(onAppendVoiceTurn);
	onAppendVoiceTurnRef.current = onAppendVoiceTurn;
	(0, import_react.useEffect)(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [
		messages.length,
		storyDraftChunks.length,
		isSending,
		liveInputTranscript,
		liveOutputTranscript
	]);
	(0, import_react.useEffect)(() => {
		if (!isBreathingActive) return;
		const durations = [
			4,
			7,
			8
		];
		const timer = window.setInterval(() => {
			setBreathCountdown((prev) => {
				if (prev > 1) return prev - 1;
				setBreathStepIndex((idx) => {
					const nextIdx = (idx + 1) % 3;
					setBreathCountdown(durations[nextIdx]);
					return nextIdx;
				});
				return prev;
			});
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [isBreathingActive]);
	(0, import_react.useEffect)(() => {
		soundscapeRef.current?.setVolume(soundscapeVol);
	}, [soundscapeVol]);
	const stopLiveSession = (0, import_react.useCallback)(() => {
		stopMicRef.current?.();
		stopMicRef.current = null;
		if (wsRef.current) {
			try {
				wsRef.current.close();
			} catch {}
			wsRef.current = null;
		}
		playerRef.current?.dispose();
		playerRef.current = null;
		setIsLiveActive(false);
		setIsLiveConnecting(false);
		setMicLevel(0);
		if (liveInputBufferRef.current.trim()) {
			onAppendVoiceTurnRef.current("user", liveInputBufferRef.current.trim());
			liveInputBufferRef.current = "";
		}
		if (liveOutputBufferRef.current.trim()) {
			onAppendVoiceTurnRef.current("model", liveOutputBufferRef.current.trim());
			liveOutputBufferRef.current = "";
		}
		setLiveInputTranscript("");
		setLiveOutputTranscript("");
	}, []);
	(0, import_react.useEffect)(() => {
		return () => {
			stopLiveSession();
			ttsAudioRef.current?.pause();
			soundscapeRef.current?.stop();
		};
	}, [stopLiveSession]);
	const startLiveSession = async (sessionKind) => {
		stopLiveSession();
		setLiveError(null);
		setIsLiveConnecting(true);
		liveInputBufferRef.current = "";
		liveOutputBufferRef.current = "";
		setLiveInputTranscript("");
		setLiveOutputTranscript("");
		const player = new Pcm24kPlayer();
		player.setVolume(.95);
		playerRef.current = player;
		const query = sessionKind === "live" ? `/ws/elora-live?voice=${encodeURIComponent(selectedVoice)}&userName=${encodeURIComponent(user.displayName)}&mood=${encodeURIComponent(selectedMood)}&listenMode=${patientListeningMode ? "patient" : "normal"}` : `/ws/translate-live?targetLang=${encodeURIComponent(targetLang)}&voice=${encodeURIComponent(selectedVoice)}`;
		try {
			const ws = new WebSocket(buildWsUrl(query));
			wsRef.current = ws;
			ws.onmessage = (event) => {
				try {
					const msg = JSON.parse(event.data);
					if (msg.type === "ready") {
						setIsLiveConnecting(false);
						setIsLiveActive(true);
					} else if (msg.type === "audio" && msg.data) player.enqueueBase64Pcm(msg.data);
					else if (msg.type === "interrupted") player.interrupt();
					else if (msg.type === "inputTranscript" && msg.text) {
						liveInputBufferRef.current += msg.text;
						setLiveInputTranscript(liveInputBufferRef.current);
					} else if (msg.type === "outputTranscript" && msg.text) {
						liveOutputBufferRef.current += msg.text;
						setLiveOutputTranscript(liveOutputBufferRef.current);
					} else if (msg.type === "turnComplete") {
						if (sessionKind === "live") {
							if (liveInputBufferRef.current.trim()) {
								onAppendVoiceTurnRef.current("user", liveInputBufferRef.current.trim());
								liveInputBufferRef.current = "";
								setLiveInputTranscript("");
							}
							if (liveOutputBufferRef.current.trim()) {
								onAppendVoiceTurnRef.current("model", liveOutputBufferRef.current.trim());
								liveOutputBufferRef.current = "";
								setLiveOutputTranscript("");
							}
						}
					} else if (msg.type === "error" && msg.message) {
						setLiveError(msg.message);
						stopLiveSession();
					} else if (msg.type === "closed") stopLiveSession();
				} catch {}
			};
			ws.onerror = () => {
				setLiveError("Gagal menghubungkan sesi suara langsung. Pastikan koneksi internet & izin mikrofon aktif.");
				stopLiveSession();
			};
			ws.onopen = async () => {
				try {
					const stopCapture = await startMic16kCapture((base64Audio) => {
						if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ audio: base64Audio }));
					}, (lvl) => setMicLevel(lvl));
					stopMicRef.current = stopCapture;
				} catch (err) {
					setLiveError(err instanceof Error ? err.message : "Tidak dapat mengakses mikrofon. Izinkan akses mikrofon pada browser.");
					stopLiveSession();
				}
			};
		} catch (err) {
			setLiveError(err instanceof Error ? err.message : "Gagal memulai sesi suara.");
			stopLiveSession();
		}
	};
	const handleModeSwitch = (nextMode) => {
		if (isLiveActive || isLiveConnecting) stopLiveSession();
		setLiveError(null);
		setMode(nextMode);
	};
	const shouldTriggerEloraReply = (text) => {
		const lower = text.toLowerCase();
		if (/\b(elora|elota)\b/i.test(lower)) return true;
		if (text.includes("?")) return true;
		if (/\b(selesai cerita|sudah selesai|tolong bantu|tolong jawab|menurutmu|apa yang harus|bagaimana cara|sarannya|solusinya)\b/i.test(lower)) return true;
		return false;
	};
	const handleFlushStoryToElora = async (extraChunk) => {
		if (isSending) return;
		const combined = (extraChunk ? [...storyDraftChunks, extraChunk] : [...storyDraftChunks]).join("\n\n").trim();
		if (!combined) return;
		setStoryDraftChunks([]);
		await onSendMessage(combined, "chat", selectedMood);
	};
	const handleSend = async () => {
		const trimmed = input.trim();
		if (!trimmed || isSending) return;
		const mod = moderateEloraText(trimmed, "elora_chat");
		const cleanText = mod.allowed ? trimmed : mod.sanitizedText;
		if (!mod.allowed) setModerationNotice("Elora telah memfilter kata kasar/cacian secara lembut. Kamu tetap aman untuk bercerita dengan kata-kata yang menenangkan.");
		else setModerationNotice(null);
		setInput("");
		if (mode === "live" && isLiveActive && wsRef.current?.readyState === WebSocket.OPEN) {
			wsRef.current.send(JSON.stringify({ text: cleanText }));
			onAppendVoiceTurn("user", cleanText);
			return;
		}
		if (patientListeningMode && !shouldTriggerEloraReply(cleanText)) {
			setStoryDraftChunks((prev) => [...prev, cleanText]);
			return;
		}
		await handleFlushStoryToElora(cleanText);
	};
	const handleRequestLiveResponse = () => {
		if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ action: "finishTurn" }));
	};
	const handleSpeakMessage = async (msg) => {
		if (speakingMessageId === msg.id) {
			ttsAudioRef.current?.pause();
			setSpeakingMessageId(null);
			return;
		}
		ttsAudioRef.current?.pause();
		setSpeakingMessageId(msg.id);
		setLiveError(null);
		try {
			const response = await fetch("/api/elora/tts", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					text: msg.text,
					voiceName: selectedVoice
				})
			});
			const payload = await response.json();
			if (!response.ok || !payload.audioBase64) throw new Error(payload.error || "Gagal memutar suara Elora.");
			const audio = new Audio(`data:${payload.mimeType || "audio/wav"};base64,${payload.audioBase64}`);
			ttsAudioRef.current = audio;
			audio.onended = () => setSpeakingMessageId(null);
			audio.onerror = () => setSpeakingMessageId(null);
			await audio.play();
		} catch (err) {
			setSpeakingMessageId(null);
			setLiveError(err instanceof Error ? err.message : "Gagal membacakan pesan.");
		}
	};
	const handleToggleSoundscape = (presetId) => {
		if (!soundscapeRef.current) soundscapeRef.current = new CalmingSoundscapeEngine();
		soundscapeRef.current.setVolume(soundscapeVol);
		if (playingPreset === presetId) {
			soundscapeRef.current.stop();
			setPlayingPreset(null);
		} else {
			soundscapeRef.current.start(presetId);
			setPlayingPreset(presetId);
		}
	};
	const breathLabels = [
		{
			title: "Tarik Napas Pelan",
			hint: "Rasakan udara segar masuk perlahan lewat hidung"
		},
		{
			title: "Tahan Sebentar",
			hint: "Beri ruang tenang di dadamu, lepaskan ketegangan bahu"
		},
		{
			title: "Hembuskan Perlahan",
			hint: "Lepaskan semua beban pikiran lewat hembusan napas"
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full min-h-screen md:min-h-[calc(100vh-1rem)] flex flex-col justify-between",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							stopLiveSession();
							onNavigate("beranda");
						},
						"aria-label": "Kembali ke Beranda",
						className: "inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "arrow_back"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
							src: LUNEA_IMAGES.eloraBanner,
							alt: "Elora",
							fallbackIcon: "smart_toy",
							className: "w-10 h-10 rounded-full object-cover object-top border border-light-outline-variant dark:border-dark-outline-variant"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
							children: "Elora · Ruang Aman"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Pendengar Sabar & Konsultasi Psikiater Berbasis Jurnal"
						})] })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setShowCalmTools((prev) => !prev),
					className: `inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border transition-colors ${showCalmTools || isBreathingActive || playingPreset ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent" : "bg-success-container text-on-success-container border-transparent"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: "self_improvement"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-label text-label-md",
						children: "Napas & Musik"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col justify-between px-gutter-lg py-gutter-lg gap-gutter-lg max-w-4xl w-full mx-auto overflow-y-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-gutter-md",
					children: [
						showCalmTools && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": "Ruang Napas dan Musik Penenang",
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: "Tenangkan Diri Sejenak"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Atur napas 4-7-8 sambil mendengarkan suara alam menenangkan."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setIsBreathingActive((prev) => !prev);
											setBreathStepIndex(0);
											setBreathCountdown(4);
										},
										className: `min-h-[40px] inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${isBreathingActive ? "bg-accent text-on-accent" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: isBreathingActive ? "pause" : "air"
										}), isBreathingActive ? "Hentikan Napas" : "Mulai Napas 4-7-8"]
									})]
								}),
								isBreathingActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 p-gutter-md flex items-center justify-between gap-gutter-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
											children: breathLabels[breathStepIndex].title
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: breathLabels[breathStepIndex].hint
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg tabular-nums shrink-0",
										children: breathCountdown
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: "Musik Penenang Lunea"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 w-36",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-md text-light-on-surface-variant",
												"aria-hidden": "true",
												children: "volume_up"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "range",
												min: 0,
												max: 100,
												"aria-label": "Volume musik penenang",
												value: soundscapeVol,
												onChange: (e) => setSoundscapeVol(Number(e.target.value)),
												className: "w-full accent-light-primary"
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs",
										children: SOUNDSCAPE_PRESETS.map((preset) => {
											const isPlaying = playingPreset === preset.id;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleToggleSoundscape(preset.id),
												className: `rounded-lg border p-gutter-sm flex items-center justify-between gap-gutter-sm text-left transition-colors ${isPlaying ? "bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
														children: preset.title
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
														children: preset.subtitle
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0",
													"aria-hidden": "true",
													children: isPlaying ? "pause_circle" : "play_circle"
												})]
											}, preset.id);
										})
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: [
											"Halo, ",
											user.displayName,
											" — apa yang sedang kamu rasakan?"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined material-symbols-filled text-title-md text-accent",
										"aria-hidden": "true",
										children: "favorite"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-gutter-xs",
									children: MOOD_OPTIONS.map((m) => {
										const active = selectedMood === m.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setSelectedMood(m.id),
											className: `inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors ${active ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-body-md",
												"aria-hidden": "true",
												children: m.icon
											}), m.label]
										}, m.id);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty",
									children: "Kamu tidak harus selalu kuat sendirian. Elora siap mendengarkan ceritamu hingga tuntas, memanggil “Elora” / bertanya, dan membantumu dengan pendekatan psikiatri berbasis riset jurnal para ahli."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-gutter-xs pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary",
											"aria-hidden": "true",
											children: "hearing"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-label text-label-sm text-light-on-surface dark:text-dark-on-surface",
											children: ["Mode Pendengar Sabar: ", patientListeningMode ? "Aktif (Tunggu Selesai / Panggil Elora)" : "Jawab Langsung"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: isLiveActive || isSending,
										onClick: () => setPatientListeningMode((prev) => !prev),
										className: `px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${patientListeningMode ? "bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary border-light-primary/40" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant border-light-outline-variant"}`,
										children: patientListeningMode ? "Ubah ke Jawab Langsung" : "Aktifkan Pendengar Sabar"
									})]
								})
							]
						}),
						upcomingReminders.length > 0 && mode === "chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": "Pengingat Jadwal Pribadi dari Elora",
							className: "rounded-xl bg-light-secondary-container/45 dark:bg-dark-secondary-container/35 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md text-accent shrink-0",
										"aria-hidden": "true",
										children: "event_upcoming"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate",
										children: [
											"Jadwal yang Diingatkan Elora (",
											upcomingReminders.length,
											")"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onNavigate("profil"),
									className: "font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline shrink-0 min-h-[36px] px-2",
									children: "Kalender Profil"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60",
								children: upcomingReminders.slice(0, 2).map((rem) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
											children: rem.schedule.title
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [
												rem.timingLabel,
												" · ",
												formatScheduleCategoryLabel(rem.schedule.category)
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: [onMarkScheduleComplete && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => void onMarkScheduleComplete(rem.schedule.id),
											className: "min-h-[36px] px-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low",
											children: "Selesai"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: isSending,
											onClick: () => void onSendMessage(`Elora, aku punya jadwal "${rem.schedule.title}" (${rem.timingLabel}). Bantu aku mempersiapkannya dengan tenang ya.`, "chat", selectedMood),
											className: "min-h-[36px] px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 disabled:opacity-50",
											children: "Siapkan Bersama Elora"
										})]
									})]
								}, rem.schedule.id))
							})]
						}),
						messages.length <= 1 && mode === "chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-surface-container-low dark:bg-dark-surface-container",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
									src: LUNEA_IMAGES.eloraCompanion,
									alt: "Ilustrasi anime Elora memeluk kucing krem dengan penuh kasih",
									fallbackIcon: "favorite",
									className: "w-full aspect-[4/3] max-h-72 object-cover object-[center_18%]"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Bingung mulai dari mana? Coba ketuk salah satu:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-gutter-xs",
									children: COMFORT_PROMPTS.map((prompt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isSending,
										onClick: () => void onSendMessage(prompt, "chat", selectedMood),
										className: "text-left rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs font-body text-body-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors",
										children: [
											"“",
											prompt,
											"”"
										]
									}, prompt))
								})]
							})]
						}),
						mode !== "translate" && messages.map((msg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `max-w-[85%] rounded-xl px-gutter-lg py-gutter-md shadow-sm flex flex-col gap-1.5 ${msg.role === "user" ? "self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "self-start bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-md whitespace-pre-wrap",
									children: msg.text
								}),
								msg.role === "model" && msg.sources && msg.sources.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-1 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-body-sm",
											"aria-hidden": "true",
											children: "menu_book"
										}), "Referensi Riset & Jurnal Psikologi:"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-col gap-1",
										children: msg.sources.map((src) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: src.uri,
											target: "_blank",
											rel: "noopener noreferrer",
											className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary underline truncate",
											children: ["• ", src.title]
										}, src.uri))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-gutter-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-body text-label-sm ${msg.role === "user" ? "text-light-on-primary/80 dark:text-dark-on-primary/80" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: msg.timeLabel
									}), msg.role === "model" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleSpeakMessage(msg),
										className: "inline-flex items-center gap-1 text-label-sm font-label text-light-primary dark:text-dark-primary hover:underline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-body-md",
											"aria-hidden": "true",
											children: speakingMessageId === msg.id ? "stop_circle" : "volume_up"
										}), speakingMessageId === msg.id ? "Hentikan" : "Dengarkan"]
									})]
								})
							]
						}, msg.id)),
						mode === "chat" && storyDraftChunks.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: [storyDraftChunks.map((chunk, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-[85%] self-end rounded-xl px-gutter-lg py-gutter-md shadow-sm bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-md whitespace-pre-wrap",
									children: chunk
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-label text-label-sm opacity-80",
									children: [
										"Bagian cerita ",
										idx + 1,
										" · Elora mendengarkan..."
									]
								})]
							}, `draft-chunk-${idx}`)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "self-start max-w-[90%] rounded-xl bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 border border-light-primary/30 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
									children: "Elora menunggu ceritamu sampai selesai. Lanjutkan mengetik, panggil “Elora”, ajukan pertanyaan (?), atau ketuk tombol selesai:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isSending,
									onClick: () => void handleFlushStoryToElora(),
									className: "inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm hover:opacity-95",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-body-md",
										"aria-hidden": "true",
										children: "psychology"
									}), "Selesai Cerita · Minta Respon Elora"]
								})]
							})]
						}),
						(liveInputTranscript || liveOutputTranscript) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: [liveInputTranscript && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "self-end max-w-[85%] rounded-xl bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary px-gutter-lg py-gutter-md shadow-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-sm opacity-80 block mb-0.5",
									children: mode === "translate" ? "Suara Asli" : "Kamu (Langsung)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-md",
									children: liveInputTranscript
								})]
							}), liveOutputTranscript && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "self-start max-w-[85%] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-primary/40 px-gutter-lg py-gutter-md shadow-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-sm text-light-primary dark:text-dark-primary block mb-0.5",
									children: mode === "translate" ? "Terjemahan Suara" : "Elora (Langsung)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: liveOutputTranscript
								})]
							})]
						}),
						isSending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "self-start rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-md shadow-sm flex items-center gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, { size: "sm" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Elora sedang mendengarkan dengan lembut dan menyiapkan jawaban untukmu..."
							})]
						}),
						moderationNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-light-secondary-container/70 dark:bg-dark-secondary-container/60 border border-light-primary/30 text-light-on-surface dark:text-dark-on-surface px-gutter-md py-gutter-sm flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-body-md text-light-primary",
								"aria-hidden": "true",
								children: "shield"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm",
								children: moderationNotice
							})]
						}),
						(errorMsg || liveError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-gutter-md py-gutter-sm",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm",
								children: liveError || errorMsg
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: messagesEndRef })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-gutter-xs w-full max-w-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleModeSwitch("chat"),
								className: `min-h-[44px] inline-flex items-center justify-center gap-1.5 py-gutter-sm px-gutter-sm rounded-full transition-colors ${mode === "chat" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "chat_bubble"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md whitespace-nowrap",
									children: "Chat Teks"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleModeSwitch("live"),
								className: `min-h-[44px] inline-flex items-center justify-center gap-1.5 py-gutter-sm px-gutter-sm rounded-full transition-colors ${mode === "live" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "call"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md whitespace-nowrap",
									children: "Bicara Langsung"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleModeSwitch("translate"),
								className: `min-h-[44px] inline-flex items-center justify-center gap-1.5 py-gutter-sm px-gutter-sm rounded-full transition-colors ${mode === "translate" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "translate"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md whitespace-nowrap",
									children: "Terjemah Suara"
								})]
							})
						]
					}), (mode === "live" || mode === "translate") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full max-w-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col items-center gap-gutter-md shadow-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "w-full grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Karakter Suara Elora"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: selectedVoice,
										disabled: isLiveActive,
										onChange: (e) => setSelectedVoice(e.target.value),
										className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none",
										children: ELORA_VOICES.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: v.id,
											children: v.label
										}, v.id))
									})]
								}), mode === "translate" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Bahasa Tujuan Terjemahan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: targetLang,
										disabled: isLiveActive,
										onChange: (e) => setTargetLang(e.target.value),
										className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none",
										children: TRANSLATE_LANGUAGES.map((lang) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: lang.code,
											children: lang.label
										}, lang.code))
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-md py-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-1",
										"aria-hidden": "true",
										children: [
											14,
											22,
											28,
											18
										].map((baseH, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `w-1.5 rounded-full transition-all ${isLiveActive ? "bg-accent" : "bg-light-outline-variant"}`,
											style: { height: `${isLiveActive ? Math.max(8, Math.min(36, baseH * (.5 + micLevel / 65))) : baseH * .6}px` }
										}, idx))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: isLiveConnecting,
										onClick: () => {
											if (isLiveActive) stopLiveSession();
											else startLiveSession(mode === "translate" ? "translate" : "live");
										},
										"aria-label": isLiveActive ? "Akhiri sesi suara" : "Mulai bicara langsung",
										className: `w-16 h-16 rounded-full shadow-md flex items-center justify-center transition-colors duration-state-change disabled:opacity-60 ${isLiveActive ? "bg-accent text-on-accent" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container"}`,
										children: isLiveConnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, { size: "sm" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-headline-lg",
											"aria-hidden": "true",
											children: isLiveActive ? "call_end" : "mic"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-1",
										"aria-hidden": "true",
										children: [
											18,
											28,
											22,
											14
										].map((baseH, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `w-1.5 rounded-full transition-all ${isLiveActive ? "bg-accent" : "bg-light-outline-variant"}`,
											style: { height: `${isLiveActive ? Math.max(8, Math.min(36, baseH * (.5 + micLevel / 65))) : baseH * .6}px` }
										}, idx))
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center",
								children: isLiveConnecting ? "Menghubungkan ruang suara tenang..." : isLiveActive ? mode === "translate" ? "Penerjemah suara aktif — berbicaralah dengan nyaman" : patientListeningMode ? "Elora mendengarkan dengan sabar — ceritakan sampai tuntas, panggil \"Elora\", atau bertanya" : "Elora mendengarkan secara langsung — ceritakan apa saja" : mode === "translate" ? "Ketuk mikrofon untuk menerjemahkan ucapanmu secara real-time ke bahasa pilihan" : "Ketuk mikrofon untuk mengobrol dua arah secara langsung dengan Elora"
							}),
							isLiveActive && mode === "live" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleRequestLiveResponse,
								className: "inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md border border-light-primary/30 hover:bg-light-primary hover:text-light-on-primary transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-body-md",
									"aria-hidden": "true",
									children: "psychology"
								}), "Sudah Selesai Cerita · Minta Respon Elora"]
							})
						]
					})]
				})]
			}),
			mode !== "translate" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "px-gutter-lg py-gutter-md bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-sm border-t border-light-outline-variant dark:border-dark-outline-variant",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-4xl mx-auto flex items-center gap-gutter-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: input,
						onChange: (e) => setInput(e.target.value),
						onKeyDown: (e) => {
							if (e.key === "Enter") handleSend();
						},
						placeholder: mode === "live" && isLiveActive ? "Atau ketik pesan tambahan ke sesi suara..." : patientListeningMode ? "Ceritakan pelan-pelan... (akhiri dgn ?, panggil \"Elora\", atau ketuk Selesai Cerita)" : "Ceritakan apa yang ada di hatimu...",
						className: "flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: isSending || !input.trim(),
						onClick: () => void handleSend(),
						"aria-label": "Kirim pesan",
						className: "w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-50",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "send"
						})
					})]
				})
			})
		]
	});
}
export { EloraScreen };
