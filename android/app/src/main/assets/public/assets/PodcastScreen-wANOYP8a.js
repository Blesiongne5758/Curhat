import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { _ as getPodcastImage, a as AvatarBadge, o as ResilientImage, p as getKaraokeImage } from "./index-RE72Vaql.js";
import { n as DigitalSoundMixerPanel, r as AudioSoundSystemPanel, t as useAudioSystem } from "./useAudioSystem-BkYe8ybF.js";
import { a as filterPlaylists, i as PlaylistSearchFilterBar, n as getYouTubeThumbnailUrl, o as getPlaylistCounts, r as parseYouTubeLink, t as getYouTubeEmbedUrl } from "./youtube-vdzLcwYH.js";
import { n as SOUNDSCAPE_PRESETS, t as CalmingSoundscapeEngine } from "./soundscapeEngine-dmsUQ5Wv.js";
// src/components/PreBroadcastSoundCheck.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function PreBroadcastSoundCheck({ audio, compact = false, title = "Uji Suara Sebelum Siaran", subtitle = "Cek kejernihan mikrofon, dengar rekaman suaramu, dan tes output audio sebelum mulai mengudara." }) {
	const micConnected = audio.micStatus === "active" || audio.micStatus === "muted";
	const isRecording = audio.voiceTestState === "recording";
	const hasRecording = Boolean(audio.voiceTestUrl);
	const isPlayingBack = audio.voiceTestState === "playing";
	const formattedSec = `00:${String(audio.voiceTestDurationSec).padStart(2, "0")}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant ${compact ? "p-gutter-md gap-gutter-sm" : "p-gutter-lg gap-gutter-md"} flex flex-col`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-start justify-between gap-gutter-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-gutter-sm min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							"aria-hidden": "true",
							children: "settings_voice"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: subtitle
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-light-primary dark:text-dark-primary mt-0.5 tabular-nums",
								children: [
									audio.micStatus === "active" ? `Mic aktif (${audio.micLevel}%)` : audio.micStatus === "muted" ? "Mic dimute" : "Mic belum aktif",
									" · ",
									audio.speakerEnabled ? `Speaker ${audio.speakerVolume}%` : "Speaker dimute",
									" · ",
									isRecording ? `Merekam ${formattedSec}` : hasRecording ? `Sampel suara siap (${audio.voiceTestDurationSec} dtk)` : "Belum ada sampel suara"
								]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Tes Input Mikrofon"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
							children: [
								"Sinyal ",
								audio.micLevel,
								"%"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden",
						role: "progressbar",
						"aria-label": "Level suara uji mikrofon pra-siaran",
						"aria-valuenow": audio.micLevel,
						"aria-valuemin": 0,
						"aria-valuemax": 100,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `h-full rounded-full transition-all duration-75 ${audio.micLevel > 78 ? "bg-warning" : audio.micStatus === "active" ? "bg-success" : "bg-light-outline-variant"}`,
							style: { width: `${audio.micLevel}%` }
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: audio.micStatus === "active" ? audio.micLevel > 6 ? "Suaramu terdengar jernih dan tertangkap dengan baik." : "Coba berbicara dekat mikrofon untuk melihat pergerakan level suara." : audio.micStatus === "muted" ? "Mikrofon sedang dimute. Klik Unmute untuk mulai mengetes suara." : "Klik Aktifkan Mic atau langsung Rekam Uji Suara untuk mengecek mikrofon."
					}),
					audio.micError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-error dark:text-dark-error",
						children: audio.micError
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-gutter-xs pt-1",
						children: [
							!micConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: audio.micStatus === "requesting",
								onClick: () => void audio.enableMic(),
								className: "min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap disabled:opacity-60",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "mic"
								}), "Aktifkan Mic"]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => audio.toggleMicMute(),
								className: `min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap ${audio.micStatus === "active" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container" : "bg-warning-container text-on-warning-container"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: audio.micStatus === "active" ? "mic_off" : "mic"
								}), audio.micStatus === "active" ? "Mute Mic" : "Unmute Mic"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									const next = !audio.micMonitorEnabled;
									if (next && !micConnected) audio.enableMic();
									audio.setMicMonitorEnabled(next);
								},
								className: `min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap border transition-colors ${audio.micMonitorEnabled ? "bg-light-primary text-light-on-primary border-light-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "headphones"
								}), audio.micMonitorEnabled ? "Monitor Suara: Aktif" : "Dengar Langsung (Monitor)"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void audio.playTestSound(),
								className: "min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "graphic_eq"
								}), "Tes Speaker"]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Rekam & Dengarkan Suaramu (Maks. 10 Detik)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Ucapkan beberapa kalimat tes lalu putar ulang agar yakin suaramu terdengar nyaman sebelum siaran."
						})] }), isRecording && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-mono-sm text-light-error tabular-nums shrink-0",
							children: [
								"Merekam ",
								formattedSec,
								" / 00:10"
							]
						})]
					}),
					audio.voiceTestError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-error dark:text-dark-error",
						children: audio.voiceTestError
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-gutter-xs pt-1",
						children: [!isRecording ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void audio.startVoiceTestRecording(),
							className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap shadow-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "fiber_manual_record"
							}), hasRecording ? "Rekam Ulang Uji Suara" : "Rekam Uji Suara"]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => audio.stopVoiceTestRecording(),
							className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-error text-light-on-error font-label text-label-md whitespace-nowrap shadow-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "stop"
								}),
								"Selesai Merekam (",
								formattedSec,
								")"
							]
						}), hasRecording && !isRecording && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void audio.toggleVoiceTestPlayback(),
							className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined material-symbols-filled text-title-md",
								"aria-hidden": "true",
								children: isPlayingBack ? "pause" : "play_arrow"
							}), isPlayingBack ? "Jeda Rekaman" : "Dengar Suara Saya"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => audio.clearVoiceTest(),
							className: "min-h-[42px] inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant font-label text-label-md whitespace-nowrap",
							children: "Hapus Sampel"
						})] })]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex flex-col gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Sensitivitas Mic"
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
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex flex-col gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Volume Dengar / Speaker"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
							children: audio.speakerEnabled ? `${audio.speakerVolume}%` : "Mute"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "range",
						min: 0,
						max: 100,
						value: audio.speakerEnabled ? audio.speakerVolume : 0,
						onChange: (e) => audio.setSpeakerVolume(Number(e.target.value)),
						className: "w-full accent-light-primary"
					})]
				})]
			})
		]
	});
}
// src/screens/PodcastScreen.tsx
var PODCAST_THEME_PRESETS = [
	"Self-Care & Ketenangan",
	"Curhat & Cerita",
	"Refleksi Malam",
	"Musik & Puisi",
	"Teman Tidur"
];
var MAX_PODCAST_GUESTS = 5;
var MAX_STAGE_SCREENS = 6;
function PodcastScreen({ user, podcasts, playlists, messages, joinRequests, onNavigate, onSelectPodcast, onToggleRemind, onCreatePodcast, onAddPlaylist, onUpdatePodcastSettings, onTogglePodcastLive, onDeletePodcast, onSendLiveMessage, onRequestJoinPodcast, onRespondJoinRequest, onCancelJoinRequest }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)(null);
	const [closingTab, setClosingTab] = (0, import_react.useState)(null);
	const [tabExpanded, setTabExpanded] = (0, import_react.useState)(false);
	const closeTabTimerRef = (0, import_react.useRef)(null);
	const openTabRafRef = (0, import_react.useRef)(null);
	const renderedTab = activeTab ?? closingTab;
	const [hasTriggeredCreateBroadcast, setHasTriggeredCreateBroadcast] = (0, import_react.useState)(false);
	const [nowPlayingId, setNowPlayingId] = (0, import_react.useState)(podcasts[0]?.id || "");
	const nowPlaying = podcasts.find((p) => p.id === nowPlayingId) || podcasts[0];
	const [isPlaying, setIsPlaying] = (0, import_react.useState)(false);
	const [elapsedSec, setElapsedSec] = (0, import_react.useState)(495);
	const [chatInput, setChatInput] = (0, import_react.useState)("");
	const [joinSubmitting, setJoinSubmitting] = (0, import_react.useState)(false);
	const [showCreateModal, setShowCreateModal] = (0, import_react.useState)(false);
	const [newTitle, setNewTitle] = (0, import_react.useState)("");
	const [newTheme, setNewTheme] = (0, import_react.useState)(PODCAST_THEME_PRESETS[0]);
	const [newImageKey, setNewImageKey] = (0, import_react.useState)("studio");
	const [newSchedule, setNewSchedule] = (0, import_react.useState)("");
	const [startLiveNow, setStartLiveNow] = (0, import_react.useState)(true);
	const [newMaxGuests, setNewMaxGuests] = (0, import_react.useState)(2);
	const [newAllowGuestRequests, setNewAllowGuestRequests] = (0, import_react.useState)(true);
	const [newInvitedGuests, setNewInvitedGuests] = (0, import_react.useState)([]);
	const [inviteDraft, setInviteDraft] = (0, import_react.useState)("");
	const [liveInviteDraft, setLiveInviteDraft] = (0, import_react.useState)("");
	const [managedRoomId, setManagedRoomId] = (0, import_react.useState)("");
	const [editRoomTitle, setEditRoomTitle] = (0, import_react.useState)("");
	const [editRoomTheme, setEditRoomTheme] = (0, import_react.useState)("");
	const [roomSettingsFeedback, setRoomSettingsFeedback] = (0, import_react.useState)("");
	const personalPlaylists = playlists.filter((p) => p.ownerId === user.uid || p.visibility === "saya");
	const availableMusicPlaylists = personalPlaylists.length > 0 ? personalPlaylists : playlists;
	const playlistCounts = (0, import_react.useMemo)(() => getPlaylistCounts(playlists), [playlists]);
	const [musicSearchQuery, setMusicSearchQuery] = (0, import_react.useState)("");
	const [musicVisibilityFilter, setMusicVisibilityFilter] = (0, import_react.useState)("all");
	const filteredPodcastPlaylists = (0, import_react.useMemo)(() => filterPlaylists(playlists, musicSearchQuery, musicVisibilityFilter), [
		playlists,
		musicSearchQuery,
		musicVisibilityFilter
	]);
	const [createPlaylistSearch, setCreatePlaylistSearch] = (0, import_react.useState)("");
	const [createPlaylistFilter, setCreatePlaylistFilter] = (0, import_react.useState)("all");
	const filteredCreatePlaylists = (0, import_react.useMemo)(() => filterPlaylists(playlists, createPlaylistSearch, createPlaylistFilter), [
		playlists,
		createPlaylistSearch,
		createPlaylistFilter
	]);
	const [newLinkedPlaylistId, setNewLinkedPlaylistId] = (0, import_react.useState)(() => availableMusicPlaylists[0]?.id || "");
	const [selectedMusicId, setSelectedMusicId] = (0, import_react.useState)(() => nowPlaying?.linkedPlaylistId || availableMusicPlaylists[0]?.id || "");
	const [isMusicPlaying, setIsMusicPlaying] = (0, import_react.useState)(false);
	const [musicVolume, setMusicVolume] = (0, import_react.useState)(45);
	const [musicMuted, setMusicMuted] = (0, import_react.useState)(false);
	const [duckMusicOnMic, setDuckMusicOnMic] = (0, import_react.useState)(true);
	const [showQuickAddMusic, setShowQuickAddMusic] = (0, import_react.useState)(false);
	const [quickMusicTitle, setQuickMusicTitle] = (0, import_react.useState)("");
	const [quickMusicYtUrl, setQuickMusicYtUrl] = (0, import_react.useState)("");
	const musicEngineRef = (0, import_react.useRef)(null);
	const musicYtIframeRef = (0, import_react.useRef)(null);
	const stageRef = (0, import_react.useRef)(null);
	const rightPanelRef = (0, import_react.useRef)(null);
	const roomWsRef = (0, import_react.useRef)(null);
	const audio = useAudioSystem({ mode: "podcast" });
	const rawLocalSpeaking = audio.micStatus === "active" && audio.micLevel > 8;
	const [localSpeaking, setLocalSpeaking] = (0, import_react.useState)(false);
	const localSpeakingHoldRef = (0, import_react.useRef)(null);
	const [remoteSpeakingMap, setRemoteSpeakingMap] = (0, import_react.useState)({});
	const [simulatedSpeakerIdx, setSimulatedSpeakerIdx] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (rawLocalSpeaking) {
			if (localSpeakingHoldRef.current !== null) {
				window.clearTimeout(localSpeakingHoldRef.current);
				localSpeakingHoldRef.current = null;
			}
			setLocalSpeaking(true);
		} else if (localSpeaking) localSpeakingHoldRef.current = window.setTimeout(() => {
			setLocalSpeaking(false);
			localSpeakingHoldRef.current = null;
		}, 380);
		return () => {
			if (localSpeakingHoldRef.current !== null) {
				window.clearTimeout(localSpeakingHoldRef.current);
				localSpeakingHoldRef.current = null;
			}
		};
	}, [rawLocalSpeaking, localSpeaking]);
	const activeMusicTrack = playlists.find((p) => p.id === selectedMusicId) || filteredPodcastPlaylists[0] || availableMusicPlaylists[0];
	const musicYtEmbedUrl = activeMusicTrack ? getYouTubeEmbedUrl(activeMusicTrack.youtubeVideoId, activeMusicTrack.youtubeUrl, typeof window !== "undefined" ? window.location.origin : void 0) : null;
	const sendMusicYouTubeCommand = (0, import_react.useCallback)((func, args = []) => {
		const win = musicYtIframeRef.current?.contentWindow;
		if (!win) return;
		win.postMessage(JSON.stringify({
			event: "command",
			func,
			args
		}), "https://www.youtube.com");
	}, []);
	const musicFaderScale = Math.max(0, Math.min(1, audio.dsp.musicLevel / 100));
	const scaledMusicVolume = Math.round(musicVolume * musicFaderScale);
	const effectiveMusicVolume = !audio.speakerEnabled || musicMuted ? 0 : duckMusicOnMic && audio.micStatus === "active" && audio.micLevel > 15 ? Math.max(8, Math.round(scaledMusicVolume * .4)) : scaledMusicVolume;
	(0, import_react.useEffect)(() => {
		if (nowPlaying?.linkedPlaylistId) setSelectedMusicId(nowPlaying.linkedPlaylistId);
		else if (availableMusicPlaylists[0]?.id && !selectedMusicId) setSelectedMusicId(availableMusicPlaylists[0].id);
	}, [nowPlaying?.id, nowPlaying?.linkedPlaylistId]);
	(0, import_react.useEffect)(() => {
		if (!isMusicPlaying || !activeMusicTrack || musicYtEmbedUrl) {
			musicEngineRef.current?.stop();
			return;
		}
		if (!musicEngineRef.current) musicEngineRef.current = new CalmingSoundscapeEngine();
		const trackIdx = Math.max(0, availableMusicPlaylists.findIndex((p) => p.id === activeMusicTrack.id));
		const preset = SOUNDSCAPE_PRESETS[trackIdx % SOUNDSCAPE_PRESETS.length];
		musicEngineRef.current.setVolume(effectiveMusicVolume);
		musicEngineRef.current.start(preset.id);
		return () => {
			musicEngineRef.current?.stop();
		};
	}, [
		isMusicPlaying,
		activeMusicTrack?.id,
		Boolean(musicYtEmbedUrl)
	]);
	(0, import_react.useEffect)(() => {
		musicEngineRef.current?.setVolume(effectiveMusicVolume);
		if (musicYtEmbedUrl) {
			sendMusicYouTubeCommand(effectiveMusicVolume === 0 ? "mute" : "unMute");
			sendMusicYouTubeCommand("setVolume", [effectiveMusicVolume]);
		}
	}, [
		effectiveMusicVolume,
		musicYtEmbedUrl,
		sendMusicYouTubeCommand
	]);
	(0, import_react.useEffect)(() => {
		if (!musicYtEmbedUrl) return;
		sendMusicYouTubeCommand(isMusicPlaying ? "playVideo" : "pauseVideo");
	}, [
		isMusicPlaying,
		musicYtEmbedUrl,
		sendMusicYouTubeCommand
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			musicEngineRef.current?.stop();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		audio.setPlaybackActive(isPlaying);
	}, [isPlaying, audio.setPlaybackActive]);
	(0, import_react.useEffect)(() => {
		if (!isPlaying) return;
		const id = window.setInterval(() => {
			setElapsedSec((prev) => prev >= 1440 ? 0 : prev + 1);
		}, 1e3);
		return () => window.clearInterval(id);
	}, [isPlaying]);
	const isOwnedRoom = (p) => p.isMine || p.hostId === user.uid;
	const siaranList = podcasts.filter((p) => !isOwnedRoom(p) && p.isLive);
	const jadwalList = podcasts.filter((p) => p.category === "Jadwal" || isOwnedRoom(p));
	const myList = podcasts.filter((p) => isOwnedRoom(p));
	const managedOwnedRoom = (nowPlaying && isOwnedRoom(nowPlaying) ? nowPlaying : myList.find((m) => m.id === managedRoomId) || myList[0]) || null;
	(0, import_react.useEffect)(() => {
		if (!managedOwnedRoom) {
			setEditRoomTitle("");
			setEditRoomTheme("");
			return;
		}
		setManagedRoomId(managedOwnedRoom.id);
		setEditRoomTitle(managedOwnedRoom.title);
		setEditRoomTheme(managedOwnedRoom.theme || managedOwnedRoom.category || "");
	}, [
		managedOwnedRoom?.id,
		managedOwnedRoom?.title,
		managedOwnedRoom?.theme
	]);
	const totalMyPendingCount = joinRequests.filter((r) => r.status === "Menunggu" && myList.some((m) => m.id === r.podcastId)).length;
	const roomMessages = nowPlaying ? messages.filter((m) => m.podcastId === nowPlaying.id) : [];
	const isRoomOwner = Boolean(nowPlaying && (nowPlaying.hostId === user.uid || nowPlaying.isMine));
	const canAccessCreatorMenus = isRoomOwner || hasTriggeredCreateBroadcast;
	(0, import_react.useEffect)(() => {
		if (canAccessCreatorMenus) return;
		if (activeTab === "siaran-saya" || activeTab === "pengaturan") {
			setActiveTab(null);
			setTabExpanded(false);
		}
		if (closingTab === "siaran-saya" || closingTab === "pengaturan") setClosingTab(null);
	}, [
		canAccessCreatorMenus,
		activeTab,
		closingTab
	]);
	const roomJoinRequests = nowPlaying ? joinRequests.filter((r) => r.podcastId === nowPlaying.id) : [];
	const maxGuestsAllowed = Math.max(0, Math.min(MAX_PODCAST_GUESTS, nowPlaying?.maxGuests ?? 3));
	const approvedGuests = roomJoinRequests.filter((r) => r.status === "Disetujui");
	const visibleStageGuests = approvedGuests.slice(0, maxGuestsAllowed);
	const pendingJoinRequests = roomJoinRequests.filter((r) => r.status === "Menunggu");
	const myJoinRequest = roomJoinRequests.find((r) => r.requesterId === user.uid);
	const allowJoinRequests = nowPlaying?.allowGuestRequests !== false;
	const isGuestSlotsFull = maxGuestsAllowed <= 0 || approvedGuests.length >= maxGuestsAllowed;
	const totalActiveScreens = Math.min(MAX_STAGE_SCREENS, 1 + visibleStageGuests.length);
	const splitGridClass = totalActiveScreens <= 1 ? "grid-cols-1" : totalActiveScreens === 2 || totalActiveScreens === 4 ? "grid-cols-2" : totalActiveScreens === 5 ? "grid-cols-2 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-3";
	const getTileSpanClass = (screenIndex) => {
		if (totalActiveScreens === 3 && screenIndex === 0) return "col-span-2 sm:col-span-1";
		if (totalActiveScreens === 5) {
			if (screenIndex === 0) return "col-span-2 sm:col-span-3";
			if (screenIndex === 1) return "col-span-1 sm:col-span-3";
			return "col-span-1 sm:col-span-2";
		}
		return "";
	};
	(0, import_react.useEffect)(() => {
		const roomId = nowPlaying?.id;
		if (!roomId || typeof window === "undefined") return;
		setRemoteSpeakingMap({});
		const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/podcast-room?podcastId=${encodeURIComponent(roomId)}&userId=${encodeURIComponent(user.uid)}`;
		let ws = null;
		try {
			ws = new WebSocket(wsUrl);
			roomWsRef.current = ws;
			ws.onopen = () => {
				ws?.send(JSON.stringify({
					type: "speaking:update",
					userId: user.uid,
					speaking: localSpeaking,
					level: audio.micLevel
				}));
			};
			ws.onmessage = (event) => {
				try {
					const msg = JSON.parse(String(event.data || "{}"));
					if (msg.type === "speaking:sync" && msg.podcastId === roomId && msg.speakers) setRemoteSpeakingMap(msg.speakers);
				} catch {}
			};
		} catch {}
		return () => {
			if (roomWsRef.current === ws) roomWsRef.current = null;
			try {
				ws?.close();
			} catch {}
		};
	}, [nowPlaying?.id, user.uid]);
	(0, import_react.useEffect)(() => {
		const ws = roomWsRef.current;
		if (!ws || ws.readyState !== WebSocket.OPEN) return;
		ws.send(JSON.stringify({
			type: "speaking:update",
			userId: user.uid,
			speaking: localSpeaking,
			level: audio.micLevel
		}));
	}, [
		localSpeaking,
		audio.micLevel,
		user.uid
	]);
	const remoteStageParticipantIds = (0, import_react.useMemo)(() => {
		if (!nowPlaying) return [];
		const ids = [];
		if (!isRoomOwner) ids.push(nowPlaying.hostId);
		for (const guest of visibleStageGuests) if (guest.requesterId !== user.uid) ids.push(guest.requesterId);
		return ids;
	}, [
		nowPlaying,
		isRoomOwner,
		visibleStageGuests,
		user.uid
	]);
	const hasActiveRemoteWsSpeaker = (0, import_react.useMemo)(() => remoteStageParticipantIds.some((pid) => Boolean(remoteSpeakingMap[pid])), [remoteStageParticipantIds, remoteSpeakingMap]);
	(0, import_react.useEffect)(() => {
		if (!nowPlaying?.isLive || !isPlaying || hasActiveRemoteWsSpeaker || remoteStageParticipantIds.length === 0) return;
		const id = window.setInterval(() => {
			setSimulatedSpeakerIdx((prev) => (prev + 1) % remoteStageParticipantIds.length);
		}, 2400);
		return () => window.clearInterval(id);
	}, [
		nowPlaying?.isLive,
		isPlaying,
		hasActiveRemoteWsSpeaker,
		remoteStageParticipantIds.length
	]);
	const simulatedActiveSpeakerId = nowPlaying?.isLive && isPlaying && !hasActiveRemoteWsSpeaker && remoteStageParticipantIds.length > 0 ? remoteStageParticipantIds[simulatedSpeakerIdx % remoteStageParticipantIds.length] : null;
	const isHostSpeaking = isRoomOwner ? localSpeaking : Boolean(nowPlaying && (remoteSpeakingMap[nowPlaying.hostId] || simulatedActiveSpeakerId === nowPlaying.hostId));
	const isGuestSpeaking = (guestRequesterId) => guestRequesterId === user.uid ? localSpeaking : Boolean(remoteSpeakingMap[guestRequesterId] || simulatedActiveSpeakerId === guestRequesterId);
	const normalizedUserNames = [
		user.displayName,
		user.username,
		user.podcastAlias || ""
	].map((v) => v.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
	const isCurrentUserInvited = Boolean(nowPlaying?.invitedGuests?.some((inv) => normalizedUserNames.includes(inv.trim().toLowerCase().replace(/^@/, ""))));
	(0, import_react.useEffect)(() => {
		return () => {
			if (closeTabTimerRef.current !== null) window.clearTimeout(closeTabTimerRef.current);
			if (openTabRafRef.current !== null) window.cancelAnimationFrame(openTabRafRef.current);
		};
	}, []);
	const selectPodcastTab = (nextTab) => {
		if (closeTabTimerRef.current !== null) {
			window.clearTimeout(closeTabTimerRef.current);
			closeTabTimerRef.current = null;
		}
		if (openTabRafRef.current !== null) {
			window.cancelAnimationFrame(openTabRafRef.current);
			openTabRafRef.current = null;
		}
		if (nextTab === null) {
			if (activeTab !== null) {
				setClosingTab(activeTab);
				setTabExpanded(false);
				closeTabTimerRef.current = window.setTimeout(() => {
					setClosingTab(null);
					closeTabTimerRef.current = null;
				}, 340);
			} else setTabExpanded(false);
			setActiveTab(null);
			return;
		}
		const wasClosed = activeTab === null && closingTab === null;
		setClosingTab(null);
		setActiveTab(nextTab);
		if (wasClosed) {
			setTabExpanded(false);
			openTabRafRef.current = window.requestAnimationFrame(() => {
				openTabRafRef.current = window.requestAnimationFrame(() => {
					setTabExpanded(true);
					openTabRafRef.current = null;
				});
			});
		} else setTabExpanded(true);
	};
	const handleOpenSettingsMenu = () => {
		selectPodcastTab("pengaturan");
		rightPanelRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "start"
		});
	};
	const handleSaveOwnedRoomMeta = async () => {
		if (!managedOwnedRoom) return;
		const cleanTitle = editRoomTitle.trim();
		if (!cleanTitle) return;
		const cleanTheme = editRoomTheme.trim() || PODCAST_THEME_PRESETS[0];
		await onUpdatePodcastSettings(managedOwnedRoom.id, {
			title: cleanTitle,
			theme: cleanTheme
		});
		setRoomSettingsFeedback("Pengaturan room tersimpan.");
		window.setTimeout(() => setRoomSettingsFeedback(""), 2500);
	};
	const handleAddInviteChip = () => {
		const clean = inviteDraft.trim().slice(0, 40);
		if (!clean) return;
		if (!newInvitedGuests.some((g) => g.toLowerCase() === clean.toLowerCase())) setNewInvitedGuests((prev) => [...prev, clean].slice(0, 8));
		setInviteDraft("");
	};
	const handleAddLiveInvite = async (targetRoom = managedOwnedRoom) => {
		if (!targetRoom) return;
		const clean = liveInviteDraft.trim().slice(0, 40);
		if (!clean) return;
		const current = targetRoom.invitedGuests || [];
		if (!current.some((g) => g.toLowerCase() === clean.toLowerCase())) await onUpdatePodcastSettings(targetRoom.id, { invitedGuests: [...current, clean].slice(0, 8) });
		setLiveInviteDraft("");
	};
	const handleRemoveInvitedGuest = async (targetRoom, guestName) => {
		const current = targetRoom.invitedGuests || [];
		await onUpdatePodcastSettings(targetRoom.id, { invitedGuests: current.filter((g) => g !== guestName) });
	};
	const handleSelectMusicTrack = (playlistId, autoPlay = true) => {
		setSelectedMusicId(playlistId);
		if (autoPlay) setIsMusicPlaying(true);
		if (nowPlaying && isRoomOwner) onUpdatePodcastSettings(nowPlaying.id, { linkedPlaylistId: playlistId });
	};
	const handleStepMusicTrack = (delta) => {
		const pool = filteredPodcastPlaylists.length > 0 ? filteredPodcastPlaylists : playlists;
		if (pool.length === 0) return;
		const idx = pool.findIndex((p) => p.id === activeMusicTrack?.id);
		const nextIdx = (idx === -1 ? 0 : idx + delta + pool.length) % pool.length;
		handleSelectMusicTrack(pool[nextIdx].id, isMusicPlaying);
	};
	const handleQuickAddMusic = async () => {
		const parsedYt = quickMusicYtUrl.trim() ? parseYouTubeLink(quickMusicYtUrl) : null;
		const name = quickMusicTitle.trim() || (parsedYt ? "Lagu Podcast Pilihan" : "");
		if (!name) return;
		await onAddPlaylist(name, parsedYt ? "1 lagu · YouTube" : "Playlist Pribadi", parsedYt ? {
			visibility: "saya",
			youtubeUrl: parsedYt.canonicalUrl,
			youtubeVideoId: parsedYt.id
		} : { visibility: "saya" });
		setQuickMusicTitle("");
		setQuickMusicYtUrl("");
		setShowQuickAddMusic(false);
	};
	const handleAcceptGuestWithCapacity = async (podcast, requestId) => {
		const cap = Math.min(MAX_PODCAST_GUESTS, podcast.maxGuests ?? 3);
		const currentApproved = joinRequests.filter((r) => r.podcastId === podcast.id && r.status === "Disetujui").length;
		if (currentApproved >= MAX_PODCAST_GUESTS) return;
		if (currentApproved >= cap) await onUpdatePodcastSettings(podcast.id, { maxGuests: Math.min(MAX_PODCAST_GUESTS, currentApproved + 1) });
		await onRespondJoinRequest(podcast.id, requestId, "Disetujui");
	};
	const handleRequestJoin = async () => {
		if (!nowPlaying || !nowPlaying.isLive || joinSubmitting) return;
		setJoinSubmitting(true);
		try {
			await onRequestJoinPodcast(nowPlaying);
		} finally {
			setJoinSubmitting(false);
		}
	};
	const handlePublish = async () => {
		const title = newTitle.trim();
		if (!title) return;
		const schedule = newSchedule.trim() || "Malam ini · 21:00 WIB";
		const resolvedLinkedPlaylistId = (filteredCreatePlaylists.some((pl) => pl.id === newLinkedPlaylistId) ? newLinkedPlaylistId : filteredCreatePlaylists[0]?.id) || newLinkedPlaylistId || availableMusicPlaylists[0]?.id;
		const createdId = await onCreatePodcast({
			title,
			theme: newTheme.trim() || PODCAST_THEME_PRESETS[0],
			scheduleLabel: schedule,
			startLiveNow,
			maxGuests: newMaxGuests,
			allowGuestRequests: newAllowGuestRequests,
			invitedGuests: newInvitedGuests,
			linkedPlaylistId: resolvedLinkedPlaylistId,
			imageKey: newImageKey
		});
		if (typeof createdId === "string" && createdId) {
			setNowPlayingId(createdId);
			onSelectPodcast(createdId);
		}
		if (resolvedLinkedPlaylistId) setSelectedMusicId(resolvedLinkedPlaylistId);
		if (startLiveNow) {
			audio.clearVoiceTest();
			setIsPlaying(true);
			audio.setPlaybackActive(true);
			audio.enableMic();
		}
		setNewTitle("");
		setNewTheme(PODCAST_THEME_PRESETS[0]);
		setNewImageKey("studio");
		setNewSchedule("");
		setStartLiveNow(true);
		setNewMaxGuests(2);
		setNewAllowGuestRequests(true);
		setNewInvitedGuests([]);
		setInviteDraft("");
		setShowCreateModal(false);
		selectPodcastTab("siaran-saya");
	};
	const handleSendChat = async (isHeart) => {
		if (!nowPlaying) return;
		const text = isHeart ? "Mengirim dukungan hangat untuk siaran ini" : chatInput.trim();
		if (!text) return;
		setChatInput("");
		await onSendLiveMessage(nowPlaying.id, text, isHeart);
	};
	const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
	const ss = String(elapsedSec % 60).padStart(2, "0");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onNavigate("beranda"),
						"aria-label": "Kembali ke Beranda",
						className: "inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "arrow_back"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
						children: "Podcast Lunea"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-xs shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								selectPodcastTab(activeTab === "mixer" ? null : "mixer");
								if (activeTab !== "mixer") rightPanelRef.current?.scrollIntoView({
									behavior: "smooth",
									block: "start"
								});
							},
							"aria-label": "Mixer & Pengubah Suara Digital",
							"aria-expanded": activeTab === "mixer",
							title: "Mixer & Pengubah Suara Digital",
							className: `inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors shrink-0 ${activeTab === "mixer" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "equalizer"
							})
						}),
						canAccessCreatorMenus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								if (activeTab === "pengaturan") selectPodcastTab(null);
								else handleOpenSettingsMenu();
							},
							"aria-label": "Pengaturan Podcast",
							"aria-expanded": activeTab === "pengaturan",
							title: "Pengaturan Podcast",
							className: `inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors shrink-0 ${activeTab === "pengaturan" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "tune"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setHasTriggeredCreateBroadcast(true);
								setShowCreateModal(true);
							},
							"aria-label": "Buat Siaran Podcast",
							title: "Buat Siaran Podcast",
							className: "inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "podcasts"
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-7 flex flex-col gap-gutter-lg",
						children: [
							nowPlaying && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								ref: stageRef,
								"aria-label": "Sedang Diputar",
								className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative min-h-[280px] sm:min-h-[340px] bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex flex-col",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
											src: getPodcastImage(nowPlaying.imageKey),
											alt: "Studio podcast hangat dengan mikrofon dan headphone",
											fallbackIcon: "podcasts",
											className: "absolute inset-0 w-full h-full object-cover opacity-35"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative z-10 flex items-center justify-between gap-gutter-xs p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary shadow-sm ${nowPlaying.isLive ? "lunea-live-badge-glow" : ""}`,
													children: [nowPlaying.isLive ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "relative inline-flex items-center justify-center",
														"aria-hidden": "true",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-title-sm relative text-emerald-300 lunea-live-icon-glow",
															children: "sensors"
														})]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-accent-container" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-label text-label-md",
														children: nowPlaying.isLive ? "Sedang Mengudara" : "Siaran Terjadwal"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest/90 text-light-on-surface shadow-sm font-label text-label-md tabular-nums",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-title-md text-light-primary",
															"aria-hidden": "true",
															children: "splitscreen"
														}),
														totalActiveScreens,
														"/",
														MAX_STAGE_SCREENS,
														" Layar · ",
														visibleStageGuests.length,
														"/",
														maxGuestsAllowed,
														" Tamu"
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/90 text-light-on-surface shadow-sm shrink-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md text-light-primary",
													"aria-hidden": "true",
													children: "headphones"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-md tabular-nums",
													children: nowPlaying.listenersCount + visibleStageGuests.length
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `relative z-10 flex-1 grid ${splitGridClass} auto-rows-fr gap-2 px-3 pb-3`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												"data-speaking": isHostSpeaking ? "true" : "false",
												className: `${getTileSpanClass(0)} rounded-lg backdrop-blur-xs p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[120px] transition-all duration-150 ${isHostSpeaking ? "border-2 border-emerald-500 dark:border-emerald-400 bg-emerald-50/90 dark:bg-emerald-950/60 ring-2 ring-emerald-500/40 shadow-[0_0_18px_rgba(16,185,129,0.28)]" : "border-2 border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: `rounded-full transition-shadow duration-150 ${isHostSpeaking ? "ring-2 ring-emerald-500 dark:ring-emerald-400 p-0.5" : ""}`,
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
															avatarId: isRoomOwner ? user.avatarId : "cat",
															alt: nowPlaying.hostName,
															sizeClass: "w-12 h-12"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-full",
														children: nowPlaying.hostName
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
															children: "Pemilik Room"
														}), isRoomOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => void audio.toggleMic(),
															"aria-label": audio.micStatus === "active" ? "Matikan mikrofon host" : "Aktifkan mikrofon host",
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-md transition-colors ${isHostSpeaking ? "bg-emerald-600 text-white" : audio.micStatus === "active" ? "bg-success-container text-on-success-container" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-label-md",
																"aria-hidden": "true",
																children: isHostSpeaking ? "graphic_eq" : audio.micStatus === "active" ? "mic" : "mic_off"
															}), isHostSpeaking ? "Bicara" : audio.micStatus === "active" ? "Mic Aktif" : "Mic Off"]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-md transition-colors ${isHostSpeaking ? "bg-emerald-600 text-white" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-label-md",
																"aria-hidden": "true",
																children: isHostSpeaking ? "graphic_eq" : "mic"
															}), isHostSpeaking ? "Bicara" : "Host"]
														})]
													})
												]
											}), visibleStageGuests.map((guest, idx) => {
												const guestSpeaking = isGuestSpeaking(guest.requesterId);
												const isSelfGuest = guest.requesterId === user.uid;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													"data-speaking": guestSpeaking ? "true" : "false",
													className: `${getTileSpanClass(idx + 1)} relative rounded-lg backdrop-blur-xs p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[120px] transition-all duration-150 ${guestSpeaking ? "border-2 border-emerald-500 dark:border-emerald-400 bg-emerald-50/90 dark:bg-emerald-950/60 ring-2 ring-emerald-500/40 shadow-[0_0_18px_rgba(16,185,129,0.28)]" : "border-2 border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85"}`,
													children: [
														isRoomOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": `Turunkan ${guest.requesterName} dari layar`,
															onClick: () => void onRespondJoinRequest(nowPlaying.id, guest.id, "Selesai"),
															className: "absolute top-2 right-2 w-6 h-6 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-label-md",
																"aria-hidden": "true",
																children: "close"
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: `rounded-full transition-shadow duration-150 ${guestSpeaking ? "ring-2 ring-emerald-500 dark:ring-emerald-400 p-0.5" : ""}`,
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
																avatarId: guest.avatarId,
																alt: guest.requesterName,
																sizeClass: "w-12 h-12"
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-full",
															children: guest.requesterName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center justify-center gap-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																children: ["Tamu #", idx + 1]
															}), isSelfGuest ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => void audio.toggleMic(),
																"aria-label": audio.micStatus === "active" ? "Matikan mikrofon kamu" : "Aktifkan mikrofon kamu",
																className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-md transition-colors ${guestSpeaking ? "bg-emerald-600 text-white" : audio.micStatus === "active" ? "bg-success-container text-on-success-container" : "bg-light-secondary-container/70 text-light-on-secondary-container"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-label-md",
																	"aria-hidden": "true",
																	children: guestSpeaking ? "graphic_eq" : audio.micStatus === "active" ? "mic" : "mic_off"
																}), guestSpeaking ? "Bicara" : audio.micStatus === "active" ? "Mic Aktif" : "Mic Off"]
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-md transition-colors ${guestSpeaking ? "bg-emerald-600 text-white" : "bg-light-secondary-container/70 text-light-on-secondary-container"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-label-md",
																	"aria-hidden": "true",
																	children: guestSpeaking ? "graphic_eq" : "mic"
																}), guestSpeaking ? "Bicara" : "Di Layar"]
															})]
														})
													]
												}, guest.id);
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-gutter-lg flex flex-col gap-gutter-md",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between gap-gutter-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
														className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-pretty",
														children: nowPlaying.title
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: [
															"Oleh ",
															nowPlaying.hostName,
															" · Tema: ",
															nowPlaying.theme || nowPlaying.category,
															" · Maks. ",
															maxGuestsAllowed,
															" Tamu"
														]
													}),
													nowPlaying.invitedGuests && nowPlaying.invitedGuests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-body text-body-sm text-light-primary dark:text-dark-primary mt-0.5",
														children: ["Tamu diundang: ", nowPlaying.invitedGuests.join(", ")]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Putar atau jeda siaran",
												onClick: () => {
													const next = !isPlaying;
													setIsPlaying(next);
													audio.setPlaybackActive(next);
												},
												className: "w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm flex items-center justify-center shrink-0 hover:bg-light-primary-container transition-colors",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined material-symbols-filled text-headline-md",
													"aria-hidden": "true",
													children: isPlaying ? "pause" : "play_arrow"
												})
											})]
										}),
										isRoomOwner && (!nowPlaying.isLive || pendingJoinRequests.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
											children: [!nowPlaying.isLive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Room siap mengudara. Uji suara & konfigurasi room tersedia di menu Pengaturan."
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-gutter-xs shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: handleOpenSettingsMenu,
														className: "min-h-[40px] px-gutter-md py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md whitespace-nowrap",
														children: "Pengaturan"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => {
															audio.clearVoiceTest();
															setIsPlaying(true);
															audio.setPlaybackActive(true);
															audio.enableMic();
															onTogglePodcastLive(nowPlaying.id, true);
														},
														className: "min-h-[40px] px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap",
														children: "Mulai Live"
													})]
												})]
											}), nowPlaying.isLive && pendingJoinRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-col gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface",
														children: [
															"Permintaan Tamu Masuk (",
															pendingJoinRequests.length,
															")"
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: handleOpenSettingsMenu,
														className: "font-label text-label-md text-light-primary dark:text-dark-primary underline",
														children: "Atur Tamu"
													})]
												}), pendingJoinRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-primary/40 p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-gutter-xs min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
															avatarId: req.avatarId,
															alt: req.requesterName,
															sizeClass: "w-8 h-8"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate",
																children: [req.requesterName, " ingin bergabung ke layar"]
															}), req.note && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																children: [
																	"“",
																	req.note,
																	"”"
																]
															})]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-gutter-xs shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => void handleAcceptGuestWithCapacity(nowPlaying, req.id),
															className: "min-h-[36px] inline-flex items-center gap-1 px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shadow-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "how_to_reg"
															}), "Terima Tamu"]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => void onRespondJoinRequest(nowPlaying.id, req.id, "Ditolak"),
															className: "min-h-[36px] px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
															children: "Tolak"
														})]
													})]
												}, req.id))]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
													children: [
														mm,
														":",
														ss
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all",
														style: { width: `${Math.min(100, Math.round(elapsedSec / 1440 * 100))}%` }
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
													children: "24:00"
												})
											]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								"aria-label": "Obrolan Langsung",
								className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-success" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
												children: "Obrolan Langsung"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md tabular-nums",
												children: "32 aktif"
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-col gap-gutter-sm max-h-60 overflow-y-auto",
										children: roomMessages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm",
											children: "Belum ada pesan di siaran ini. Jadilah yang pertama menyapa!"
										}) : roomMessages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
												avatarId: m.avatarId,
												alt: m.authorName,
												sizeClass: "w-7 h-7 mt-0.5"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-md text-light-primary dark:text-dark-primary",
													children: m.authorName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
													children: m.text
												})]
											})]
										}, m.id))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-sm pt-gutter-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: chatInput,
												onChange: (e) => setChatInput(e.target.value),
												onKeyDown: (e) => {
													if (e.key === "Enter") handleSendChat(false);
												},
												placeholder: "Tulis komentar di siaran...",
												className: "flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Kirim reaksi hati",
												onClick: () => void handleSendChat(true),
												className: "w-10 h-10 rounded-full bg-accent-container text-on-accent-container flex items-center justify-center shrink-0 hover:bg-light-secondary-container transition-colors",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined material-symbols-filled text-title-md",
													"aria-hidden": "true",
													children: "favorite"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Kirim pesan obrolan langsung",
												onClick: () => void handleSendChat(false),
												className: "w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0 hover:bg-light-primary-container transition-colors",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "send"
												})
											})
										]
									})
								]
							}),
							nowPlaying && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: joinSubmitting || (!myJoinRequest?.status || myJoinRequest.status === "Ditolak" || myJoinRequest.status === "Selesai" ? !nowPlaying.isLive || isRoomOwner || !allowJoinRequests && !isCurrentUserInvited || isGuestSlotsFull : false),
								onClick: () => {
									if (myJoinRequest?.status === "Menunggu") {
										onCancelJoinRequest(nowPlaying.id, myJoinRequest.id);
										return;
									}
									if (myJoinRequest?.status === "Disetujui") {
										audio.disableMic();
										onCancelJoinRequest(nowPlaying.id, myJoinRequest.id);
										return;
									}
									handleRequestJoin();
								},
								title: isRoomOwner ? "Kamu pemilik room ini" : !nowPlaying.isLive ? "Tersedia saat siaran berlangsung Live" : myJoinRequest?.status === "Menunggu" ? "Klik untuk membatalkan permintaan bergabung" : myJoinRequest?.status === "Disetujui" ? "Klik untuk keluar dari siaran" : !allowJoinRequests && !isCurrentUserInvited ? "Permintaan tamu sedang ditutup pemilik room" : isGuestSlotsFull ? "Slot tamu sudah penuh" : "Bergabung ke siaran langsung",
								className: `w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-xl py-gutter-sm rounded-full font-label text-label-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${myJoinRequest?.status === "Disetujui" ? "bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container hover:opacity-90" : myJoinRequest?.status === "Menunggu" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:opacity-90" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: myJoinRequest?.status === "Disetujui" ? "logout" : myJoinRequest?.status === "Menunggu" ? "hourglass_top" : "front_hand"
								}), joinSubmitting ? "Mengirim..." : myJoinRequest?.status === "Menunggu" ? "Menunggu · Batalkan" : myJoinRequest?.status === "Disetujui" ? "Keluar Panggung" : "Join"]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: rightPanelRef,
						className: "lg:col-span-5 flex flex-col",
						children: [(() => {
							const visibleTabs = canAccessCreatorMenus ? [
								{
									id: "siaran",
									icon: "sensors",
									label: siaranList.length > 0 ? `Siaran (${siaranList.length})` : "Siaran"
								},
								{
									id: "jadwal",
									icon: "calendar_month",
									label: "Jadwal"
								},
								{
									id: "siaran-saya",
									icon: "mic",
									label: totalMyPendingCount > 0 ? `Siaran Saya (${totalMyPendingCount})` : "Siaran Saya"
								},
								{
									id: "mixer",
									icon: "equalizer",
									label: "Mixer & Pengubah Suara"
								},
								{
									id: "pengaturan",
									icon: "tune",
									label: "Pengaturan"
								}
							] : [
								{
									id: "siaran",
									icon: "sensors",
									label: siaranList.length > 0 ? `Siaran (${siaranList.length})` : "Siaran"
								},
								{
									id: "jadwal",
									icon: "calendar_month",
									label: "Jadwal"
								},
								{
									id: "mixer",
									icon: "equalizer",
									label: "Mixer & Pengubah Suara"
								}
							];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								role: "tablist",
								"aria-label": "Kategori Podcast",
								className: `grid ${visibleTabs.length === 3 ? "grid-cols-3" : "grid-cols-5"} gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container`,
								children: visibleTabs.map((tab) => {
									const selected = activeTab === tab.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "tab",
										"aria-selected": selected,
										"aria-expanded": selected,
										"aria-label": tab.label,
										title: tab.label,
										onClick: () => selectPodcastTab(activeTab === tab.id ? null : tab.id),
										className: `relative min-h-[44px] py-gutter-xs px-gutter-sm rounded-full transition-colors flex items-center justify-center ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
										children: [tab.id === "siaran" && siaranList.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "relative inline-flex items-center justify-center",
											"aria-hidden": "true",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1.5 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `material-symbols-outlined text-title-lg relative lunea-live-icon-glow ${selected ? "text-emerald-200 dark:text-emerald-800" : "text-emerald-600 dark:text-emerald-400"}`,
												children: tab.icon
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-lg",
											"aria-hidden": "true",
											children: tab.icon
										}), tab.id === "siaran" && siaranList.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "absolute top-2 right-3 flex h-2.5 w-2.5",
											"aria-hidden": "true",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 animate-pulse ring-2 ring-light-surface-container dark:ring-dark-surface-container" })]
										})]
									}, tab.id);
								})
							});
						})(), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": !tabExpanded,
							className: `grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${tabExpanded ? "grid-rows-[1fr] opacity-100 translate-y-0" : "grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-hidden",
								children: renderedTab && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `pt-gutter-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${tabExpanded ? "translate-y-0" : "-translate-y-3"}`,
									children: [
										renderedTab === "siaran" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between px-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Pilih room podcast yang sedang live untuk langsung masuk"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/15 font-label text-label-md text-emerald-700 dark:text-emerald-300 ${siaranList.length > 0 ? "lunea-live-badge-glow" : ""}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "relative inline-flex items-center justify-center",
														"aria-hidden": "true",
														children: [siaranList.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `material-symbols-outlined text-title-sm relative ${siaranList.length > 0 ? "lunea-live-icon-glow text-emerald-600 dark:text-emerald-300" : ""}`,
															children: "sensors"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [siaranList.length, " Live"] })]
												})]
											}), siaranList.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Belum ada pengguna lain yang sedang live saat ini."
												})
											}) : siaranList.map((pod) => {
												const isCurrentRoom = nowPlaying?.id === pod.id;
												const roomGuestCount = joinRequests.filter((r) => r.podcastId === pod.id && r.status === "Disetujui").length;
												const enterRoom = () => {
													setHasTriggeredCreateBroadcast(false);
													setNowPlayingId(pod.id);
													onSelectPodcast(pod.id);
													setIsPlaying(true);
													setElapsedSec(0);
													audio.setPlaybackActive(true);
													stageRef.current?.scrollIntoView({
														behavior: "smooth",
														block: "start"
													});
												};
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
													className: `rounded-lg p-gutter-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border transition-colors ${isCurrentRoom ? "bg-light-primary-container/35 dark:bg-dark-primary-container/25 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-gutter-md min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "relative shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
																src: getPodcastImage(pod.imageKey),
																alt: pod.title,
																fallbackIcon: "podcasts",
																className: "w-12 h-12 rounded-md object-cover"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "absolute -top-1 -right-1 flex h-3 w-3",
																"aria-hidden": "true",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-light-surface-container-lowest dark:border-dark-surface-container animate-pulse" })]
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-xs flex-wrap",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/20 font-label text-label-md text-emerald-700 dark:text-emerald-300 lunea-live-badge-glow",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "relative inline-flex items-center justify-center",
																			"aria-hidden": "true",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined text-[15px] relative lunea-live-icon-glow text-emerald-600 dark:text-emerald-300",
																				children: "sensors"
																			})]
																		}), "LIVE"]
																	}), pod.theme && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																		children: ["· ", pod.theme]
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
																	children: pod.title
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																	children: [
																		pod.hostName,
																		" · ",
																		pod.listenersCount,
																		" pendengar · ",
																		roomGuestCount,
																		"/",
																		Math.min(MAX_PODCAST_GUESTS, pod.maxGuests ?? 3),
																		" tamu"
																	]
																})
															]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														"aria-label": `Masuk ke room podcast ${pod.title}`,
														onClick: enterRoom,
														className: `min-h-[44px] px-gutter-md py-gutter-xs rounded-full flex items-center justify-center gap-1.5 shrink-0 font-label text-label-md transition-colors ${isCurrentRoom ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:bg-light-primary hover:text-light-on-primary"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined material-symbols-filled text-title-md",
															"aria-hidden": "true",
															children: isCurrentRoom ? "graphic_eq" : "login"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isCurrentRoom ? "Sedang Masuk" : "Masuk Room" })]
													})]
												}, pod.id);
											})]
										}),
										renderedTab === "jadwal" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-col gap-gutter-sm",
											children: jadwalList.map((pod) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
												className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-col gap-gutter-xs min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "inline-block self-start px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-label-md tabular-nums",
																children: pod.scheduleLabel
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
															children: pod.title
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
															children: ["Host: ", pod.hostName]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onToggleRemind(pod.id),
													className: `px-gutter-md py-gutter-sm rounded-full transition-colors shrink-0 min-h-[40px] ${pod.isReminded ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-label text-label-md",
														children: pod.isReminded ? "Diingatkan" : "Ingatkan"
													})
												})]
											}, pod.id))
										}),
										renderedTab === "siaran-saya" && canAccessCreatorMenus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-sm",
											children: [myList.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Kamu belum memiliki siaran. Ketuk “Buat Siaran” untuk menjadwalkan!"
												})
											}) : myList.map((pod) => {
												const podPendingRequests = joinRequests.filter((r) => r.podcastId === pod.id && r.status === "Menunggu");
												const podApprovedGuests = joinRequests.filter((r) => r.podcastId === pod.id && r.status === "Disetujui");
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
													className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-start justify-between gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																	children: pod.title
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: [
																		pod.isLive ? "Sedang Mengudara" : "Terjadwal",
																		" · ",
																		pod.scheduleLabel,
																		" · ",
																		pod.hostName
																	]
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: `inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full shrink-0 font-label text-label-md ${pod.isLive ? "bg-emerald-500/15 dark:bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 lunea-live-badge-glow" : "bg-success-container text-on-success-container"}`,
																children: [pod.isLive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "relative inline-flex items-center justify-center",
																	"aria-hidden": "true",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "material-symbols-outlined text-[14px] relative lunea-live-icon-glow text-emerald-600 dark:text-emerald-300",
																		children: "sensors"
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pod.isLive ? "Live" : "Terjadwal" })]
															})]
														}),
														podPendingRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-label text-label-md text-light-primary dark:text-dark-primary",
																children: [podPendingRequests.length, " undangan tamu menunggu keputusanmu:"]
															}), podPendingRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-xs min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
																		avatarId: req.avatarId,
																		alt: req.requesterName,
																		sizeClass: "w-7 h-7"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate",
																			children: req.requesterName
																		}), req.note && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																			children: [
																				"“",
																				req.note,
																				"”"
																			]
																		})]
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-xs shrink-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => void handleAcceptGuestWithCapacity(pod, req.id),
																		className: "min-h-[32px] px-gutter-sm py-0.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md",
																		children: "Terima Tamu"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => void onRespondJoinRequest(pod.id, req.id, "Ditolak"),
																		className: "min-h-[32px] px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
																		children: "Tolak"
																	})]
																})]
															}, req.id))]
														}),
														podApprovedGuests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "flex flex-wrap items-center gap-gutter-xs",
															children: podApprovedGuests.map((guest) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md",
																children: [
																	guest.requesterName,
																	" (Tamu Aktif)",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		"aria-label": `Turunkan ${guest.requesterName}`,
																		onClick: () => void onRespondJoinRequest(pod.id, guest.id, "Selesai"),
																		className: "ml-0.5 underline text-label-md",
																		children: "Turunkan"
																	})
																]
															}, guest.id))
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-end gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => {
																		setNowPlayingId(pod.id);
																		onSelectPodcast(pod.id);
																		setIsPlaying(true);
																		audio.setPlaybackActive(true);
																		stageRef.current?.scrollIntoView({
																			behavior: "smooth",
																			block: "start"
																		});
																	},
																	className: "px-gutter-md py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md min-h-[34px]",
																	children: "Buka Player"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => {
																		const nextLive = !pod.isLive;
																		if (nextLive) {
																			audio.clearVoiceTest();
																			setNowPlayingId(pod.id);
																			onSelectPodcast(pod.id);
																			setIsPlaying(true);
																			audio.setPlaybackActive(true);
																			audio.enableMic();
																		} else audio.disableMic();
																		onTogglePodcastLive(pod.id, nextLive);
																	},
																	className: "px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md min-h-[34px]",
																	children: pod.isLive ? "Akhiri Live" : "Mulai Live"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	"aria-label": `Hapus siaran ${pod.title}`,
																	onClick: () => void onDeletePodcast(pod.id),
																	className: "w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "material-symbols-outlined text-title-md",
																		"aria-hidden": "true",
																		children: "delete"
																	})
																})
															]
														})
													]
												}, pod.id);
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
												"aria-label": "Pemutar Musik Siaran",
												className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md mt-gutter-xs",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-gutter-sm min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-9 h-9 rounded-full bg-accent-container text-on-accent-container flex items-center justify-center shrink-0",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "library_music"
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																	children: "Pemutar Musik Siaran"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: "Playlist pribadi maupun publik untuk latar siaranmu"
																})]
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setShowQuickAddMusic((prev) => !prev),
															className: "min-h-[36px] px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0",
															children: showQuickAddMusic ? "Tutup" : "+ Lagu YouTube"
														})]
													}),
													showQuickAddMusic && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "grid grid-cols-1 gap-gutter-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: quickMusicTitle,
																onChange: (e) => setQuickMusicTitle(e.target.value),
																placeholder: "Judul lagu / musik latar...",
																className: "rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-1.5 text-body-sm focus:outline-none focus:border-light-primary"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "url",
																value: quickMusicYtUrl,
																onChange: (e) => setQuickMusicYtUrl(e.target.value),
																placeholder: "Link YouTube (opsional)...",
																className: "rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-1.5 text-body-sm focus:outline-none focus:border-light-primary"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => void handleQuickAddMusic(),
															className: "self-end min-h-[36px] px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md",
															children: "Simpan ke Playlist Pribadi"
														})]
													}),
													activeMusicTrack && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-sm",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-gutter-sm",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-sm min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
																		src: getYouTubeThumbnailUrl(activeMusicTrack.youtubeVideoId, activeMusicTrack.youtubeUrl) || getKaraokeImage(activeMusicTrack.imageKey),
																		alt: activeMusicTrack.name,
																		fallbackIcon: "music_note",
																		className: "w-11 h-11 rounded-md object-cover shrink-0"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
																			children: activeMusicTrack.name
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																			children: [
																				activeMusicTrack.songsCountLabel,
																				" ·",
																				" ",
																				isMusicPlaying ? "Sedang Diputar" : "Siap Diputar"
																			]
																		})]
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-xs shrink-0",
																	children: [
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			"aria-label": "Lagu sebelumnya",
																			onClick: () => handleStepMusicTrack(-1),
																			className: "w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined text-title-md",
																				"aria-hidden": "true",
																				children: "skip_previous"
																			})
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			"aria-label": isMusicPlaying ? "Jeda musik siaran" : "Putar musik siaran",
																			onClick: () => setIsMusicPlaying((prev) => !prev),
																			className: "w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary flex items-center justify-center shadow-xs",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined material-symbols-filled text-title-lg",
																				"aria-hidden": "true",
																				children: isMusicPlaying ? "pause" : "play_arrow"
																			})
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			"aria-label": "Lagu berikutnya",
																			onClick: () => handleStepMusicTrack(1),
																			className: "w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined text-title-md",
																				"aria-hidden": "true",
																				children: "skip_next"
																			})
																		})
																	]
																})]
															}),
															musicYtEmbedUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-full h-40 rounded-lg overflow-hidden bg-black border border-light-outline-variant dark:border-dark-outline-variant",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
																	ref: musicYtIframeRef,
																	src: musicYtEmbedUrl,
																	title: `Pemutar Musik Podcast: ${activeMusicTrack.name}`,
																	allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
																	allowFullScreen: true,
																	onLoad: () => {
																		sendMusicYouTubeCommand(effectiveMusicVolume === 0 ? "mute" : "unMute");
																		sendMusicYouTubeCommand("setVolume", [effectiveMusicVolume]);
																		if (isMusicPlaying) sendMusicYouTubeCommand("playVideo");
																	},
																	className: "w-full h-full border-0"
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between gap-gutter-sm",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setMusicMuted((prev) => !prev),
																		className: `inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-label text-label-md ${musicMuted || effectiveMusicVolume === 0 ? "bg-warning-container text-on-warning-container" : "bg-light-secondary-container text-light-on-secondary-container"}`,
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-body-md",
																			"aria-hidden": "true",
																			children: musicMuted || effectiveMusicVolume === 0 ? "volume_off" : "volume_up"
																		}), musicMuted ? "Musik Dimute" : "Volume Musik"]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums",
																		children: musicMuted ? "0%" : `${musicVolume}%`
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "range",
																	"aria-label": "Pengatur volume suara pemutar musik podcast",
																	min: 0,
																	max: 100,
																	value: musicMuted ? 0 : musicVolume,
																	onChange: (e) => {
																		const val = Number(e.target.value);
																		setMusicVolume(val);
																		if (val > 0 && musicMuted) setMusicMuted(false);
																	},
																	className: "w-full accent-light-primary"
																})]
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-col gap-gutter-sm",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "flex items-center justify-between gap-gutter-sm",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																	children: [
																		"Daftar Lagu & Playlist (",
																		filteredPodcastPlaylists.length,
																		")"
																	]
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlaylistSearchFilterBar, {
																compact: true,
																searchQuery: musicSearchQuery,
																onSearchChange: setMusicSearchQuery,
																visibilityFilter: musicVisibilityFilter,
																onVisibilityChange: setMusicVisibilityFilter,
																counts: playlistCounts,
																placeholder: "Cari playlist musik pribadi/publik...",
																ariaLabel: "Cari playlist musik untuk siaran podcast"
															}),
															filteredPodcastPlaylists.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: "Tidak ada playlist musik yang cocok dengan filter pencarian."
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => {
																		setMusicSearchQuery("");
																		setMusicVisibilityFilter("all");
																	},
																	className: "min-h-[36px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm",
																	children: "Reset Filter"
																})]
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "flex gap-gutter-xs overflow-x-auto pb-1",
																children: filteredPodcastPlaylists.map((pl) => {
																	const selected = activeMusicTrack?.id === pl.id;
																	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => handleSelectMusicTrack(pl.id, true),
																		className: `shrink-0 min-h-[40px] px-gutter-md py-gutter-xs rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary border-light-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
																		children: [
																			pl.youtubeVideoId ? "▶ " : "♪ ",
																			pl.name,
																			" · ",
																			pl.visibility === "publik" ? "Publik" : "Pribadi"
																		]
																	}, pl.id);
																})
															})
														]
													})
												]
											})]
										}),
										renderedTab === "pengaturan" && canAccessCreatorMenus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-md",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
													"aria-label": "Pengaturan Room & Tamu Siaran",
													className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-gutter-sm min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "tune"
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																	children: "Pengaturan Room & Tamu"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: "Kelola judul, tema, batas tamu, undangan, & izin bergabung"
																})]
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setShowCreateModal(true),
															className: "min-h-[36px] px-gutter-sm py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0 whitespace-nowrap",
															children: "+ Room Baru"
														})]
													}), !managedOwnedRoom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm items-start",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
															children: "Kamu belum memiliki room siaran milikmu sendiri. Buat room baru untuk mengatur tema, batas tamu, dan undangan siaran."
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setShowCreateModal(true),
															className: "min-h-[40px] px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md",
															children: "Buat Room Siaran"
														})]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-col gap-gutter-md",
														children: [
															myList.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "flex flex-col gap-gutter-xs",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																	children: "Pilih Room yang Diatur"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
																	"aria-label": "Pilih room siaran yang diatur",
																	value: managedOwnedRoom.id,
																	onChange: (e) => setManagedRoomId(e.target.value),
																	className: "w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary",
																	children: myList.map((room) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
																		value: room.id,
																		children: [
																			room.title,
																			" (",
																			room.isLive ? "Live" : "Terjadwal",
																			")"
																		]
																	}, room.id))
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-col gap-gutter-xs",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																		className: "flex flex-col gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																			children: "Judul Siaran"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																			type: "text",
																			maxLength: 140,
																			value: editRoomTitle,
																			onChange: (e) => setEditRoomTitle(e.target.value),
																			placeholder: "Judul room siaranmu...",
																			className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
																		})]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																		className: "flex flex-col gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																			children: "Tema Siaran"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																			type: "text",
																			maxLength: 60,
																			value: editRoomTheme,
																			onChange: (e) => setEditRoomTheme(e.target.value),
																			placeholder: "Tema siaran...",
																			className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
																		})]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center justify-between gap-gutter-xs pt-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "font-body text-body-sm text-light-primary dark:text-dark-primary",
																			children: roomSettingsFeedback
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			onClick: () => void handleSaveOwnedRoomMeta(),
																			className: "min-h-[38px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md whitespace-nowrap",
																			children: "Simpan Info Room"
																		})]
																	})
																]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-px bg-light-outline-variant/70 dark:bg-dark-outline-variant/70" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-col gap-gutter-sm",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center justify-between gap-gutter-sm",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "min-w-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																				className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																				children: "Penerimaan Tamu Siaran"
																			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																				className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																				children: managedOwnedRoom.allowGuestRequests !== false ? "Pendengar dapat mengajukan permintaan naik ke layar" : "Permintaan tamu baru sedang ditutup"
																			})]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			onClick: () => void onUpdatePodcastSettings(managedOwnedRoom.id, { allowGuestRequests: managedOwnedRoom.allowGuestRequests === false }),
																			className: `min-h-[40px] px-gutter-md py-1 rounded-full font-label text-label-md shrink-0 whitespace-nowrap ${managedOwnedRoom.allowGuestRequests !== false ? "bg-success-container text-on-success-container" : "bg-light-error-container text-light-on-error-container"}`,
																			children: managedOwnedRoom.allowGuestRequests !== false ? "Aktif" : "Ditutup"
																		})]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex flex-col gap-gutter-xs",
																		children: [
																			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																				className: "flex items-center justify-between",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																					className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																					children: "Maksimal Tamu & Layar Terbagi (Maks. 5 Tamu)"
																				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																					className: "font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums",
																					children: [
																						"Maks. ",
																						1 + Math.min(MAX_PODCAST_GUESTS, managedOwnedRoom.maxGuests ?? 3),
																						" layar"
																					]
																				})]
																			}),
																			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																				className: "grid grid-cols-6 gap-gutter-xs",
																				children: [
																					0,
																					1,
																					2,
																					3,
																					4,
																					5
																				].map((count) => {
																					const selected = Math.min(MAX_PODCAST_GUESTS, managedOwnedRoom.maxGuests ?? 3) === count;
																					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																						type: "button",
																						onClick: () => void onUpdatePodcastSettings(managedOwnedRoom.id, { maxGuests: count }),
																						className: `min-h-[40px] rounded-lg font-label text-label-md border transition-colors ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary border-light-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
																						children: count === 0 ? "Solo" : `${count}`
																					}, count);
																				})
																			}),
																			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																				className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																				children: (managedOwnedRoom.maxGuests ?? 3) === 0 ? "Mode solo: 1 layar penuh hanya untuk pemilik room." : `Layar terbagi otomatis sesuai jumlah tamu yang bergabung (1 Pemilik Room + hingga ${Math.min(MAX_PODCAST_GUESTS, managedOwnedRoom.maxGuests ?? 3)} Tamu, maksimal 6 layar dalam 1 frame).`
																			})
																		]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex flex-col gap-gutter-xs",
																		children: [
																			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																				children: "Undang Tamu Khusus"
																			}),
																			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																				className: "flex items-center gap-gutter-xs",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																					type: "text",
																					maxLength: 40,
																					value: liveInviteDraft,
																					onChange: (e) => setLiveInviteDraft(e.target.value),
																					onKeyDown: (e) => {
																						if (e.key === "Enter") handleAddLiveInvite(managedOwnedRoom);
																					},
																					placeholder: "Undang tamu (@nama atau alias)...",
																					className: "flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
																				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																					type: "button",
																					onClick: () => void handleAddLiveInvite(managedOwnedRoom),
																					className: "min-h-[40px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0 whitespace-nowrap",
																					children: "Undang"
																				})]
																			}),
																			managedOwnedRoom.invitedGuests && managedOwnedRoom.invitedGuests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																				className: "flex flex-wrap gap-gutter-xs pt-1",
																				children: managedOwnedRoom.invitedGuests.map((guestName) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																					className: "inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
																					children: [guestName, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																						type: "button",
																						"aria-label": `Hapus undangan ${guestName}`,
																						onClick: () => void handleRemoveInvitedGuest(managedOwnedRoom, guestName),
																						className: "ml-0.5 font-bold",
																						children: "×"
																					})]
																				}, guestName))
																			})
																		]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																		className: "flex flex-col gap-gutter-xs",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																			children: "Playlist Musik Latar Default"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
																			"aria-label": "Playlist musik latar room",
																			value: managedOwnedRoom.linkedPlaylistId || playlists[0]?.id || "",
																			onChange: (e) => {
																				const nextPlaylistId = e.target.value;
																				setSelectedMusicId(nextPlaylistId);
																				onUpdatePodcastSettings(managedOwnedRoom.id, { linkedPlaylistId: nextPlaylistId });
																			},
																			className: "w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary",
																			children: playlists.map((pl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
																				value: pl.id,
																				children: [
																					pl.name,
																					" · ",
																					pl.visibility === "publik" ? "Publik" : "Pribadi"
																				]
																			}, pl.id))
																		})]
																	})
																]
															})
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
													"aria-label": "Uji Suara Sebelum Siaran",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreBroadcastSoundCheck, { audio })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AudioSoundSystemPanel, {
													audio,
													mode: "podcast",
													singleColumn: true
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
													"aria-label": "Pengaturan Musik Latar Siaran",
													className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																children: "Pengaturan Audio Musik Latar"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																children: "Atur keseimbangan suara musik latar dan mikrofon pembicara"
															})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums",
																children: musicMuted ? "0%" : `${musicVolume}%`
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "flex flex-wrap items-center gap-gutter-xs",
															children: [
																{
																	label: "Latar 25%",
																	val: 25
																},
																{
																	label: "Sedang 50%",
																	val: 50
																},
																{
																	label: "Penuh 85%",
																	val: 85
																}
															].map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => {
																	setMusicMuted(false);
																	setMusicVolume(preset.val);
																},
																className: `min-h-[36px] px-gutter-sm py-1 rounded-full font-label text-label-md transition-colors ${!musicMuted && musicVolume === preset.val ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant"}`,
																children: preset.label
															}, preset.val))
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "inline-flex items-center gap-gutter-xs cursor-pointer pt-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: duckMusicOnMic,
																onChange: (e) => setDuckMusicOnMic(e.target.checked),
																className: "h-4 w-4 accent-light-primary"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
																children: "Pelankan musik latar otomatis saat mikrofon aktif berbicara (Auto-Ducking)"
															})]
														})
													]
												})
											]
										}),
										renderedTab === "mixer" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DigitalSoundMixerPanel, {
											audio,
											mode: "podcast",
											compact: true
										})
									]
								}, renderedTab)
							})
						})]
					})]
				})
			}),
			showCreateModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Buat Room Siaran Podcast"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Tentukan judul, tema, batas tamu, serta jadwal room siaran barumu."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setShowCreateModal(false),
								className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Judul Siaran"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 140,
								value: newTitle,
								onChange: (e) => setNewTitle(e.target.value),
								placeholder: "Contoh: Ruang Tenang Malam Ini",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Tema Siaran"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-gutter-xs",
									children: PODCAST_THEME_PRESETS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setNewTheme(preset),
										className: `px-gutter-sm py-1 rounded-full font-label text-label-md transition-colors ${newTheme === preset ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
										children: preset
									}, preset))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									maxLength: 60,
									value: newTheme,
									onChange: (e) => setNewTheme(e.target.value),
									placeholder: "Atau tulis tema siaran khusus...",
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Nuansa Visual Studio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-gutter-xs",
								children: [
									{
										key: "studio",
										label: "Studio Hangat"
									},
									{
										key: "elora",
										label: "Teman Elora"
									},
									{
										key: "sunset",
										label: "Senja Tenang"
									}
								].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setNewImageKey(opt.key),
									className: `py-2 px-gutter-sm rounded-lg font-label text-label-md border transition-colors ${newImageKey === opt.key ? "bg-light-secondary-container border-light-primary text-light-on-secondary-container" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant"}`,
									children: opt.label
								}, opt.key))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
										children: "Jumlah Maksimal Tamu (Maks. 5)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums",
										children: [
											"Maks. ",
											1 + Math.min(MAX_PODCAST_GUESTS, newMaxGuests),
											" layar terbagi"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-6 gap-gutter-xs",
									children: [
										0,
										1,
										2,
										3,
										4,
										5
									].map((count) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setNewMaxGuests(count),
										className: `min-h-[38px] rounded-lg font-label text-label-md border transition-colors ${newMaxGuests === count ? "bg-light-primary text-light-on-primary border-light-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant"}`,
										children: count === 0 ? "Solo" : `${count}`
									}, count))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: newMaxGuests === 0 ? "Mode solo: 1 layar penuh hanya untuk pemilik room." : `Layar panggung akan terbagi otomatis sesuai tamu yang bergabung (1 Pemilik Room + hingga ${newMaxGuests} Tamu, maks. 6 layar dalam 1 frame).`
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Mengundang Tamu (Opsional)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 40,
										value: inviteDraft,
										onChange: (e) => setInviteDraft(e.target.value),
										onKeyDown: (e) => {
											if (e.key === "Enter") {
												e.preventDefault();
												handleAddInviteChip();
											}
										},
										placeholder: "Ketik nama atau @username tamu...",
										className: "flex-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: handleAddInviteChip,
										className: "min-h-[36px] px-gutter-md rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-md",
										children: "Undang"
									})]
								}),
								newInvitedGuests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-gutter-xs pt-1",
									children: newInvitedGuests.map((guestName) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
										children: [guestName, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": `Hapus undangan ${guestName}`,
											onClick: () => setNewInvitedGuests((prev) => prev.filter((g) => g !== guestName)),
											className: "ml-0.5",
											children: "×"
										})]
									}, guestName))
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Hubungkan Playlist Lagu (Pribadi / Publik)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlaylistSearchFilterBar, {
									compact: true,
									searchQuery: createPlaylistSearch,
									onSearchChange: setCreatePlaylistSearch,
									visibilityFilter: createPlaylistFilter,
									onVisibilityChange: setCreatePlaylistFilter,
									counts: playlistCounts,
									placeholder: "Cari playlist untuk room podcast...",
									ariaLabel: "Filter playlist musik saat membuat podcast"
								}),
								filteredCreatePlaylists.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1",
									children: "Tidak ada playlist yang cocok dengan kata kunci atau filter tersebut."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": "Pilih playlist lagu podcast",
									value: filteredCreatePlaylists.some((pl) => pl.id === newLinkedPlaylistId) ? newLinkedPlaylistId : filteredCreatePlaylists[0]?.id || "",
									onChange: (e) => setNewLinkedPlaylistId(e.target.value),
									className: "w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary",
									children: filteredCreatePlaylists.map((pl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: pl.id,
										children: [
											pl.name,
											" · ",
											pl.visibility === "publik" ? "Publik" : "Pribadi",
											" (",
											pl.songsCountLabel,
											")"
										]
									}, pl.id))
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-gutter-sm cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: newAllowGuestRequests,
									onChange: (e) => setNewAllowGuestRequests(e.target.checked),
									className: "mt-1 h-4 w-4 accent-light-primary"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
									children: "Izinkan & terima tamu pengguna lain untuk meminta bergabung ke layar saat siaran berlangsung"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-gutter-sm cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: startLiveNow,
									onChange: (e) => setStartLiveNow(e.target.checked),
									className: "mt-1 h-4 w-4 accent-light-primary"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
									children: "Langsung mulai siaran Live sekarang setelah room dibuat"
								})]
							})]
						}),
						!startLiveNow && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Jadwal Siaran"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: newSchedule,
								onChange: (e) => setNewSchedule(e.target.value),
								placeholder: "Contoh: Malam ini · 21:00 WIB",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: [
								"Uji suara mikrofon, sound system, dan kontrol tamu lanjutan dapat diakses kapan saja melalui menu ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Pengaturan" }),
								"."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => void handlePublish(),
							className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
							children: startLiveNow ? "Buat Room & Mulai Live" : "Jadwalkan & Publikasikan"
						})
					]
				})
			})
		]
	});
}
export { PodcastScreen };
