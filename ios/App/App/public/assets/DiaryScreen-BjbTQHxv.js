import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { f as getDiaryImage, n as getMoodOption, o as ResilientImage, t as MOOD_OPTIONS } from "./index-RE72Vaql.js";
import { t as RandomSpotlightBanner } from "./RandomSpotlightBanner-BKUDjDqO.js";
import { t as compressImageFileToDataUrl } from "./imageUpload-3Fz9oHJK.js";
import { n as buildWsUrl, r as startMic16kCapture } from "./liveAudioClient-BDx-uCmr.js";
// src/screens/DiaryScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function fileToBase64(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = typeof reader.result === "string" ? reader.result : "";
			resolve(result.includes(",") ? result.split(",")[1] : result);
		};
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Gagal membaca berkas audio."));
		reader.readAsDataURL(file);
	});
}
function DiaryScreen({ userUid, diaries, spotlightOffer, spotlightFeedback, onNavigate, onToggleFavorite, onCreateDiary, onUpdateDiary, onDeleteDiary, onAcceptSpotlight, onRejectSpotlight, onRerollSpotlight, onRespondEntrySpotlight }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("pribadi");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [selectedMood, setSelectedMood] = (0, import_react.useState)("all");
	const [showNewModal, setShowNewModal] = (0, import_react.useState)(false);
	const [selectedEntry, setSelectedEntry] = (0, import_react.useState)(null);
	const [isEditingSelected, setIsEditingSelected] = (0, import_react.useState)(false);
	const [editDraftContent, setEditDraftContent] = (0, import_react.useState)("");
	const [editDraftVis, setEditDraftVis] = (0, import_react.useState)("pribadi");
	const [editDraftMood, setEditDraftMood] = (0, import_react.useState)("tenang");
	const [editDraftImageUrl, setEditDraftImageUrl] = (0, import_react.useState)(void 0);
	const [editDraftAllowSpotlight, setEditDraftAllowSpotlight] = (0, import_react.useState)(true);
	const [newContent, setNewContent] = (0, import_react.useState)("");
	const [newVisibility, setNewVisibility] = (0, import_react.useState)("pribadi");
	const [newMood, setNewMood] = (0, import_react.useState)("tenang");
	const [newImageUrl, setNewImageUrl] = (0, import_react.useState)(void 0);
	const [newAllowSpotlight, setNewAllowSpotlight] = (0, import_react.useState)(true);
	const [imageUploading, setImageUploading] = (0, import_react.useState)(false);
	const [imageError, setImageError] = (0, import_react.useState)(null);
	const [confirmDeleteDiaryId, setConfirmDeleteDiaryId] = (0, import_react.useState)(null);
	const [previewPhoto, setPreviewPhoto] = (0, import_react.useState)(null);
	const [isLiveDictating, setIsLiveDictating] = (0, import_react.useState)(false);
	const [isConnectingDictation, setIsConnectingDictation] = (0, import_react.useState)(false);
	const [interimText, setInterimText] = (0, import_react.useState)("");
	const [isUploadingAudio, setIsUploadingAudio] = (0, import_react.useState)(false);
	const [transcribeError, setTranscribeError] = (0, import_react.useState)(null);
	const wsRef = (0, import_react.useRef)(null);
	const stopMicRef = (0, import_react.useRef)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const newPhotoInputRef = (0, import_react.useRef)(null);
	const editPhotoInputRef = (0, import_react.useRef)(null);
	const stopLiveDictation = (0, import_react.useCallback)(() => {
		stopMicRef.current?.();
		stopMicRef.current = null;
		if (wsRef.current) {
			try {
				wsRef.current.close();
			} catch {}
			wsRef.current = null;
		}
		setIsLiveDictating(false);
		setIsConnectingDictation(false);
		setInterimText("");
	}, []);
	(0, import_react.useEffect)(() => {
		return () => {
			stopLiveDictation();
		};
	}, [stopLiveDictation]);
	(0, import_react.useEffect)(() => {
		if (!previewPhoto) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") setPreviewPhoto(null);
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [previewPhoto]);
	const startLiveDictation = async () => {
		stopLiveDictation();
		setTranscribeError(null);
		setIsConnectingDictation(true);
		try {
			const ws = new WebSocket(buildWsUrl("/ws/transcribe-live"));
			wsRef.current = ws;
			ws.onmessage = (event) => {
				try {
					const msg = JSON.parse(event.data);
					if (msg.type === "ready") {
						setIsConnectingDictation(false);
						setIsLiveDictating(true);
					} else if (msg.type === "interimTranscript" && msg.text) setInterimText(msg.text);
					else if (msg.type === "transcript" && msg.text) {
						setInterimText("");
						setNewContent((prev) => {
							return `${prev}${prev.trim().length > 0 && !prev.endsWith(" ") && !prev.endsWith("\n") ? " " : ""}${msg.text}`;
						});
					} else if (msg.type === "error" && msg.message) {
						setTranscribeError(msg.message);
						stopLiveDictation();
					} else if (msg.type === "closed") stopLiveDictation();
				} catch {}
			};
			ws.onerror = () => {
				setTranscribeError("Gagal menghubungkan transkripsi suara langsung.");
				stopLiveDictation();
			};
			ws.onopen = async () => {
				try {
					const stopCapture = await startMic16kCapture((base64Audio) => {
						if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ audio: base64Audio }));
					});
					stopMicRef.current = stopCapture;
				} catch (err) {
					setTranscribeError(err instanceof Error ? err.message : "Tidak dapat mengakses mikrofon. Pastikan izin mikrofon aktif.");
					stopLiveDictation();
				}
			};
		} catch (err) {
			setTranscribeError(err instanceof Error ? err.message : "Gagal memulai dikte suara.");
			stopLiveDictation();
		}
	};
	const handleAudioFileUpload = async (file) => {
		setTranscribeError(null);
		setIsUploadingAudio(true);
		try {
			if (file.size > 0xa00000) throw new Error("Ukuran berkas audio maksimal 10 MB.");
			const audioBase64 = await fileToBase64(file);
			const mimeType = file.type && file.type.startsWith("audio/") ? file.type : "audio/mpeg";
			const response = await fetch("/api/transcribe", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					audioBase64,
					mimeType
				})
			});
			const payload = await response.json();
			if (!response.ok || !payload.transcript) throw new Error(payload.error || "Gagal mengubah rekaman suara menjadi teks.");
			setNewContent((prev) => {
				return `${prev}${prev.trim().length > 0 ? "\n" : ""}${payload.transcript}`;
			});
		} catch (err) {
			setTranscribeError(err instanceof Error ? err.message : "Gagal membaca berkas audio.");
		} finally {
			setIsUploadingAudio(false);
		}
	};
	const isEntryOwnedByUser = (entry) => entry.authorId === userUid || entry.authorId === "me" || entry.authorId === "local-dreamer" || entry.authorId === "seed";
	const handleDiaryPhotoSelect = async (file, target) => {
		setImageError(null);
		setImageUploading(true);
		try {
			const dataUrl = await compressImageFileToDataUrl(file);
			if (target === "new") setNewImageUrl(dataUrl);
			else setEditDraftImageUrl(dataUrl);
		} catch (err) {
			setImageError(err instanceof Error ? err.message : "Gagal memproses foto.");
		} finally {
			setImageUploading(false);
		}
	};
	const normalizedQuery = searchQuery.trim().toLowerCase();
	const hasActiveFilter = selectedMood !== "all" || normalizedQuery.length > 0;
	const filtered = diaries.filter((d) => {
		if (!(activeTab === "pribadi" ? d.visibility === "pribadi" : activeTab === "publik" ? d.visibility === "publik" : d.isFavorite)) return false;
		const moodMeta = getMoodOption(d.mood, `${d.title} ${d.content}`);
		if (selectedMood !== "all" && moodMeta.id !== selectedMood) return false;
		if (normalizedQuery) {
			if (!`${d.title} ${d.content} ${d.authorName} ${moodMeta.label} ${moodMeta.emoji}`.toLowerCase().includes(normalizedQuery)) return false;
		}
		return true;
	});
	const featuredEntry = filtered.find((d) => d.imageDataUrl || d.imageKey === "sunset") || filtered[0];
	const secondaryEntries = filtered.filter((d) => d.id !== featuredEntry?.id);
	const featuredMood = featuredEntry ? getMoodOption(featuredEntry.mood, `${featuredEntry.title} ${featuredEntry.content}`) : null;
	const handleSave = async () => {
		stopLiveDictation();
		const trimmed = newContent.trim();
		if (!trimmed) return;
		await onCreateDiary({
			title: trimmed.split("\n")[0].slice(0, 80),
			content: trimmed,
			visibility: newVisibility,
			mood: newMood,
			imageDataUrl: newImageUrl,
			allowRandomSpotlight: newAllowSpotlight
		});
		setNewContent("");
		setNewMood("tenang");
		setNewImageUrl(void 0);
		setNewAllowSpotlight(true);
		setImageError(null);
		setShowNewModal(false);
		setActiveTab(newVisibility);
	};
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
						className: "inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "arrow_back"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
						children: "Diary Pribadi"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: "Tulis, ceritakan lewat suara, atau unggah memo hatimu"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden md:flex items-center gap-gutter-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setShowNewModal(true);
							startLiveDictation();
						},
						className: "inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shadow-sm hover:opacity-90",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							"aria-hidden": "true",
							children: "mic"
						}), "Curhat Suara"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowNewModal(true),
						className: "inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							"aria-hidden": "true",
							children: "add"
						}), "Tulis Diary"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-5xl w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RandomSpotlightBanner, {
						offer: spotlightOffer,
						lastFeedback: spotlightFeedback,
						onAccept: onAcceptSpotlight,
						onReject: onRejectSpotlight,
						onReroll: onRerollSpotlight,
						onNavigateToResult: (target) => onNavigate("tantangan", { tantanganTab: target })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "tablist",
						"aria-label": "Filter Diary",
						className: "grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-md",
						children: [
							"pribadi",
							"publik",
							"favorit"
						].map((tab) => {
							const isSelected = activeTab === tab;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								role: "tab",
								type: "button",
								"aria-selected": isSelected,
								onClick: () => setActiveTab(tab),
								className: `min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${isSelected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md whitespace-nowrap",
									children: tab === "pribadi" ? "Pribadi" : tab === "publik" ? "Publik" : "Favorit"
								})
							}, tab);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": "Pencarian dan Filter Suasana Hati",
						className: "flex flex-col gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative max-w-xl",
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
									placeholder: "Cari judul, isi catatan, atau suasana hati...",
									"aria-label": "Cari catatan diary",
									className: "w-full min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-10 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
								}),
								searchQuery && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": "Hapus pencarian",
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
							"aria-label": "Filter kategori emoji dan suasana hati",
							className: "flex flex-wrap items-center gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": selectedMood === "all",
								onClick: () => setSelectedMood("all"),
								className: `min-h-[40px] px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors ${selectedMood === "all" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
								children: "Semua Mood"
							}), MOOD_OPTIONS.map((mood) => {
								const isActive = selectedMood === mood.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": isActive,
									onClick: () => setSelectedMood((prev) => prev === mood.id ? "all" : mood.id),
									className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: mood.emoji
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mood.label })]
								}, mood.id);
							})]
						})]
					}),
					filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary",
								"aria-hidden": "true",
								children: hasActiveFilter ? "search_off" : "menu_book"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: hasActiveFilter ? "Tidak ada diary yang cocok" : "Belum ada catatan di kategori ini"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: hasActiveFilter ? "Coba ubah kata kunci pencarian atau pilih kategori suasana hati lainnya." : "Mulai tulis atau rekam suaramu hari ini untuk menyimpannya dengan aman di sini."
							}),
							hasActiveFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setSearchQuery("");
									setSelectedMood("all");
								},
								className: "mt-1 min-h-[44px] px-gutter-lg py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
								children: "Reset Filter"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
						children: [featuredEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "lg:col-span-6 relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-inverse-surface",
							children: [featuredEntry.imageDataUrl || getDiaryImage(featuredEntry.imageKey) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
								src: featuredEntry.imageDataUrl || getDiaryImage(featuredEntry.imageKey),
								alt: featuredEntry.title,
								fallbackIcon: "wb_twilight",
								className: "w-full h-56 md:h-64 object-cover"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-full h-56 md:h-64 bg-gradient-to-br from-light-primary to-light-primary-container" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex flex-col justify-end p-gutter-lg gap-gutter-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setSelectedEntry(featuredEntry),
										className: "text-left font-title text-title-md text-white text-pretty hover:underline",
										children: featuredEntry.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between pt-gutter-xs gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-body text-body-sm text-white/90 tabular-nums",
											children: [
												featuredMood ? `${featuredMood.emoji} ${featuredMood.label} · ` : "",
												featuredEntry.dateLabel,
												featuredEntry.randomSpotlightStatus === "accepted" ? " · Tampil di Komunitas" : featuredEntry.randomSpotlightStatus === "rejected" ? " · Privat Tetap" : ""
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [isEntryOwnedByUser(featuredEntry) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Hapus catatan diary",
												onClick: () => setConfirmDeleteDiaryId((prev) => prev === featuredEntry.id ? null : featuredEntry.id),
												className: "w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-red-500/70 transition-colors",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "delete"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Sukai catatan diary",
												onClick: () => onToggleFavorite(featuredEntry.id),
												className: `w-10 h-10 rounded-full bg-white/20 flex items-center justify-center transition-colors ${featuredEntry.isFavorite ? "text-accent-container" : "text-white"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-title-md ${featuredEntry.isFavorite ? "material-symbols-filled" : ""}`,
													"aria-hidden": "true",
													children: featuredEntry.isFavorite ? "favorite" : "favorite_border"
												})
											})]
										})]
									}),
									confirmDeleteDiaryId === featuredEntry.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-md bg-black/80 px-gutter-sm py-gutter-xs flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm text-white",
											children: "Hapus diary ini?"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setConfirmDeleteDiaryId(null),
												className: "px-2.5 py-1 rounded-full bg-white/20 text-white font-label text-label-sm",
												children: "Batal"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: async () => {
													await onDeleteDiary(featuredEntry.id);
													setConfirmDeleteDiaryId(null);
												},
												className: "px-2.5 py-1 rounded-full bg-red-600 text-white font-label text-label-sm",
												children: "Ya, Hapus"
											})]
										})]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-6 flex flex-col gap-gutter-md",
							children: secondaryEntries.map((entry) => {
								const imgUrl = entry.imageDataUrl || getDiaryImage(entry.imageKey);
								const entryMood = getMoodOption(entry.mood, `${entry.title} ${entry.content}`);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setSelectedEntry(entry),
											className: "flex-1 flex items-center gap-gutter-md text-left min-w-0",
											children: [imgUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
												src: imgUrl,
												alt: entry.title,
												fallbackIcon: "edit_note",
												className: "w-20 h-20 rounded-md object-cover shrink-0"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-20 h-20 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center shrink-0",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary",
													"aria-hidden": "true",
													children: "edit_note"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 flex flex-col gap-gutter-xs min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-pretty line-clamp-2",
													children: entry.title
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
													children: [
														entryMood.emoji,
														" ",
														entryMood.label,
														" · ",
														entry.dateLabel,
														entry.randomSpotlightStatus === "accepted" ? " · Disetujui Komunitas" : entry.randomSpotlightStatus === "rejected" ? " · Acak Ditolak" : ""
													]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1 shrink-0",
											children: [isEntryOwnedByUser(entry) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Hapus catatan",
												onClick: () => setConfirmDeleteDiaryId((prev) => prev === entry.id ? null : entry.id),
												className: "w-10 h-10 rounded-full flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container/40",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "delete"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": "Sukai catatan",
												onClick: () => onToggleFavorite(entry.id),
												className: `w-10 h-10 rounded-full flex items-center justify-center ${entry.isFavorite ? "text-accent" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-title-md ${entry.isFavorite ? "material-symbols-filled" : ""}`,
													"aria-hidden": "true",
													children: entry.isFavorite ? "favorite" : "favorite_border"
												})
											})]
										})]
									}), confirmDeleteDiaryId === entry.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-md bg-light-error-container/50 text-light-on-error-container px-gutter-sm py-gutter-xs flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm",
											children: "Hapus catatan diary ini?"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setConfirmDeleteDiaryId(null),
												className: "px-2.5 py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm",
												children: "Batal"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: async () => {
													await onDeleteDiary(entry.id);
													setConfirmDeleteDiaryId(null);
												},
												className: "px-2.5 py-1 rounded-full bg-light-error text-white font-label text-label-sm",
												children: "Ya, Hapus"
											})]
										})]
									})]
								}, entry.id);
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": "Tulis diary baru",
				onClick: () => setShowNewModal(true),
				className: "md:hidden fixed bottom-20 right-4 z-20 w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-md flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined text-headline-lg",
					"aria-hidden": "true",
					children: "add"
				})
			}),
			showNewModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "diary-modal-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								id: "diary-modal-title",
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Tulis Diary Baru"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => {
									stopLiveDictation();
									setImageError(null);
									setShowNewModal(false);
								},
								className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-gutter-xs p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high",
							children: ["pribadi", "publik"].map((vis) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setNewVisibility(vis),
								className: `py-1.5 rounded-full font-label text-label-md transition-colors ${newVisibility === vis ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
								children: vis === "pribadi" ? "Pribadi" : "Publik"
							}, vis))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Suasana Hati"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-gutter-xs",
								children: MOOD_OPTIONS.map((mood) => {
									const isActive = newMood === mood.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": isActive,
										onClick: () => setNewMood(mood.id),
										className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: mood.emoji
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mood.label })]
									}, mood.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isConnectingDictation,
									onClick: () => {
										if (isLiveDictating) stopLiveDictation();
										else startLiveDictation();
									},
									className: `min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors ${isLiveDictating ? "bg-accent text-on-accent" : "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: isLiveDictating ? "stop_circle" : "mic"
									}), isConnectingDictation ? "Menghubungkan..." : isLiveDictating ? "Berhenti Dikte" : "Dikte Suara"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isUploadingAudio,
									onClick: () => fileInputRef.current?.click(),
									className: "min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: "audio_file"
									}), isUploadingAudio ? "Mentranskripsi..." : "Audio"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: fileInputRef,
									type: "file",
									accept: "audio/*",
									className: "hidden",
									onChange: (e) => {
										const file = e.target.files?.[0];
										e.target.value = "";
										if (file) handleAudioFileUpload(file);
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: imageUploading,
									onClick: () => newPhotoInputRef.current?.click(),
									className: "min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: "add_photo_alternate"
									}), imageUploading ? "Memproses..." : newImageUrl ? "Ganti Foto" : "Upload Foto"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: newPhotoInputRef,
									type: "file",
									accept: "image/*",
									className: "hidden",
									onChange: (e) => {
										const file = e.target.files?.[0];
										e.target.value = "";
										if (file) handleDiaryPhotoSelect(file, "new");
									}
								})
							]
						}),
						interimText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-body text-body-sm italic text-light-primary dark:text-dark-primary px-1",
							children: [
								"Mendengarkan: “",
								interimText,
								"”"
							]
						}),
						(transcribeError || imageError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-xs",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm",
								children: transcribeError || imageError
							})
						}),
						newImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: newImageUrl,
								alt: "Pratinjau foto diary",
								className: "w-full max-h-48 object-cover"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setNewImageUrl(void 0),
								className: "absolute top-2 right-2 px-gutter-sm py-1 rounded-full bg-black/70 text-white font-label text-label-sm",
								children: "Hapus Foto"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 5,
							value: newContent,
							onChange: (e) => setNewContent(e.target.value),
							placeholder: "Ceritakan perasaanmu hari ini, atau ketuk Dikte Suara untuk berbicara...",
							className: "w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: newAllowSpotlight,
								onChange: (e) => setNewAllowSpotlight(e.target.checked),
								className: "mt-1 rounded-sm text-light-primary"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Izinkan sistem mengusulkan isi diary ini secara acak untuk Tantangan Harian atau Jejak Pendapat (anonim & menunggu persetujuanmu)."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !newContent.trim() || imageUploading,
							onClick: () => void handleSave(),
							className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50",
							children: "Simpan Catatan"
						})
					]
				})
			}),
			selectedEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
							children: (() => {
								const selectedMoodMeta = getMoodOption(selectedEntry.mood, `${selectedEntry.title} ${selectedEntry.content}`);
								return `${selectedMoodMeta.emoji} ${selectedMoodMeta.label} · ${selectedEntry.dateLabel} · ${selectedEntry.visibility === "pribadi" ? "Pribadi" : "Publik"} · ${selectedEntry.authorName}`;
							})()
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup",
							onClick: () => {
								setSelectedEntry(null);
								setIsEditingSelected(false);
								setImageError(null);
							},
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}), isEditingSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-gutter-xs p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high",
								children: ["pribadi", "publik"].map((vis) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setEditDraftVis(vis),
									className: `py-1.5 rounded-full font-label text-label-md transition-colors ${editDraftVis === vis ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
									children: vis === "pribadi" ? "Pribadi" : "Publik"
								}, vis))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Suasana Hati"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-gutter-xs",
									children: MOOD_OPTIONS.map((mood) => {
										const isActive = editDraftMood === mood.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-pressed": isActive,
											onClick: () => setEditDraftMood(mood.id),
											className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: mood.emoji
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mood.label })]
										}, mood.id);
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: imageUploading,
										onClick: () => editPhotoInputRef.current?.click(),
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "add_photo_alternate"
										}), imageUploading ? "Memproses..." : editDraftImageUrl ? "Ganti Foto" : "Upload Foto"]
									}),
									editDraftImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditDraftImageUrl(""),
										className: "px-gutter-sm py-1 rounded-full text-light-error font-label text-label-sm",
										children: "Hapus Foto"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: editPhotoInputRef,
										type: "file",
										accept: "image/*",
										className: "hidden",
										onChange: (e) => {
											const file = e.target.files?.[0];
											e.target.value = "";
											if (file) handleDiaryPhotoSelect(file, "edit");
										}
									})
								]
							}),
							editDraftImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: editDraftImageUrl,
									alt: "Foto diary",
									className: "w-full max-h-48 object-cover"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 5,
								value: editDraftContent,
								onChange: (e) => setEditDraftContent(e.target.value),
								className: "w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: editDraftAllowSpotlight,
									onChange: (e) => setEditDraftAllowSpotlight(e.target.checked),
									className: "mt-1 rounded-sm text-light-primary"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Izinkan dipilih acak sistem untuk Tantangan Harian / Jejak Pendapat"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setIsEditingSelected(false),
									className: "flex-1 min-h-[44px] py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md",
									children: "Batal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: async () => {
										const trimmed = editDraftContent.trim();
										if (!trimmed) return;
										const firstLine = trimmed.split("\n")[0].slice(0, 80);
										await onUpdateDiary(selectedEntry.id, {
											title: firstLine,
											content: trimmed,
											visibility: editDraftVis,
											mood: editDraftMood,
											imageDataUrl: editDraftImageUrl,
											allowRandomSpotlight: editDraftAllowSpotlight
										});
										setSelectedEntry({
											...selectedEntry,
											title: firstLine,
											content: trimmed,
											visibility: editDraftVis,
											mood: editDraftMood,
											imageDataUrl: editDraftImageUrl || void 0,
											allowRandomSpotlight: editDraftAllowSpotlight
										});
										setIsEditingSelected(false);
									},
									className: "flex-1 min-h-[44px] py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md",
									children: "Simpan"
								})]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						(selectedEntry.imageDataUrl || getDiaryImage(selectedEntry.imageKey)) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setPreviewPhoto({
								src: selectedEntry.imageDataUrl || getDiaryImage(selectedEntry.imageKey),
								title: selectedEntry.title
							}),
							"aria-label": `Lihat foto ${selectedEntry.title} ke layar penuh`,
							className: "relative w-full rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant cursor-zoom-in group block text-left",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
								src: selectedEntry.imageDataUrl || getDiaryImage(selectedEntry.imageKey),
								alt: selectedEntry.title,
								fallbackIcon: "image",
								className: "w-full max-h-60 object-cover group-hover:scale-[1.01] transition-transform duration-300"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-xs",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "fullscreen"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
							children: selectedEntry.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-pre-wrap",
							children: selectedEntry.content
						}),
						isEntryOwnedByUser(selectedEntry) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Pilihan Acak Sistem (Tantangan Harian / Jejak Pendapat)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: selectedEntry.randomSpotlightStatus === "accepted" ? `Sudah diterima untuk ${selectedEntry.spotlightTarget === "polling" ? "Jejak Pendapat" : "Tantangan Harian"} (anonim).` : selectedEntry.randomSpotlightStatus === "rejected" ? "Saat ini ditolak agar tetap privat untukmu sendiri." : "Belum diputuskan. Kamu dapat menerima atau menolak isi diary ini diposting acak oleh sistem."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: async () => {
												await onRespondEntrySpotlight("diary", selectedEntry.id, "accept", "tantangan");
												setSelectedEntry({
													...selectedEntry,
													allowRandomSpotlight: true,
													randomSpotlightStatus: "accepted",
													spotlightTarget: "tantangan"
												});
											},
											className: "px-gutter-sm py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm",
											children: "Terima ke Tantangan"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: async () => {
												await onRespondEntrySpotlight("diary", selectedEntry.id, "accept", "polling");
												setSelectedEntry({
													...selectedEntry,
													allowRandomSpotlight: true,
													randomSpotlightStatus: "accepted",
													spotlightTarget: "polling"
												});
											},
											className: "px-gutter-sm py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm",
											children: "Terima ke Polling"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: async () => {
												await onRespondEntrySpotlight("diary", selectedEntry.id, "reject");
												setSelectedEntry({
													...selectedEntry,
													allowRandomSpotlight: false,
													randomSpotlightStatus: "rejected"
												});
											},
											className: "px-gutter-sm py-1.5 rounded-full border border-light-outline-variant text-light-error font-label text-label-sm",
											children: "Tolak"
										})
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setEditDraftContent(selectedEntry.content);
									setEditDraftVis(selectedEntry.visibility);
									setEditDraftMood(getMoodOption(selectedEntry.mood, `${selectedEntry.title} ${selectedEntry.content}`).id);
									setEditDraftImageUrl(selectedEntry.imageDataUrl);
									setEditDraftAllowSpotlight(selectedEntry.allowRandomSpotlight !== false);
									setIsEditingSelected(true);
								},
								className: "inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md min-h-[36px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "edit"
								}), "Edit"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: async () => {
									await onDeleteDiary(selectedEntry.id);
									setSelectedEntry(null);
								},
								className: "inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md min-h-[36px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "delete"
								}), "Hapus"]
							})]
						})] })
					] })]
				})
			}),
			previewPhoto && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 bg-black/95 backdrop-blur-xs flex flex-col items-center justify-center p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Pratinjau foto diary layar penuh",
				onClick: () => setPreviewPhoto(null),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-4xl flex items-center justify-between gap-4 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-title text-title-md text-white truncate",
						children: previewPhoto.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Tutup pratinjau layar penuh",
						onClick: () => setPreviewPhoto(null),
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
						src: previewPhoto.src,
						alt: previewPhoto.title,
						fallbackIcon: "image",
						className: "max-w-full max-h-[80vh] w-auto h-auto rounded-lg object-contain shadow-2xl"
					})
				})]
			})
		]
	});
}
export { DiaryScreen };
