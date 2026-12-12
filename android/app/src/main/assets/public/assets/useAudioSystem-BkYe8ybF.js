import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
// src/components/AudioSoundSystemPanel.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function getMicStatusMeta(status) {
	switch (status) {
		case "active": return {
			label: "Mikrofon Aktif",
			dotClass: "bg-success animate-pulse",
			badgeClass: "bg-success-container text-on-success-container",
			icon: "mic"
		};
		case "muted": return {
			label: "Mikrofon Dimute",
			dotClass: "bg-warning",
			badgeClass: "bg-warning-container text-on-warning-container",
			icon: "mic_off"
		};
		case "requesting": return {
			label: "Meminta Izin Mic...",
			dotClass: "bg-accent animate-pulse",
			badgeClass: "bg-accent-container text-on-accent-container",
			icon: "mic"
		};
		case "denied": return {
			label: "Izin Mic Ditolak",
			dotClass: "bg-light-error",
			badgeClass: "bg-light-error-container text-light-on-error-container",
			icon: "mic_off"
		};
		case "unavailable": return {
			label: "Mic Tidak Tersedia",
			dotClass: "bg-light-error",
			badgeClass: "bg-light-error-container text-light-on-error-container",
			icon: "mic_off"
		};
		default: return {
			label: "Mikrofon Nonaktif",
			dotClass: "bg-light-outline",
			badgeClass: "bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant",
			icon: "mic_none"
		};
	}
}
function CompactAudioStatusBar({ audio }) {
	const micMeta = getMicStatusMeta(audio.micStatus);
	const micIsOn = audio.micStatus === "active" || audio.micStatus === "muted";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap items-center gap-gutter-xs",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => {
				if (micIsOn) audio.toggleMicMute();
				else audio.enableMic();
			},
			title: micIsOn ? "Klik untuk mute/unmute mikrofon" : "Klik untuk mengaktifkan mikrofon",
			className: `inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full transition-colors ${micMeta.badgeClass}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full shrink-0 ${micMeta.dotClass}` }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined text-body-sm",
					"aria-hidden": "true",
					children: micMeta.icon
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-label text-label-md whitespace-nowrap",
					children: micMeta.label
				}),
				audio.micStatus === "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-mono text-mono-sm tabular-nums opacity-85",
					children: [audio.micLevel, "%"]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => audio.toggleSpeaker(),
			title: audio.speakerEnabled ? "Mute sound system" : "Aktifkan sound system",
			className: `inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full transition-colors ${audio.speakerEnabled ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "material-symbols-outlined text-body-sm",
				"aria-hidden": "true",
				children: audio.speakerEnabled ? "volume_up" : "volume_off"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-label text-label-md whitespace-nowrap tabular-nums",
				children: audio.speakerEnabled ? `Speaker ${audio.speakerVolume}%` : "Speaker Muted"
			})]
		})]
	});
}
function AudioSoundSystemPanel({ audio, mode, singleColumn = false }) {
	const micMeta = getMicStatusMeta(audio.micStatus);
	const micIsConnected = audio.micStatus === "active" || audio.micStatus === "muted";
	const [testToastVisible, setTestToastVisible] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!audio.lastTestPlayedAt) return;
		setTestToastVisible(true);
		const id = window.setTimeout(() => setTestToastVisible(false), 2400);
		return () => window.clearTimeout(id);
	}, [audio.lastTestPlayedAt]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Kontrol Mikrofon dan Sound System",
		className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-gutter-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: "tune"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
					children: "Studio Audio & Mikrofon"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
					children: mode === "podcast" ? "Pantau status mic siaran dan atur sound system audio aplikasi" : "Pantau status mic vokal, echo, dan sound system pengiring karaoke"
				})] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: `inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full ${micMeta.badgeClass}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${micMeta.dotClass}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-label text-label-md",
					children: micMeta.label
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `grid grid-cols-1 ${singleColumn ? "" : "md:grid-cols-2"} gap-gutter-md`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary",
								"aria-hidden": "true",
								children: micMeta.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Mikrofon"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
							children: [
								"Input: ",
								audio.micLevel,
								"%"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
							role: "progressbar",
							"aria-label": "Level sinyal mikrofon",
							"aria-valuenow": audio.micLevel,
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `h-full rounded-full transition-all duration-75 ${audio.micLevel > 78 ? "bg-warning" : audio.micStatus === "active" ? "bg-success" : "bg-light-outline-variant"}`,
								style: { width: `${audio.micLevel}%` }
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: audio.micStatus === "active" ? audio.micLevel > 4 ? "Suara terdeteksi — mikrofon berfungsi normal." : "Mikrofon aktif dan siap menangkap suara." : audio.micStatus === "muted" ? "Mikrofon sedang dimute sementara." : "Aktifkan mic untuk mengecek input suara secara langsung."
						})]
					}),
					audio.micError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-md bg-light-error-container text-light-on-error-container px-gutter-sm py-gutter-xs flex items-start gap-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-body-lg shrink-0 mt-0.5",
							"aria-hidden": "true",
							children: "error"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-body text-body-sm",
							children: audio.micError
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-gutter-xs pt-gutter-xs",
						children: !micIsConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: audio.micStatus === "requesting",
							onClick: () => void audio.enableMic(),
							className: "flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors disabled:opacity-60",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "mic"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: audio.micStatus === "denied" || audio.micStatus === "unavailable" ? "Coba Aktifkan Mic" : "Aktifkan Mic"
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => audio.toggleMicMute(),
							className: `flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full transition-colors ${audio.micStatus === "active" ? "bg-warning-container text-on-warning-container" : "bg-success-container text-on-success-container"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: audio.micStatus === "active" ? "mic_off" : "mic"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: audio.micStatus === "active" ? "Mute Mic" : "Unmute Mic"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => audio.disableMic(),
							className: "min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-error-container hover:text-light-on-error-container transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "power_settings_new"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Matikan"
							})]
						})] })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex flex-col gap-1 pt-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Sensitivitas Mic (Gain)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
								children: [audio.micGain, "%"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 0,
							max: 100,
							value: audio.micGain,
							onChange: (e) => audio.setMicGain(Number(e.target.value)),
							className: "w-full accent-light-primary"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center justify-between gap-gutter-sm pt-1 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Pantau Suara Mic (Monitor)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Gunakan earphone agar tidak feedback"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: audio.micMonitorEnabled,
							onChange: (e) => audio.setMicMonitorEnabled(e.target.checked),
							className: "w-4 h-4 rounded-sm border-light-outline text-light-primary focus:ring-light-primary shrink-0"
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary",
								"aria-hidden": "true",
								children: audio.speakerEnabled ? "speaker" : "volume_off"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Sound System"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
							children: [
								"Output: ",
								audio.speakerLevel,
								"%"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
							role: "progressbar",
							"aria-label": "Level output sound system",
							"aria-valuenow": audio.speakerLevel,
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `h-full rounded-full transition-all duration-75 ${audio.speakerEnabled ? "bg-light-primary dark:bg-dark-primary" : "bg-light-outline-variant"}`,
								style: { width: `${audio.speakerLevel}%` }
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: testToastVisible ? "Nada uji sound system sedang berbunyi!" : audio.isLoopPlaying ? audio.speakerEnabled ? mode === "podcast" ? "Audio studio siaran sedang mengalir ke speaker." : "Musik pengiring karaoke sedang aktif di speaker." : "Playback aktif tetapi speaker sedang dimute." : audio.speakerEnabled ? "Speaker siap — klik Tes Suara atau Putar untuk mendengar." : "Speaker sedang dimute."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-gutter-xs pt-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => audio.toggleSpeaker(),
							className: `flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full transition-colors ${audio.speakerEnabled ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-warning-container text-on-warning-container"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: audio.speakerEnabled ? "volume_up" : "volume_off"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: audio.speakerEnabled ? "Mute Speaker" : "Aktifkan Speaker"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void audio.playTestSound(),
							className: "flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "graphic_eq"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Tes Suara"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex flex-col gap-1 pt-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Volume Utama Speaker"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
								children: [audio.speakerVolume, "%"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 0,
							max: 100,
							value: audio.speakerVolume,
							onChange: (e) => audio.setSpeakerVolume(Number(e.target.value)),
							className: "w-full accent-light-primary"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Efek Gema (Echo)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
								children: [audio.echoLevel, "%"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 0,
							max: 100,
							value: audio.echoLevel,
							onChange: (e) => audio.setEchoLevel(Number(e.target.value)),
							className: "w-full accent-light-primary"
						})]
					})
				]
			})]
		})]
	});
}
// src/components/DigitalSoundMixerPanel.tsx
var MIXER_SCENES = [
	{
		id: "warm-broadcast",
		label: "Siaran Hangat",
		desc: "Bass penuh · Kompresi halus"
	},
	{
		id: "karaoke-concert",
		label: "Konser Panggung",
		desc: "Reverb luas · Gema vokal"
	},
	{
		id: "crisp-podcast",
		label: "Podcast Jernih",
		desc: "Vokal depan · Minim noise"
	},
	{
		id: "natural",
		label: "Alami (Flat)",
		desc: "Respons netral tanpa warna"
	}
];
var VOICE_FILTERS = [
	{
		id: "studio-clear",
		label: "Studio Jernih",
		desc: "Potong desis rendah · Kejernihan vokal",
		icon: "mic"
	},
	{
		id: "warm-radio",
		label: "Radio Hangat",
		desc: "Karakter penyiar FM yang tebal",
		icon: "radio"
	},
	{
		id: "whisper-soft",
		label: "Lembut / ASMR",
		desc: "Udara halus & nyaman di telinga",
		icon: "spa"
	},
	{
		id: "telephone-lofi",
		label: "Telepon Lo-Fi",
		desc: "Bandpass klasik 380–3200 Hz",
		icon: "call"
	},
	{
		id: "megaphone-stage",
		label: "Megafon Panggung",
		desc: "Fokus vokal tengah & dorongan drive",
		icon: "campaign"
	},
	{
		id: "bypass",
		label: "Tanpa Filter",
		desc: "Sinyal mikrofon langsung tanpa filter",
		icon: "horizontal_rule"
	}
];
var VOICE_CHANGERS = [
	{
		id: "normal",
		label: "Suara Asli",
		meta: "0 st · Natural",
		icon: "record_voice_over"
	},
	{
		id: "deep-baritone",
		label: "Penyiar Berat",
		meta: "-4 st · Bass dalam",
		icon: "graphic_eq"
	},
	{
		id: "bright-anime",
		label: "Cerah / Anime",
		meta: "+5 st · Ringan",
		icon: "music_note"
	},
	{
		id: "chipmunk",
		label: "Imut / Tupai",
		meta: "+9 st · Nada tinggi",
		icon: "pets"
	},
	{
		id: "robot",
		label: "Robot Digital",
		meta: "Modulasi 58 Hz",
		icon: "smart_toy"
	},
	{
		id: "echo-ghost",
		label: "Gaung Mistis",
		meta: "-2 st · Reverb & gema",
		icon: "nights_stay"
	},
	{
		id: "radio-retro",
		label: "Radio Antik",
		meta: "+1 st · Pita klasik",
		icon: "podcasts"
	},
	{
		id: "custom",
		label: "Atur Kustom",
		meta: "Pitch & formant bebas",
		icon: "tune"
	}
];
var HPF_OPTIONS = [
	{
		hz: 20,
		label: "Mati (20 Hz)"
	},
	{
		hz: 80,
		label: "80 Hz"
	},
	{
		hz: 100,
		label: "100 Hz"
	},
	{
		hz: 120,
		label: "120 Hz"
	},
	{
		hz: 180,
		label: "180 Hz"
	}
];
function formatSignedDb(val) {
	if (val > 0) return `+${val} dB`;
	return `${val} dB`;
}
function formatSemitone(val) {
	if (val > 0) return `+${val} st`;
	return `${val} st`;
}
function DigitalSoundMixerPanel({ audio, mode, compact = false }) {
	const [section, setSection] = (0, import_react.useState)("mixer");
	const { dsp } = audio;
	const micConnected = audio.micStatus === "active" || audio.micStatus === "muted";
	const activeVoiceChanger = VOICE_CHANGERS.find((v) => v.id === dsp.voiceChangerPreset) || VOICE_CHANGERS[0];
	const activeFilter = VOICE_FILTERS.find((f) => f.id === dsp.voiceFilterPreset) || VOICE_FILTERS[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Digital Sound Engineering Mixer dan Pengubah Suara",
		className: `rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant ${compact ? "p-gutter-md" : "p-gutter-lg"} shadow-sm flex flex-col gap-gutter-md`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-gutter-sm min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "equalizer"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Digital Sound Mixer & Pengubah Suara"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: mode === "podcast" ? "Atur equalizer siaran, filter kejernihan vokal, dan efek suara digital secara langsung." : "Seimbangkan vokal karaoke & musik pengiring dengan filter digital dan pengubah suara."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-label-sm text-light-primary dark:text-dark-primary mt-0.5 tabular-nums",
								children: [
									activeFilter.label,
									" · ",
									activeVoiceChanger.label,
									dsp.pitchSemitones !== 0 ? ` (${formatSemitone(dsp.pitchSemitones)})` : "",
									" · ",
									`Reverb ${dsp.reverbLevel}%`
								]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => audio.resetDsp(),
					className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors font-label text-label-md whitespace-nowrap shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-sm",
						"aria-hidden": "true",
						children: "restart_alt"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Standar" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-label-sm font-label",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-light-on-surface dark:text-dark-on-surface",
									children: "Sinyal Mic"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [audio.micLevel, "%"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
								role: "progressbar",
								"aria-label": "Level sinyal input mikrofon mixer",
								"aria-valuenow": audio.micLevel,
								"aria-valuemin": 0,
								"aria-valuemax": 100,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `h-full rounded-full transition-all duration-75 ${audio.micLevel > 80 ? "bg-warning" : audio.micStatus === "active" ? "bg-success" : "bg-light-outline-variant"}`,
									style: { width: `${audio.micLevel}%` }
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-label-sm font-label",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-light-on-surface dark:text-dark-on-surface",
									children: "Output Master"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: audio.speakerEnabled ? `${audio.speakerLevel}%` : "Mute"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
								role: "progressbar",
								"aria-label": "Level sinyal output master mixer",
								"aria-valuenow": audio.speakerLevel,
								"aria-valuemin": 0,
								"aria-valuemax": 100,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `h-full rounded-full transition-all duration-75 ${audio.speakerEnabled ? "bg-light-primary dark:bg-dark-primary" : "bg-light-outline-variant"}`,
									style: { width: `${audio.speakerLevel}%` }
								})
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-gutter-xs",
						children: [!micConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: audio.micStatus === "requesting",
							onClick: () => void audio.enableMic(),
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap disabled:opacity-60",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-sm",
								"aria-hidden": "true",
								children: "mic"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Aktifkan Mic" })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => audio.toggleMicMute(),
							className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-lg font-label text-label-md whitespace-nowrap ${audio.micStatus === "active" ? "bg-success-container text-on-success-container" : "bg-warning-container text-on-warning-container"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-sm",
								"aria-hidden": "true",
								children: audio.micStatus === "active" ? "mic" : "mic_off"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: audio.micStatus === "active" ? "Mic Aktif (Klik Mute)" : "Mic Dimute" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": audio.micMonitorEnabled,
							onClick: () => {
								const next = !audio.micMonitorEnabled;
								if (next && !micConnected) audio.enableMic();
								audio.setMicMonitorEnabled(next);
							},
							className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-lg border font-label text-label-md whitespace-nowrap transition-colors ${audio.micMonitorEnabled ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-sm",
								"aria-hidden": "true",
								children: "headphones"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: audio.micMonitorEnabled ? "Monitor Efek: Aktif" : "Dengar Efek Langsung" })]
						})]
					}),
					audio.micError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-error dark:text-dark-error",
						children: audio.micError
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "tablist",
				"aria-label": "Modul Pengolahan Audio Digital",
				className: "grid grid-cols-3 gap-1 p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high",
				children: [
					{
						id: "mixer",
						label: "Mixer & EQ",
						icon: "tune"
					},
					{
						id: "filter",
						label: "Filter Suara",
						icon: "graphic_eq"
					},
					{
						id: "changer",
						label: "Pengubah Suara",
						icon: "record_voice_over"
					}
				].map((tab) => {
					const selected = section === tab.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": selected,
						onClick: () => setSection(tab.id),
						className: `min-h-[42px] px-gutter-xs py-1.5 rounded-md inline-flex items-center justify-center gap-1.5 font-label text-label-md transition-colors whitespace-nowrap ${selected ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-sm shrink-0",
							"aria-hidden": "true",
							children: tab.icon
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: tab.label
						})]
					}, tab.id);
				})
			}),
			section === "mixer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-gutter-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Profil Skenario Mixer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-gutter-xs",
							children: MIXER_SCENES.map((scene) => {
								const active = dsp.mixerScene === scene.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => audio.applyMixerScene(scene.id),
									className: `min-h-[54px] rounded-lg border p-gutter-sm text-left transition-colors flex flex-col justify-center ${active ? "bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-title text-body-md leading-tight",
										children: scene.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-label-sm opacity-80 truncate",
										children: scene.desc
									})]
								}, scene.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
							children: "Channel Console Fader"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "Channel Vokal / Mic"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [audio.micGain, "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 100,
										value: audio.micGain,
										onChange: (e) => audio.setMicGain(Number(e.target.value)),
										className: "w-full accent-light-primary"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "Channel Musik Latar"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [dsp.musicLevel, "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 100,
										value: dsp.musicLevel,
										onChange: (e) => audio.updateDsp({ musicLevel: Number(e.target.value) }),
										className: "w-full accent-light-primary"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "Ruang Reverb Studio"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [dsp.reverbLevel, "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 100,
										value: dsp.reverbLevel,
										onChange: (e) => audio.updateDsp({ reverbLevel: Number(e.target.value) }),
										className: "w-full accent-light-primary"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "Pantulan Gema (Echo)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [audio.echoLevel, "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 100,
										value: audio.echoLevel,
										onChange: (e) => audio.setEchoLevel(Number(e.target.value)),
										className: "w-full accent-light-primary"
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
								children: "3-Band Voice Equalizer"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
								children: "120 Hz · 1.2 kHz · 4.8 kHz"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "Low (Bass)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
											children: formatSignedDb(dsp.eqLowDb)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: -12,
										max: 12,
										step: 1,
										value: dsp.eqLowDb,
										onChange: (e) => audio.updateDsp({ eqLowDb: Number(e.target.value) }),
										className: "w-full accent-light-primary"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "Mid (Vokal)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
											children: formatSignedDb(dsp.eqMidDb)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: -12,
										max: 12,
										step: 1,
										value: dsp.eqMidDb,
										onChange: (e) => audio.updateDsp({ eqMidDb: Number(e.target.value) }),
										className: "w-full accent-light-primary"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-light-on-surface dark:text-dark-on-surface",
											children: "High (Jernih)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
											children: formatSignedDb(dsp.eqHighDb)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: -12,
										max: 12,
										step: 1,
										value: dsp.eqHighDb,
										onChange: (e) => audio.updateDsp({ eqHighDb: Number(e.target.value) }),
										className: "w-full accent-light-primary"
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center justify-between gap-gutter-sm cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
								children: "Kompresor Dinamika Studio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Menjaga volume suara tetap stabil dan padat saat berbisik maupun bernada tinggi"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: dsp.compressorEnabled,
								onChange: (e) => audio.updateDsp({ compressorEnabled: e.target.checked }),
								className: "w-4 h-4 rounded-sm accent-light-primary shrink-0"
							})]
						}), dsp.compressorEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between font-label text-label-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-light-on-surface dark:text-dark-on-surface",
									children: "Intensitas Kompresi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [dsp.compressorAmount, "%"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 0,
								max: 100,
								value: dsp.compressorAmount,
								onChange: (e) => audio.updateDsp({ compressorAmount: Number(e.target.value) }),
								className: "w-full accent-light-primary"
							})]
						})]
					})
				]
			}),
			section === "filter" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-gutter-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Filter Akustik Vokal Digital"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs",
							children: VOICE_FILTERS.map((flt) => {
								const active = dsp.voiceFilterPreset === flt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => audio.applyVoiceFilterPreset(flt.id),
									className: `min-h-[56px] rounded-lg border p-gutter-sm text-left transition-colors flex items-center gap-gutter-sm ${active ? "bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md shrink-0",
										"aria-hidden": "true",
										children: flt.icon
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-body-md leading-tight truncate",
											children: flt.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-label-sm opacity-80 truncate",
											children: flt.desc
										})]
									})]
								}, flt.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
								children: "Low-Cut / Anti-Pop Filter"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Meredam suara embusan napas, letupan P/B, dan dengung ruangan rendah"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums shrink-0",
								children: [dsp.highPassHz, " Hz"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-gutter-xs",
							children: HPF_OPTIONS.map((opt) => {
								const active = dsp.highPassHz === opt.hz;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => audio.updateDsp({ highPassHz: opt.hz }),
									className: `min-h-[40px] px-gutter-md py-1.5 rounded-lg border font-label text-label-md transition-colors whitespace-nowrap ${active ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
									children: opt.label
								}, opt.hz);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between font-label text-label-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-light-on-surface dark:text-dark-on-surface",
									children: "Pelembut Desis Sibilance (De-Esser 6.5 kHz)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
									children: [dsp.deEsserAmount, "%"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 0,
								max: 100,
								value: dsp.deEsserAmount,
								onChange: (e) => audio.updateDsp({ deEsserAmount: Number(e.target.value) }),
								className: "w-full accent-light-primary"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Mengurangi ketajaman huruf “S” atau “T” saat bernyanyi maupun berbicara dekat mikrofon"
							})
						]
					})
				]
			}),
			section === "changer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-gutter-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
						children: "Karakter Pengubah Suara Digital (Real-Time)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-gutter-xs",
						children: VOICE_CHANGERS.map((preset) => {
							const active = dsp.voiceChangerPreset === preset.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": active,
								onClick: () => audio.applyVoiceChangerPreset(preset.id),
								className: `min-h-[56px] rounded-lg border p-gutter-sm text-left transition-colors flex items-center gap-gutter-sm ${active ? "bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md shrink-0",
									"aria-hidden": "true",
									children: preset.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-body-md leading-tight truncate",
										children: preset.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-label-sm opacity-80 truncate tabular-nums",
										children: preset.meta
									})]
								})]
							}, preset.id);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
								children: "Penyelarasan Nada & Karakter Digital"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
								children: formatSemitone(dsp.pitchSemitones)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between font-label text-label-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-light-on-surface dark:text-dark-on-surface",
										children: "Pergeseran Nada (Pitch Shift)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
										children: formatSemitone(dsp.pitchSemitones)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: -12,
									max: 12,
									step: 1,
									value: dsp.pitchSemitones,
									onChange: (e) => audio.updateDsp({
										voiceChangerPreset: "custom",
										pitchSemitones: Number(e.target.value)
									}),
									className: "w-full accent-light-primary"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Berat (-12)" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Asli (0)" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tinggi (+12)" })
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between font-label text-label-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-light-on-surface dark:text-dark-on-surface",
										children: "Warna Timbre / Formant"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
										children: dsp.formantBrightness > 0 ? `+${dsp.formantBrightness}` : dsp.formantBrightness
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: -100,
									max: 100,
									step: 5,
									value: dsp.formantBrightness,
									onChange: (e) => audio.updateDsp({
										voiceChangerPreset: "custom",
										formantBrightness: Number(e.target.value)
									}),
									className: "w-full accent-light-primary"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tebal / Dalam" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Netral" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cerah / Ringan" })
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between font-label text-label-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-light-on-surface dark:text-dark-on-surface",
									children: "Modulasi Robot / Synth"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono tabular-nums text-light-primary dark:text-dark-primary",
									children: dsp.robotModHz === 0 ? "Nonaktif" : `${dsp.robotModHz} Hz`
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 0,
								max: 120,
								step: 2,
								value: dsp.robotModHz,
								onChange: (e) => audio.updateDsp({
									voiceChangerPreset: "custom",
									robotModHz: Number(e.target.value)
								}),
								className: "w-full accent-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Efek suara diterapkan langsung ke monitor earphone, rekaman uji suara, rekaman karaoke, dan duet live."
						})
					]
				})]
			})
		]
	});
}
// src/lib/useAudioSystem.ts
function getDefaultDspSettings(mode) {
	if (mode === "karaoke") return {
		mixerScene: "karaoke-concert",
		eqLowDb: 2,
		eqMidDb: 0,
		eqHighDb: 4,
		compressorEnabled: true,
		compressorAmount: 55,
		reverbLevel: 42,
		musicLevel: 75,
		highPassHz: 80,
		deEsserAmount: 30,
		voiceFilterPreset: "studio-clear",
		voiceChangerPreset: "normal",
		pitchSemitones: 0,
		formantBrightness: 0,
		robotModHz: 0
	};
	return {
		mixerScene: "warm-broadcast",
		eqLowDb: 3,
		eqMidDb: 1,
		eqHighDb: 3,
		compressorEnabled: true,
		compressorAmount: 65,
		reverbLevel: 12,
		musicLevel: 65,
		highPassHz: 100,
		deEsserAmount: 35,
		voiceFilterPreset: "studio-clear",
		voiceChangerPreset: "normal",
		pitchSemitones: 0,
		formantBrightness: 0,
		robotModHz: 0
	};
}
var PITCH_WORKLET_NAME = "lunea-pitch-shifter";
var PITCH_WORKLET_CODE = `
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
function createSoftClipCurve(drive) {
	const samples = 1024;
	const buffer = new ArrayBuffer(samples * 4);
	const curve = new Float32Array(buffer);
	if (drive <= .01) {
		for (let i = 0; i < samples; i++) curve[i] = i * 2 / 1023 - 1;
		return curve;
	}
	const k = drive * 32;
	for (let i = 0; i < samples; i++) {
		const x = i * 2 / 1023 - 1;
		curve[i] = (1 + k) * x / (1 + k * Math.abs(x));
	}
	return curve;
}
function createStudioImpulseBuffer(ctx) {
	const length = Math.floor(ctx.sampleRate * 1.35);
	const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
	for (let ch = 0; ch < 2; ch++) {
		const data = impulse.getChannelData(ch);
		let lp = 0;
		for (let i = 0; i < length; i++) {
			const t = i / length;
			const envelope = Math.pow(1 - t, 2.6);
			const white = Math.random() * 2 - 1;
			lp = lp * .55 + white * .45;
			data[i] = lp * envelope * .55;
		}
	}
	return impulse;
}
function computeRmsLevel(analyser, buffer) {
	analyser.getByteTimeDomainData(buffer);
	let sumSquares = 0;
	for (let i = 0; i < buffer.length; i++) {
		const normalized = (buffer[i] - 128) / 128;
		sumSquares += normalized * normalized;
	}
	const rms = Math.sqrt(sumSquares / buffer.length);
	return Math.min(100, Math.round(rms * 260));
}
function clamp(val, min, max) {
	return Math.max(min, Math.min(max, val));
}
function useAudioSystem(options) {
	const { mode, initialMicGain = 80, initialEchoLevel = 35, initialSpeakerVolume = 75 } = options;
	const storageKey = `lunea_dsp_${mode}_v1`;
	const [micStatus, setMicStatus] = (0, import_react.useState)("idle");
	const [micError, setMicError] = (0, import_react.useState)(null);
	const [micLevel, setMicLevel] = (0, import_react.useState)(0);
	const [micGain, setMicGainState] = (0, import_react.useState)(initialMicGain);
	const [micMonitorEnabled, setMicMonitorEnabledState] = (0, import_react.useState)(false);
	const [speakerEnabled, setSpeakerEnabledState] = (0, import_react.useState)(true);
	const [speakerVolume, setSpeakerVolumeState] = (0, import_react.useState)(initialSpeakerVolume);
	const [speakerLevel, setSpeakerLevel] = (0, import_react.useState)(0);
	const [echoLevel, setEchoLevelState] = (0, import_react.useState)(initialEchoLevel);
	const [audioContextState, setAudioContextState] = (0, import_react.useState)("uninitialized");
	const [isLoopPlaying, setIsLoopPlaying] = (0, import_react.useState)(false);
	const [lastTestPlayedAt, setLastTestPlayedAt] = (0, import_react.useState)(null);
	const [pitchEngineReady, setPitchEngineReady] = (0, import_react.useState)(false);
	const [dsp, setDspState] = (0, import_react.useState)(() => {
		const defaults = getDefaultDspSettings(mode);
		if (typeof window === "undefined") return defaults;
		try {
			const raw = window.localStorage.getItem(storageKey);
			if (!raw) return defaults;
			const parsed = JSON.parse(raw);
			return {
				...defaults,
				...parsed
			};
		} catch {
			return defaults;
		}
	});
	const [voiceTestState, setVoiceTestState] = (0, import_react.useState)("idle");
	const [voiceTestDurationSec, setVoiceTestDurationSec] = (0, import_react.useState)(0);
	const [voiceTestUrl, setVoiceTestUrl] = (0, import_react.useState)(null);
	const [voiceTestError, setVoiceTestError] = (0, import_react.useState)(null);
	const ctxRef = (0, import_react.useRef)(null);
	const workletLoadedRef = (0, import_react.useRef)(false);
	const workletLoadingPromiseRef = (0, import_react.useRef)(null);
	const masterGainRef = (0, import_react.useRef)(null);
	const musicBusGainRef = (0, import_react.useRef)(null);
	const masterLimiterRef = (0, import_react.useRef)(null);
	const masterAnalyserRef = (0, import_react.useRef)(null);
	const micStreamRef = (0, import_react.useRef)(null);
	const micSourceRef = (0, import_react.useRef)(null);
	const highPassNodeRef = (0, import_react.useRef)(null);
	const deEsserNodeRef = (0, import_react.useRef)(null);
	const voiceFilterBandRef = (0, import_react.useRef)(null);
	const voiceFilterToneRef = (0, import_react.useRef)(null);
	const voiceDriveNodeRef = (0, import_react.useRef)(null);
	const eqLowNodeRef = (0, import_react.useRef)(null);
	const eqMidNodeRef = (0, import_react.useRef)(null);
	const eqHighNodeRef = (0, import_react.useRef)(null);
	const pitchNodeRef = (0, import_react.useRef)(null);
	const formantNodeRef = (0, import_react.useRef)(null);
	const robotModGainRef = (0, import_react.useRef)(null);
	const robotOscRef = (0, import_react.useRef)(null);
	const robotDepthRef = (0, import_react.useRef)(null);
	const compressorNodeRef = (0, import_react.useRef)(null);
	const micGainNodeRef = (0, import_react.useRef)(null);
	const micAnalyserRef = (0, import_react.useRef)(null);
	const micDestRef = (0, import_react.useRef)(null);
	const processedDryGainRef = (0, import_react.useRef)(null);
	const monitorDryGainRef = (0, import_react.useRef)(null);
	const reverbConvolverRef = (0, import_react.useRef)(null);
	const reverbMonitorGainRef = (0, import_react.useRef)(null);
	const reverbDestGainRef = (0, import_react.useRef)(null);
	const echoDelayRef = (0, import_react.useRef)(null);
	const echoFeedbackRef = (0, import_react.useRef)(null);
	const echoMonitorGainRef = (0, import_react.useRef)(null);
	const echoDestGainRef = (0, import_react.useRef)(null);
	const voiceRecorderRef = (0, import_react.useRef)(null);
	const voiceChunksRef = (0, import_react.useRef)([]);
	const voiceRecordTimerRef = (0, import_react.useRef)(null);
	const voiceTestAudioRef = (0, import_react.useRef)(null);
	const voiceTestUrlRef = (0, import_react.useRef)(null);
	const loopIntervalRef = (0, import_react.useRef)(null);
	const loopStepRef = (0, import_react.useRef)(0);
	const meterRafRef = (0, import_react.useRef)(null);
	const speakerEnabledRef = (0, import_react.useRef)(speakerEnabled);
	const speakerVolumeRef = (0, import_react.useRef)(speakerVolume);
	const micGainRef = (0, import_react.useRef)(micGain);
	const echoLevelRef = (0, import_react.useRef)(echoLevel);
	const micMonitorRef = (0, import_react.useRef)(micMonitorEnabled);
	const micStatusRef = (0, import_react.useRef)(micStatus);
	const dspRef = (0, import_react.useRef)(dsp);
	speakerEnabledRef.current = speakerEnabled;
	speakerVolumeRef.current = speakerVolume;
	micGainRef.current = micGain;
	echoLevelRef.current = echoLevel;
	micMonitorRef.current = micMonitorEnabled;
	micStatusRef.current = micStatus;
	dspRef.current = dsp;
	const syncGainNodes = (0, import_react.useCallback)(() => {
		const ctx = ctxRef.current;
		if (!ctx) return;
		const now = ctx.currentTime;
		const curDsp = dspRef.current;
		if (masterGainRef.current) {
			const targetMaster = speakerEnabledRef.current ? clamp(speakerVolumeRef.current / 100, 0, 1) * .92 : 0;
			masterGainRef.current.gain.setTargetAtTime(targetMaster, now, .03);
		}
		if (musicBusGainRef.current) {
			const targetMusic = clamp(curDsp.musicLevel / 100, 0, 1);
			musicBusGainRef.current.gain.setTargetAtTime(targetMusic, now, .03);
		}
		if (micGainNodeRef.current) {
			const targetMic = micStatusRef.current === "active" ? clamp(micGainRef.current / 100 * 1.45, 0, 1.7) : 0;
			micGainNodeRef.current.gain.setTargetAtTime(targetMic, now, .025);
		}
		if (highPassNodeRef.current) {
			highPassNodeRef.current.type = "highpass";
			highPassNodeRef.current.frequency.setTargetAtTime(clamp(curDsp.highPassHz, 20, 400), now, .025);
		}
		if (deEsserNodeRef.current) {
			deEsserNodeRef.current.type = "peaking";
			deEsserNodeRef.current.frequency.setTargetAtTime(6500, now, .025);
			deEsserNodeRef.current.Q.setTargetAtTime(2.6, now, .025);
			deEsserNodeRef.current.gain.setTargetAtTime(-(clamp(curDsp.deEsserAmount, 0, 100) / 100) * 9.5, now, .025);
		}
		if (voiceFilterBandRef.current && voiceFilterToneRef.current && voiceDriveNodeRef.current) {
			const band = voiceFilterBandRef.current;
			const tone = voiceFilterToneRef.current;
			const drive = voiceDriveNodeRef.current;
			switch (curDsp.voiceFilterPreset) {
				case "studio-clear":
					band.type = "peaking";
					band.frequency.setTargetAtTime(2800, now, .025);
					band.Q.setTargetAtTime(.9, now, .025);
					band.gain.setTargetAtTime(2.5, now, .025);
					tone.type = "highshelf";
					tone.frequency.setTargetAtTime(7500, now, .025);
					tone.gain.setTargetAtTime(2, now, .025);
					drive.curve = createSoftClipCurve(0);
					break;
				case "warm-radio":
					band.type = "lowshelf";
					band.frequency.setTargetAtTime(220, now, .025);
					band.gain.setTargetAtTime(4.5, now, .025);
					tone.type = "lowpass";
					tone.frequency.setTargetAtTime(5200, now, .025);
					tone.Q.setTargetAtTime(.7, now, .025);
					drive.curve = createSoftClipCurve(.08);
					break;
				case "telephone-lofi":
					band.type = "bandpass";
					band.frequency.setTargetAtTime(1450, now, .025);
					band.Q.setTargetAtTime(1.4, now, .025);
					tone.type = "peaking";
					tone.frequency.setTargetAtTime(1800, now, .025);
					tone.Q.setTargetAtTime(1, now, .025);
					tone.gain.setTargetAtTime(4, now, .025);
					drive.curve = createSoftClipCurve(.32);
					break;
				case "megaphone-stage":
					band.type = "bandpass";
					band.frequency.setTargetAtTime(1750, now, .025);
					band.Q.setTargetAtTime(1.85, now, .025);
					tone.type = "peaking";
					tone.frequency.setTargetAtTime(2300, now, .025);
					tone.Q.setTargetAtTime(1.2, now, .025);
					tone.gain.setTargetAtTime(5.5, now, .025);
					drive.curve = createSoftClipCurve(.45);
					break;
				case "whisper-soft":
					band.type = "highshelf";
					band.frequency.setTargetAtTime(4200, now, .025);
					band.gain.setTargetAtTime(3.5, now, .025);
					tone.type = "peaking";
					tone.frequency.setTargetAtTime(320, now, .025);
					tone.Q.setTargetAtTime(1.1, now, .025);
					tone.gain.setTargetAtTime(-2.5, now, .025);
					drive.curve = createSoftClipCurve(0);
					break;
				default:
					band.type = "peaking";
					band.frequency.setTargetAtTime(1e3, now, .025);
					band.gain.setTargetAtTime(0, now, .025);
					tone.type = "peaking";
					tone.frequency.setTargetAtTime(3e3, now, .025);
					tone.gain.setTargetAtTime(0, now, .025);
					drive.curve = createSoftClipCurve(0);
			}
		}
		if (eqLowNodeRef.current) eqLowNodeRef.current.gain.setTargetAtTime(clamp(curDsp.eqLowDb, -12, 12), now, .025);
		if (eqMidNodeRef.current) eqMidNodeRef.current.gain.setTargetAtTime(clamp(curDsp.eqMidDb, -12, 12), now, .025);
		if (eqHighNodeRef.current) eqHighNodeRef.current.gain.setTargetAtTime(clamp(curDsp.eqHighDb, -12, 12), now, .025);
		if (pitchNodeRef.current && "parameters" in pitchNodeRef.current) {
			const semiParam = pitchNodeRef.current.parameters.get("semitones");
			if (semiParam) semiParam.setTargetAtTime(clamp(curDsp.pitchSemitones, -12, 12), now, .025);
		}
		if (formantNodeRef.current) {
			const fb = clamp(curDsp.formantBrightness, -100, 100);
			if (fb >= 0) {
				formantNodeRef.current.type = "highshelf";
				formantNodeRef.current.frequency.setTargetAtTime(2200, now, .025);
				formantNodeRef.current.gain.setTargetAtTime(fb / 100 * 9, now, .025);
			} else {
				formantNodeRef.current.type = "lowshelf";
				formantNodeRef.current.frequency.setTargetAtTime(420, now, .025);
				formantNodeRef.current.gain.setTargetAtTime(Math.abs(fb) / 100 * 8, now, .025);
			}
		}
		if (robotOscRef.current && robotDepthRef.current && robotModGainRef.current) {
			if (curDsp.robotModHz > 0) {
				robotOscRef.current.frequency.setTargetAtTime(clamp(curDsp.robotModHz, 12, 140), now, .02);
				robotDepthRef.current.gain.setTargetAtTime(.44, now, .02);
				robotModGainRef.current.gain.setTargetAtTime(.56, now, .02);
			} else {
				robotDepthRef.current.gain.setTargetAtTime(0, now, .02);
				robotModGainRef.current.gain.setTargetAtTime(1, now, .02);
			}
		}
		if (compressorNodeRef.current) {
			const comp = compressorNodeRef.current;
			if (curDsp.compressorEnabled && curDsp.compressorAmount > 0) {
				const amt = clamp(curDsp.compressorAmount, 0, 100) / 100;
				comp.threshold.setTargetAtTime(-12 - amt * 22, now, .03);
				comp.ratio.setTargetAtTime(2 + amt * 7, now, .03);
				comp.knee.setTargetAtTime(18, now, .03);
				comp.attack.setTargetAtTime(.004, now, .03);
				comp.release.setTargetAtTime(.18, now, .03);
			} else {
				comp.threshold.setTargetAtTime(0, now, .03);
				comp.ratio.setTargetAtTime(1, now, .03);
			}
		}
		const monitorActive = micMonitorRef.current && micStatusRef.current === "active";
		const reverbNorm = clamp(curDsp.reverbLevel, 0, 100) / 100;
		const echoNorm = clamp(echoLevelRef.current, 0, 100) / 100;
		if (monitorDryGainRef.current) monitorDryGainRef.current.gain.setTargetAtTime(monitorActive ? .68 : 0, now, .025);
		if (processedDryGainRef.current) processedDryGainRef.current.gain.setTargetAtTime(1, now, .025);
		if (reverbDestGainRef.current) reverbDestGainRef.current.gain.setTargetAtTime(reverbNorm * .65, now, .03);
		if (reverbMonitorGainRef.current) reverbMonitorGainRef.current.gain.setTargetAtTime(monitorActive ? reverbNorm * .52 : 0, now, .03);
		if (echoFeedbackRef.current) echoFeedbackRef.current.gain.setTargetAtTime(Math.min(.55, echoNorm * .5), now, .03);
		if (echoDestGainRef.current) echoDestGainRef.current.gain.setTargetAtTime(echoNorm * .48, now, .03);
		if (echoMonitorGainRef.current) echoMonitorGainRef.current.gain.setTargetAtTime(monitorActive ? echoNorm * .45 : 0, now, .03);
		if (voiceTestAudioRef.current) voiceTestAudioRef.current.volume = speakerEnabledRef.current ? clamp(speakerVolumeRef.current / 100, 0, 1) : 0;
	}, []);
	const ensurePitchWorkletLoaded = (0, import_react.useCallback)(async (ctx) => {
		if (workletLoadedRef.current) return true;
		if (!ctx.audioWorklet) return false;
		if (workletLoadingPromiseRef.current) return workletLoadingPromiseRef.current;
		workletLoadingPromiseRef.current = (async () => {
			try {
				const blob = new Blob([PITCH_WORKLET_CODE], { type: "application/javascript" });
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
	const ensureAudioContext = (0, import_react.useCallback)(async () => {
		if (typeof window === "undefined") return null;
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtx) return null;
		let ctx = ctxRef.current;
		if (!ctx || ctx.state === "closed") {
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
			masterLimiter.attack.value = .002;
			masterLimiter.release.value = .1;
			const masterAnalyser = ctx.createAnalyser();
			masterAnalyser.fftSize = 256;
			masterAnalyser.smoothingTimeConstant = .75;
			musicBus.connect(masterGain);
			masterGain.connect(masterLimiter);
			masterLimiter.connect(masterAnalyser);
			masterAnalyser.connect(ctx.destination);
			musicBusGainRef.current = musicBus;
			masterGainRef.current = masterGain;
			masterLimiterRef.current = masterLimiter;
			masterAnalyserRef.current = masterAnalyser;
			ctx.onstatechange = () => {
				if (ctxRef.current) setAudioContextState(ctxRef.current.state);
			};
		}
		if (ctx.state === "suspended") try {
			await ctx.resume();
		} catch {}
		await ensurePitchWorkletLoaded(ctx);
		setAudioContextState(ctx.state);
		syncGainNodes();
		return ctx;
	}, [ensurePitchWorkletLoaded, syncGainNodes]);
	(0, import_react.useEffect)(() => {
		let micBuffer = null;
		let outBuffer = null;
		const tick = () => {
			if (micAnalyserRef.current && micStatusRef.current === "active") {
				if (!micBuffer || micBuffer.length !== micAnalyserRef.current.frequencyBinCount) micBuffer = new Uint8Array(new ArrayBuffer(micAnalyserRef.current.frequencyBinCount));
				setMicLevel(computeRmsLevel(micAnalyserRef.current, micBuffer));
			} else setMicLevel(0);
			if (masterAnalyserRef.current && speakerEnabledRef.current) {
				if (!outBuffer || outBuffer.length !== masterAnalyserRef.current.frequencyBinCount) outBuffer = new Uint8Array(new ArrayBuffer(masterAnalyserRef.current.frequencyBinCount));
				setSpeakerLevel(computeRmsLevel(masterAnalyserRef.current, outBuffer));
			} else setSpeakerLevel(0);
			meterRafRef.current = window.requestAnimationFrame(tick);
		};
		meterRafRef.current = window.requestAnimationFrame(tick);
		return () => {
			if (meterRafRef.current !== null) window.cancelAnimationFrame(meterRafRef.current);
		};
	}, []);
	const stopSoundLoop = (0, import_react.useCallback)(() => {
		if (loopIntervalRef.current !== null) {
			window.clearInterval(loopIntervalRef.current);
			loopIntervalRef.current = null;
		}
		setIsLoopPlaying(false);
	}, []);
	const playSoftNote = (0, import_react.useCallback)((freq, durationSec, volume = .08, type = "sine", delayOffset = 0) => {
		const ctx = ctxRef.current;
		const bus = musicBusGainRef.current || masterGainRef.current;
		if (!ctx || !bus || ctx.state !== "running") return;
		const startAt = ctx.currentTime + delayOffset;
		const osc = ctx.createOscillator();
		const filter = ctx.createBiquadFilter();
		const env = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, startAt);
		filter.type = "lowpass";
		filter.frequency.setValueAtTime(1400, startAt);
		env.gain.setValueAtTime(1e-4, startAt);
		env.gain.linearRampToValueAtTime(volume, startAt + Math.min(.18, durationSec * .25));
		env.gain.exponentialRampToValueAtTime(1e-4, startAt + durationSec);
		osc.connect(filter);
		filter.connect(env);
		env.connect(bus);
		osc.start(startAt);
		osc.stop(startAt + durationSec + .04);
	}, []);
	const playSoundStep = (0, import_react.useCallback)(() => {
		const step = loopStepRef.current;
		loopStepRef.current += 1;
		if (mode === "karaoke") {
			const chords = [
				[
					261.63,
					329.63,
					392,
					493.88
				],
				[
					220,
					261.63,
					329.63,
					392
				],
				[
					174.61,
					220,
					261.63,
					329.63
				],
				[
					196,
					246.94,
					293.66,
					329.63
				]
			];
			const chord = chords[step % chords.length];
			chord.forEach((f, idx) => {
				playSoftNote(f, 2.5, .048, idx === 0 ? "triangle" : "sine", idx * .06);
			});
			const bell = chord[(step + 2) % chord.length] * 2;
			playSoftNote(bell, 1.1, .032, "sine", .85);
		} else {
			const pads = [
				[
					196,
					246.94,
					293.66
				],
				[
					174.61,
					220,
					261.63
				],
				[
					164.81,
					196,
					246.94
				],
				[
					146.83,
					220,
					261.63
				]
			];
			pads[step % pads.length].forEach((f, idx) => {
				playSoftNote(f, 3.3, .038, "sine", idx * .12);
			});
		}
	}, [mode, playSoftNote]);
	const setPlaybackActive = (0, import_react.useCallback)(async (active) => {
		if (!active) {
			stopSoundLoop();
			return;
		}
		if (!await ensureAudioContext()) return;
		if (loopIntervalRef.current !== null) return;
		setIsLoopPlaying(true);
		playSoundStep();
		const intervalMs = mode === "karaoke" ? 2400 : 3200;
		loopIntervalRef.current = window.setInterval(() => {
			playSoundStep();
		}, intervalMs);
	}, [
		ensureAudioContext,
		mode,
		playSoundStep,
		stopSoundLoop
	]);
	const playTestSound = (0, import_react.useCallback)(async () => {
		if (!await ensureAudioContext()) return;
		if (!speakerEnabledRef.current) {
			setSpeakerEnabledState(true);
			speakerEnabledRef.current = true;
			syncGainNodes();
		}
		[
			523.25,
			659.25,
			783.99,
			1046.5
		].forEach((freq, idx) => {
			playSoftNote(freq, .45, .11, "sine", idx * .11);
		});
		setLastTestPlayedAt(Date.now());
	}, [
		ensureAudioContext,
		playSoftNote,
		syncGainNodes
	]);
	const cleanupMicNodes = (0, import_react.useCallback)(() => {
		try {
			robotOscRef.current?.stop();
		} catch {}
		const nodes = [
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
			echoDestGainRef.current
		];
		for (const node of nodes) try {
			node?.disconnect();
		} catch {}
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
	const disableMic = (0, import_react.useCallback)(() => {
		if (voiceRecordTimerRef.current !== null) {
			window.clearInterval(voiceRecordTimerRef.current);
			voiceRecordTimerRef.current = null;
		}
		if (voiceRecorderRef.current && voiceRecorderRef.current.state !== "inactive") try {
			voiceRecorderRef.current.stop();
		} catch {}
		cleanupMicNodes();
		setMicStatus("idle");
		micStatusRef.current = "idle";
		setMicLevel(0);
		setMicError(null);
	}, [cleanupMicNodes]);
	const enableMic = (0, import_react.useCallback)(async () => {
		if (micStreamRef.current && (micStatusRef.current === "active" || micStatusRef.current === "muted")) {
			micStreamRef.current.getAudioTracks().forEach((t) => {
				t.enabled = true;
			});
			setMicStatus("active");
			micStatusRef.current = "active";
			setMicError(null);
			syncGainNodes();
			return micStreamRef.current;
		}
		if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
			setMicStatus("unavailable");
			micStatusRef.current = "unavailable";
			setMicError("Browser atau perangkat tidak mendukung akses mikrofon.");
			return null;
		}
		setMicStatus("requesting");
		micStatusRef.current = "requesting";
		setMicError(null);
		try {
			const ctx = await ensureAudioContext();
			const stream = await navigator.mediaDevices.getUserMedia({ audio: {
				echoCancellation: true,
				noiseSuppression: true,
				autoGainControl: true
			} });
			cleanupMicNodes();
			micStreamRef.current = stream;
			if (ctx && masterGainRef.current) {
				const source = ctx.createMediaStreamSource(stream);
				const highPass = ctx.createBiquadFilter();
				highPass.type = "highpass";
				const deEsser = ctx.createBiquadFilter();
				deEsser.type = "peaking";
				const voiceFilterBand = ctx.createBiquadFilter();
				const voiceFilterTone = ctx.createBiquadFilter();
				const voiceDrive = ctx.createWaveShaper();
				voiceDrive.oversample = "2x";
				const eqLow = ctx.createBiquadFilter();
				eqLow.type = "lowshelf";
				eqLow.frequency.value = 120;
				const eqMid = ctx.createBiquadFilter();
				eqMid.type = "peaking";
				eqMid.frequency.value = 1200;
				eqMid.Q.value = 1;
				const eqHigh = ctx.createBiquadFilter();
				eqHigh.type = "highshelf";
				eqHigh.frequency.value = 4800;
				let pitchNode;
				if (workletLoadedRef.current) try {
					pitchNode = new AudioWorkletNode(ctx, PITCH_WORKLET_NAME, {
						numberOfInputs: 1,
						numberOfOutputs: 1,
						outputChannelCount: [2]
					});
				} catch {
					pitchNode = ctx.createGain();
				}
				else pitchNode = ctx.createGain();
				const formant = ctx.createBiquadFilter();
				formant.type = "highshelf";
				const robotModGain = ctx.createGain();
				robotModGain.gain.value = 1;
				const robotOsc = ctx.createOscillator();
				robotOsc.type = "sawtooth";
				robotOsc.frequency.value = 55;
				const robotDepth = ctx.createGain();
				robotDepth.gain.value = 0;
				robotOsc.connect(robotDepth);
				robotDepth.connect(robotModGain.gain);
				robotOsc.start();
				const compressor = ctx.createDynamicsCompressor();
				const micGainNode = ctx.createGain();
				const micAnalyser = ctx.createAnalyser();
				micAnalyser.fftSize = 256;
				micAnalyser.smoothingTimeConstant = .65;
				const processedDest = ctx.createMediaStreamDestination();
				const processedDryGain = ctx.createGain();
				const monitorDry = ctx.createGain();
				const reverbConvolver = ctx.createConvolver();
				reverbConvolver.buffer = createStudioImpulseBuffer(ctx);
				const reverbMonitorGain = ctx.createGain();
				const reverbDestGain = ctx.createGain();
				const delay = ctx.createDelay(1);
				delay.delayTime.value = .22;
				const feedback = ctx.createGain();
				const echoMonitorGain = ctx.createGain();
				const echoDestGain = ctx.createGain();
				source.connect(highPass).connect(deEsser).connect(voiceFilterBand).connect(voiceFilterTone).connect(voiceDrive).connect(eqLow).connect(eqMid).connect(eqHigh).connect(pitchNode).connect(formant).connect(robotModGain).connect(compressor).connect(micGainNode);
				micGainNode.connect(micAnalyser);
				micGainNode.connect(processedDryGain);
				processedDryGain.connect(processedDest);
				micGainNode.connect(monitorDry);
				monitorDry.connect(masterGainRef.current);
				micGainNode.connect(reverbConvolver);
				reverbConvolver.connect(reverbDestGain);
				reverbDestGain.connect(processedDest);
				reverbConvolver.connect(reverbMonitorGain);
				reverbMonitorGain.connect(masterGainRef.current);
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
			setMicStatus("active");
			micStatusRef.current = "active";
			syncGainNodes();
			return stream;
		} catch (err) {
			const domName = err instanceof DOMException ? err.name : "";
			if (domName === "NotAllowedError" || domName === "PermissionDeniedError" || domName === "SecurityError") {
				setMicStatus("denied");
				micStatusRef.current = "denied";
				setMicError("Izin mikrofon ditolak browser. Izinkan akses mikrofon di ikon gembok/alamat browser.");
			} else if (domName === "NotFoundError" || domName === "DevicesNotFoundError") {
				setMicStatus("unavailable");
				micStatusRef.current = "unavailable";
				setMicError("Perangkat mikrofon tidak ditemukan pada perangkat ini.");
			} else {
				setMicStatus("unavailable");
				micStatusRef.current = "unavailable";
				setMicError("Tidak dapat mengakses mikrofon saat ini.");
			}
			return null;
		}
	}, [
		cleanupMicNodes,
		disableMic,
		ensureAudioContext,
		syncGainNodes
	]);
	const toggleMicMute = (0, import_react.useCallback)(() => {
		if (!micStreamRef.current) return;
		if (micStatusRef.current === "active") {
			micStreamRef.current.getAudioTracks().forEach((t) => {
				t.enabled = false;
			});
			setMicStatus("muted");
			micStatusRef.current = "muted";
			setMicLevel(0);
		} else if (micStatusRef.current === "muted") {
			micStreamRef.current.getAudioTracks().forEach((t) => {
				t.enabled = true;
			});
			setMicStatus("active");
			micStatusRef.current = "active";
		}
		syncGainNodes();
	}, [syncGainNodes]);
	const toggleMic = (0, import_react.useCallback)(async () => {
		if (micStatusRef.current === "active" || micStatusRef.current === "muted") disableMic();
		else await enableMic();
	}, [disableMic, enableMic]);
	const getCaptureStream = (0, import_react.useCallback)(async () => {
		const rawStream = await enableMic();
		if (!rawStream) return null;
		return micDestRef.current?.stream || rawStream;
	}, [enableMic]);
	const setMicGain = (0, import_react.useCallback)((val) => {
		const clamped = clamp(val, 0, 100);
		setMicGainState(clamped);
		micGainRef.current = clamped;
		syncGainNodes();
	}, [syncGainNodes]);
	const setMicMonitorEnabled = (0, import_react.useCallback)((enabled) => {
		setMicMonitorEnabledState(enabled);
		micMonitorRef.current = enabled;
		ensureAudioContext().then(() => syncGainNodes());
	}, [ensureAudioContext, syncGainNodes]);
	const setSpeakerEnabled = (0, import_react.useCallback)((enabled) => {
		setSpeakerEnabledState(enabled);
		speakerEnabledRef.current = enabled;
		ensureAudioContext().then(() => syncGainNodes());
	}, [ensureAudioContext, syncGainNodes]);
	const toggleSpeaker = (0, import_react.useCallback)(() => {
		setSpeakerEnabled(!speakerEnabledRef.current);
	}, [setSpeakerEnabled]);
	const setSpeakerVolume = (0, import_react.useCallback)((val) => {
		const clamped = clamp(val, 0, 100);
		setSpeakerVolumeState(clamped);
		speakerVolumeRef.current = clamped;
		if (clamped > 0 && !speakerEnabledRef.current) {
			setSpeakerEnabledState(true);
			speakerEnabledRef.current = true;
		}
		syncGainNodes();
	}, [syncGainNodes]);
	const setEchoLevel = (0, import_react.useCallback)((val) => {
		const clamped = clamp(val, 0, 100);
		setEchoLevelState(clamped);
		echoLevelRef.current = clamped;
		syncGainNodes();
	}, [syncGainNodes]);
	const persistDsp = (0, import_react.useCallback)((next) => {
		dspRef.current = next;
		setDspState(next);
		syncGainNodes();
		if (typeof window !== "undefined") try {
			window.localStorage.setItem(storageKey, JSON.stringify(next));
		} catch {}
	}, [storageKey, syncGainNodes]);
	const updateDsp = (0, import_react.useCallback)((patch) => {
		const prev = dspRef.current;
		const next = {
			...prev,
			...patch,
			eqLowDb: patch.eqLowDb !== void 0 ? clamp(patch.eqLowDb, -12, 12) : prev.eqLowDb,
			eqMidDb: patch.eqMidDb !== void 0 ? clamp(patch.eqMidDb, -12, 12) : prev.eqMidDb,
			eqHighDb: patch.eqHighDb !== void 0 ? clamp(patch.eqHighDb, -12, 12) : prev.eqHighDb,
			compressorAmount: patch.compressorAmount !== void 0 ? clamp(patch.compressorAmount, 0, 100) : prev.compressorAmount,
			reverbLevel: patch.reverbLevel !== void 0 ? clamp(patch.reverbLevel, 0, 100) : prev.reverbLevel,
			musicLevel: patch.musicLevel !== void 0 ? clamp(patch.musicLevel, 0, 100) : prev.musicLevel,
			deEsserAmount: patch.deEsserAmount !== void 0 ? clamp(patch.deEsserAmount, 0, 100) : prev.deEsserAmount,
			pitchSemitones: patch.pitchSemitones !== void 0 ? clamp(patch.pitchSemitones, -12, 12) : prev.pitchSemitones,
			formantBrightness: patch.formantBrightness !== void 0 ? clamp(patch.formantBrightness, -100, 100) : prev.formantBrightness,
			robotModHz: patch.robotModHz !== void 0 ? clamp(patch.robotModHz, 0, 120) : prev.robotModHz
		};
		persistDsp(next);
	}, [persistDsp]);
	const applyMixerScene = (0, import_react.useCallback)((scene) => {
		const prev = dspRef.current;
		let patch;
		switch (scene) {
			case "warm-broadcast":
				patch = {
					mixerScene: "warm-broadcast",
					eqLowDb: 4,
					eqMidDb: 1,
					eqHighDb: 3,
					compressorEnabled: true,
					compressorAmount: 65,
					reverbLevel: 12
				};
				setEchoLevel(15);
				break;
			case "karaoke-concert":
				patch = {
					mixerScene: "karaoke-concert",
					eqLowDb: 3,
					eqMidDb: -1,
					eqHighDb: 5,
					compressorEnabled: true,
					compressorAmount: 55,
					reverbLevel: 55
				};
				setEchoLevel(42);
				break;
			case "crisp-podcast":
				patch = {
					mixerScene: "crisp-podcast",
					eqLowDb: -2,
					eqMidDb: 3,
					eqHighDb: 4,
					compressorEnabled: true,
					compressorAmount: 75,
					reverbLevel: 8
				};
				setEchoLevel(10);
				break;
			default:
				patch = {
					mixerScene: "natural",
					eqLowDb: 0,
					eqMidDb: 0,
					eqHighDb: 0,
					compressorEnabled: false,
					compressorAmount: 20,
					reverbLevel: 8
				};
				setEchoLevel(10);
		}
		persistDsp({
			...prev,
			...patch
		});
	}, [persistDsp, setEchoLevel]);
	const applyVoiceFilterPreset = (0, import_react.useCallback)((preset) => {
		const prev = dspRef.current;
		let highPassHz = prev.highPassHz;
		let deEsserAmount = prev.deEsserAmount;
		if (preset === "bypass") {
			highPassHz = 20;
			deEsserAmount = 0;
		} else if (preset === "studio-clear") {
			highPassHz = 80;
			deEsserAmount = 35;
		} else if (preset === "warm-radio") {
			highPassHz = 100;
			deEsserAmount = 40;
		} else if (preset === "telephone-lofi" || preset === "megaphone-stage") {
			highPassHz = 180;
			deEsserAmount = 20;
		} else if (preset === "whisper-soft") {
			highPassHz = 120;
			deEsserAmount = 55;
		}
		persistDsp({
			...prev,
			voiceFilterPreset: preset,
			highPassHz,
			deEsserAmount
		});
	}, [persistDsp]);
	const applyVoiceChangerPreset = (0, import_react.useCallback)((preset) => {
		const prev = dspRef.current;
		let patch;
		switch (preset) {
			case "deep-baritone":
				patch = {
					voiceChangerPreset: "deep-baritone",
					pitchSemitones: -4,
					formantBrightness: -55,
					robotModHz: 0
				};
				break;
			case "bright-anime":
				patch = {
					voiceChangerPreset: "bright-anime",
					pitchSemitones: 5,
					formantBrightness: 55,
					robotModHz: 0
				};
				break;
			case "chipmunk":
				patch = {
					voiceChangerPreset: "chipmunk",
					pitchSemitones: 9,
					formantBrightness: 80,
					robotModHz: 0
				};
				break;
			case "robot":
				patch = {
					voiceChangerPreset: "robot",
					pitchSemitones: -1,
					formantBrightness: 25,
					robotModHz: 58
				};
				break;
			case "echo-ghost":
				patch = {
					voiceChangerPreset: "echo-ghost",
					pitchSemitones: -2,
					formantBrightness: -25,
					robotModHz: 0,
					reverbLevel: Math.max(prev.reverbLevel, 72)
				};
				setEchoLevel(Math.max(echoLevelRef.current, 58));
				break;
			case "radio-retro":
				patch = {
					voiceChangerPreset: "radio-retro",
					pitchSemitones: 1,
					formantBrightness: 10,
					robotModHz: 0,
					voiceFilterPreset: "telephone-lofi",
					highPassHz: 180
				};
				break;
			case "custom":
				patch = { voiceChangerPreset: "custom" };
				break;
			default: patch = {
				voiceChangerPreset: "normal",
				pitchSemitones: 0,
				formantBrightness: 0,
				robotModHz: 0
			};
		}
		persistDsp({
			...prev,
			...patch
		});
	}, [persistDsp, setEchoLevel]);
	const resetDsp = (0, import_react.useCallback)(() => {
		const defaults = getDefaultDspSettings(mode);
		setMicGain(initialMicGain);
		setEchoLevel(initialEchoLevel);
		persistDsp(defaults);
	}, [
		initialEchoLevel,
		initialMicGain,
		mode,
		persistDsp,
		setEchoLevel,
		setMicGain
	]);
	const stopVoiceTestRecording = (0, import_react.useCallback)(() => {
		if (voiceRecordTimerRef.current !== null) {
			window.clearInterval(voiceRecordTimerRef.current);
			voiceRecordTimerRef.current = null;
		}
		const recorder = voiceRecorderRef.current;
		if (recorder && recorder.state !== "inactive") try {
			recorder.stop();
		} catch {}
	}, []);
	const clearVoiceTest = (0, import_react.useCallback)(() => {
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
		setVoiceTestState("idle");
	}, [stopVoiceTestRecording]);
	const startVoiceTestRecording = (0, import_react.useCallback)(async () => {
		setVoiceTestError(null);
		if (voiceTestAudioRef.current) {
			voiceTestAudioRef.current.pause();
			voiceTestAudioRef.current.currentTime = 0;
			voiceTestAudioRef.current = null;
		}
		if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
			setVoiceTestError("Browser ini belum mendukung perekaman uji suara. Gunakan tombol Pantau Suara Mic untuk mendengar langsung.");
			return;
		}
		const stream = await getCaptureStream();
		if (!stream) {
			setVoiceTestError("Aktifkan izin mikrofon terlebih dahulu untuk merekam uji suara.");
			return;
		}
		if (voiceTestUrlRef.current) {
			URL.revokeObjectURL(voiceTestUrlRef.current);
			voiceTestUrlRef.current = null;
			setVoiceTestUrl(null);
		}
		voiceChunksRef.current = [];
		setVoiceTestDurationSec(0);
		const supportedType = typeof MediaRecorder.isTypeSupported === "function" ? [
			"audio/webm;codecs=opus",
			"audio/webm",
			"audio/mp4",
			"audio/ogg;codecs=opus"
		].find((type) => MediaRecorder.isTypeSupported(type)) : void 0;
		let recorder;
		try {
			recorder = supportedType ? new MediaRecorder(stream, { mimeType: supportedType }) : new MediaRecorder(stream);
		} catch {
			try {
				recorder = new MediaRecorder(stream);
			} catch {
				setVoiceTestError("Gagal memulai perekam suara di browser ini.");
				return;
			}
		}
		voiceRecorderRef.current = recorder;
		recorder.ondataavailable = (event) => {
			if (event.data && event.data.size > 0) voiceChunksRef.current.push(event.data);
		};
		recorder.onstop = () => {
			if (voiceRecordTimerRef.current !== null) {
				window.clearInterval(voiceRecordTimerRef.current);
				voiceRecordTimerRef.current = null;
			}
			const chunks = voiceChunksRef.current;
			if (chunks.length === 0) {
				setVoiceTestError("Suara tidak terekam. Pastikan mic tidak dimute dan coba lagi.");
				setVoiceTestState("idle");
				return;
			}
			const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
			const nextUrl = URL.createObjectURL(blob);
			if (voiceTestUrlRef.current) URL.revokeObjectURL(voiceTestUrlRef.current);
			voiceTestUrlRef.current = nextUrl;
			setVoiceTestUrl(nextUrl);
			setVoiceTestState("ready");
		};
		recorder.onerror = () => {
			if (voiceRecordTimerRef.current !== null) {
				window.clearInterval(voiceRecordTimerRef.current);
				voiceRecordTimerRef.current = null;
			}
			setVoiceTestError("Terjadi kendala saat merekam suara uji coba.");
			setVoiceTestState("idle");
		};
		recorder.start(200);
		setVoiceTestState("recording");
		let sec = 0;
		voiceRecordTimerRef.current = window.setInterval(() => {
			sec += 1;
			setVoiceTestDurationSec(sec);
			if (sec >= 10) stopVoiceTestRecording();
		}, 1e3);
	}, [getCaptureStream, stopVoiceTestRecording]);
	const toggleVoiceTestPlayback = (0, import_react.useCallback)(async () => {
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
			setVoiceTestState("ready");
			return;
		}
		const audioEl = voiceTestAudioRef.current || new Audio(voiceTestUrlRef.current);
		if (audioEl.src !== voiceTestUrlRef.current) audioEl.src = voiceTestUrlRef.current;
		audioEl.volume = speakerEnabledRef.current ? clamp(speakerVolumeRef.current / 100, 0, 1) : 0;
		audioEl.onended = () => {
			setVoiceTestState("ready");
		};
		audioEl.onerror = () => {
			setVoiceTestError("Tidak dapat memutar ulang rekaman suara di browser ini.");
			setVoiceTestState("ready");
		};
		voiceTestAudioRef.current = audioEl;
		try {
			audioEl.currentTime = 0;
			await audioEl.play();
			setVoiceTestState("playing");
		} catch {
			setVoiceTestError("Klik Putar lagi untuk mendengarkan rekaman suara Anda.");
			setVoiceTestState("ready");
		}
	}, [syncGainNodes]);
	(0, import_react.useEffect)(() => {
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
			if (ctxRef.current && ctxRef.current.state !== "closed") ctxRef.current.close().catch(() => void 0);
		};
	}, [
		cleanupMicNodes,
		stopSoundLoop,
		stopVoiceTestRecording
	]);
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
		getCaptureStream
	};
}
export { CompactAudioStatusBar as i, DigitalSoundMixerPanel as n, AudioSoundSystemPanel as r, useAudioSystem as t };
