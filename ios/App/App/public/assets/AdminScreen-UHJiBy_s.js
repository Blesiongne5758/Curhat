import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { _ as getPetImage, b as ChristmasFestiveBanner, c as ADMIN_USER_LIST, d as PETSHOP_CATEGORY_OPTIONS, f as PET_CATEGORY_OPTIONS, g as getPetCategory, i as NeonHeartLoader, l as INITIAL_CHRISTMAS_SETTINGS, p as formatRupiah, s as ResilientImage, v as getPetshopProductImage, x as getChristmasStatusSummary } from "./index-DVHQiREB.js";
import { t as QrProductPrintModal } from "./QrProductPrintModal-ncFbrWTR.js";
import { t as compressImageFileToDataUrl } from "./imageUpload-3Fz9oHJK.js";
// src/components/AdminChristmasSettingsPanel.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var EFFECT_STYLE_OPTIONS = [
	{
		id: "snowfall",
		label: "Hujan Salju",
		desc: "Butiran salju lembut & debu emas di seluruh Beranda.",
		icon: "ac_unit"
	},
	{
		id: "twinkle_lights",
		label: "Lampu Berkelip",
		desc: "Untaian lampu Natal & ranting cemara di bagian atas.",
		icon: "wb_twilight"
	},
	{
		id: "festive_complete",
		label: "Paket Lengkap",
		desc: "Salju lembut, lampu berkelip, cemara, & kereta Santa.",
		icon: "park"
	}
];
var INTENSITY_OPTIONS = [
	{
		id: "subtle",
		label: "Lembut",
		desc: "Tenang & minimalis"
	},
	{
		id: "moderate",
		label: "Sedang",
		desc: "Seimbang & hangat"
	},
	{
		id: "merry",
		label: "Meriah",
		desc: "Salju lebih lebat"
	}
];
function AdminChristmasSettingsPanel({ settings, onSave }) {
	const [draft, setDraft] = (0, import_react.useState)(settings);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [savedNotice, setSavedNotice] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setDraft(settings);
	}, [settings]);
	const statusSummary = (0, import_react.useMemo)(() => getChristmasStatusSummary(draft), [draft]);
	const handleSaveClick = async () => {
		if (saving) return;
		setSaving(true);
		setSavedNotice(false);
		try {
			await onSave({
				...draft,
				headlineText: draft.headlineText.trim() || INITIAL_CHRISTMAS_SETTINGS.headlineText,
				subtextText: draft.subtextText.trim() || INITIAL_CHRISTMAS_SETTINGS.subtextText,
				startDate: draft.startDate?.trim() || "",
				endDate: draft.endDate?.trim() || ""
			});
			setSavedNotice(true);
			window.setTimeout(() => setSavedNotice(false), 2600);
		} finally {
			setSaving(false);
		}
	};
	const handleResetDefault = () => {
		setDraft({ ...INITIAL_CHRISTMAS_SETTINGS });
		setSavedNotice(false);
	};
	const toggleField = (key) => {
		setDraft((prev) => ({
			...prev,
			[key]: !prev[key]
		}));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-gutter-lg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${statusSummary.active ? "bg-[#274E2E]/15 text-[#274E2E] dark:bg-[#3A6B43]/30 dark:text-[#A7F3D0]" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-headline-md",
							"aria-hidden": "true",
							children: "park"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Pengaturan Animasi Tema Christmas"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusSummary.active ? "bg-success-container text-on-success-container" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
								children: statusSummary.label
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: statusSummary.detail
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "switch",
					"aria-checked": draft.enabled,
					onClick: () => toggleField("enabled"),
					className: `min-h-[44px] px-gutter-lg py-2 rounded-full font-label text-label-md inline-flex items-center justify-center gap-2 shrink-0 transition-colors ${draft.enabled ? "bg-[#274E2E] text-white dark:bg-[#3A6B43]" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: draft.enabled ? "toggle_on" : "toggle_off"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: draft.enabled ? "Tema Natal Aktif" : "Tema Natal Nonaktif" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "flex flex-col gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
						children: "Pratinjau Langsung di Beranda"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: draft.enabled ? draft.showSantaSleigh && draft.effectStyle === "festive_complete" ? "Termasuk untaian lampu & kereta Santa" : "Sesuai gaya efek yang dipilih" : "Dekorasi sedang dimatikan"
					})]
				}), draft.enabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasFestiveBanner, {
					settings: draft,
					compactPreview: true
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-sm",
					children: "Aktifkan sakelar \"Tema Natal Aktif\" di atas untuk melihat pratinjau animasi Natal dan banner Beranda."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
						children: "Gaya Animasi Dekorasi"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: "Menghiasi Welcome, Beranda, Curhat, Diary, Profil, Petshop, dan Pets Adoption."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-col gap-gutter-sm",
						role: "radiogroup",
						"aria-label": "Gaya animasi Natal",
						children: EFFECT_STYLE_OPTIONS.map((opt) => {
							const selected = draft.effectStyle === opt.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "radio",
								"aria-checked": selected,
								onClick: () => setDraft((prev) => ({
									...prev,
									effectStyle: opt.id
								})),
								className: `min-h-[44px] w-full text-left rounded-xl p-gutter-md border transition-colors flex items-start gap-gutter-sm ${selected ? "border-light-primary dark:border-dark-primary bg-light-secondary-container/40 dark:bg-dark-secondary-container/35" : "border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `material-symbols-outlined text-title-lg mt-0.5 ${selected ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
									"aria-hidden": "true",
									children: opt.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface",
										children: opt.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: opt.desc
									})]
								})]
							}, opt.id);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
							children: "Intensitas & Elemen Tambahan"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Atur kepadatan salju serta ornamen pendukung agar tetap nyaman dibaca."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Intensitas Salju & Kilau"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-gutter-xs",
								role: "radiogroup",
								"aria-label": "Intensitas animasi Natal",
								children: INTENSITY_OPTIONS.map((item) => {
									const selected = draft.intensity === item.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "radio",
										"aria-checked": selected,
										onClick: () => setDraft((prev) => ({
											...prev,
											intensity: item.id
										})),
										className: `min-h-[48px] px-gutter-sm py-2 rounded-xl border text-center transition-colors flex flex-col items-center justify-center ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: item.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-[11px] opacity-85",
											children: item.desc
										})]
									}, item.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs pt-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: "Tampilkan Kartu Ucapan Natal (Beranda)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Pohon Natal animasi, pemutar melodi lembut, dan pintasan Elora di Beranda saja."
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: draft.showFestiveBanner,
										onChange: () => toggleField("showFestiveBanner"),
										className: "w-5 h-5 accent-light-primary shrink-0"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: "Ranting Cemara & Buah Holly"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Hiasan daun pinus di bagian paling atas halaman Beranda."
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: draft.showPineGarland,
										onChange: () => toggleField("showPineGarland"),
										className: "w-5 h-5 accent-light-primary shrink-0"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: "Siluet Kereta Santa Melintas"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Muncul perlahan di langit Beranda saat memakai Paket Lengkap."
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: draft.showSantaSleigh,
										onChange: () => toggleField("showSantaSleigh"),
										className: "w-5 h-5 accent-light-primary shrink-0"
									})]
								})
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
						children: "Pesan Ucapan & Penjadwalan Otomatis"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: "Sesuaikan teks salam Natal dan rentang tanggal tampil (opsional — kosongkan tanggal jika ingin selalu aktif saat sakelar menyala)."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Judul Ucapan Natal (maks. 100 karakter)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 100,
								value: draft.headlineText,
								onChange: (e) => setDraft((prev) => ({
									...prev,
									headlineText: e.target.value
								})),
								placeholder: INITIAL_CHRISTMAS_SETTINGS.headlineText,
								className: "min-h-[44px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Mulai Tanggal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: draft.startDate || "",
									onChange: (e) => setDraft((prev) => ({
										...prev,
										startDate: e.target.value
									})),
									className: "min-h-[44px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Sampai Tanggal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: draft.endDate || "",
									onChange: (e) => setDraft((prev) => ({
										...prev,
										endDate: e.target.value
									})),
									className: "min-h-[44px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
								})]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
							children: "Subteks Hangat (maks. 220 karakter)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							maxLength: 220,
							value: draft.subtextText,
							onChange: (e) => setDraft((prev) => ({
								...prev,
								subtextText: e.target.value
							})),
							placeholder: INITIAL_CHRISTMAS_SETTINGS.subtextText,
							className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-gutter-sm pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleResetDefault,
								className: "min-h-[44px] px-gutter-md py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors",
								children: "Reset Default"
							}), (draft.startDate || draft.endDate) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setDraft((prev) => ({
									...prev,
									startDate: "",
									endDate: ""
								})),
								className: "min-h-[44px] px-gutter-md py-2 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors",
								children: "Hapus Batas Tanggal"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-gutter-sm",
							children: [savedNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								role: "status",
								className: "font-label text-label-md text-light-primary dark:text-dark-primary",
								children: "Pengaturan Natal tersimpan!"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: () => void handleSaveClick(),
								className: "min-h-[44px] px-gutter-xl py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity disabled:opacity-60",
								children: saving ? "Menyimpan..." : "Simpan Pengaturan Natal"
							})]
						})]
					})
				]
			})
		]
	});
}
// src/screens/AdminScreen.tsx
var FEE_OPTIONS = [
	"Rp 0",
	"Rp 10.000",
	"Rp 25.000",
	"Rp 50.000"
];
var ORDER_STATUS_OPTIONS = [
	"Menunggu",
	"Diproses",
	"Dikirim",
	"Selesai",
	"Dibatalkan"
];
function getDefaultProductImageKey(category) {
	return PETSHOP_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.defaultImageKey || "food";
}
function getDefaultPetImageKey(category) {
	return PET_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.defaultImageKey || "cat";
}
function AdminScreen({ isCloudAdmin, pets, adoptionRequests, adminUsers, reports, adoptionSettings, petshopProducts, petshopSettings, petshopOrders, analytics, analyticsLoading, onRefreshAnalytics, onNavigate, onAddPet, onUpdatePet, onDeletePet, onUpdateAdoptionStatus, onSaveSettings, onAddPetshopProduct, onUpdatePetshopProduct, onDeletePetshopProduct, onSavePetshopSettings, onUpdatePetshopOrderStatus, onUpdateReportStatus, onSeedDatabase, staffAccounts, staffAccountsLoading, onRefreshStaffAccounts, onCreateStaffAccount, onUpdateStaffAccount, onDeleteStaffAccount, onSaveAdminQris, christmasSettings, onSaveChristmasSettings }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("analytics");
	const [adminFeeLabel, setAdminFeeLabel] = (0, import_react.useState)(adoptionSettings.adminFeeLabel);
	const [waiveDowry, setWaiveDowry] = (0, import_react.useState)(adoptionSettings.waiveDowry);
	const [savedNotice, setSavedNotice] = (0, import_react.useState)(false);
	const [seeding, setSeeding] = (0, import_react.useState)(false);
	const [seedDone, setSeedDone] = (0, import_react.useState)(false);
	const [editingPet, setEditingPet] = (0, import_react.useState)(null);
	const [editName, setEditName] = (0, import_react.useState)("");
	const [editCategory, setEditCategory] = (0, import_react.useState)("Kucing");
	const [editGender, setEditGender] = (0, import_react.useState)("male");
	const [editMeta, setEditMeta] = (0, import_react.useState)("");
	const [editLocation, setEditLocation] = (0, import_react.useState)("");
	const [editFee, setEditFee] = (0, import_react.useState)("");
	const [editDescription, setEditDescription] = (0, import_react.useState)("");
	const [editStatus, setEditStatus] = (0, import_react.useState)("Tersedia");
	const [editImageDataUrl, setEditImageDataUrl] = (0, import_react.useState)(void 0);
	const [editPetImageError, setEditPetImageError] = (0, import_react.useState)(null);
	const [editPetUploadingImage, setEditPetUploadingImage] = (0, import_react.useState)(false);
	const editPetFileInputRef = (0, import_react.useRef)(null);
	const [showAddModal, setShowAddModal] = (0, import_react.useState)(false);
	const [newPetName, setNewPetName] = (0, import_react.useState)("");
	const [newPetCategory, setNewPetCategory] = (0, import_react.useState)("Kucing");
	const [newPetGender, setNewPetGender] = (0, import_react.useState)("male");
	const [newPetMeta, setNewPetMeta] = (0, import_react.useState)("Persia · 3 bulan · Sehat");
	const [newPetFee, setNewPetFee] = (0, import_react.useState)("Rp200.000");
	const [newPetLocation, setNewPetLocation] = (0, import_react.useState)("Jakarta");
	const [newPetDescription, setNewPetDescription] = (0, import_react.useState)("");
	const [newPetImageDataUrl, setNewPetImageDataUrl] = (0, import_react.useState)(void 0);
	const [newPetImageError, setNewPetImageError] = (0, import_react.useState)(null);
	const [newPetUploadingImage, setNewPetUploadingImage] = (0, import_react.useState)(false);
	const newPetFileInputRef = (0, import_react.useRef)(null);
	const [shopStoreName, setShopStoreName] = (0, import_react.useState)(petshopSettings.storeName);
	const [shopIsOpen, setShopIsOpen] = (0, import_react.useState)(petshopSettings.isOpen);
	const [shopPromoBanner, setShopPromoBanner] = (0, import_react.useState)(petshopSettings.promoBanner);
	const [shopShippingFee, setShopShippingFee] = (0, import_react.useState)(String(petshopSettings.shippingFeeIdr));
	const [shopFreeShippingMin, setShopFreeShippingMin] = (0, import_react.useState)(String(petshopSettings.freeShippingMinIdr));
	const [shopHandlingFee, setShopHandlingFee] = (0, import_react.useState)(String(petshopSettings.handlingFeeIdr));
	const [petshopSavedNotice, setPetshopSavedNotice] = (0, import_react.useState)(false);
	const [productModalMode, setProductModalMode] = (0, import_react.useState)(null);
	const [editingProduct, setEditingProduct] = (0, import_react.useState)(null);
	const [prodName, setProdName] = (0, import_react.useState)("");
	const [prodCategory, setProdCategory] = (0, import_react.useState)("Makanan & Camilan");
	const [prodPetCategory, setProdPetCategory] = (0, import_react.useState)("Semua Hewan");
	const [prodPrice, setProdPrice] = (0, import_react.useState)("75000");
	const [prodStock, setProdStock] = (0, import_react.useState)("15");
	const [prodUnit, setProdUnit] = (0, import_react.useState)("1 pcs");
	const [prodStatus, setProdStatus] = (0, import_react.useState)("Tersedia");
	const [prodFeatured, setProdFeatured] = (0, import_react.useState)(false);
	const [prodDescription, setProdDescription] = (0, import_react.useState)("");
	const [prodImageDataUrl, setProdImageDataUrl] = (0, import_react.useState)(void 0);
	const [prodImageError, setProdImageError] = (0, import_react.useState)(null);
	const [prodUploadingImage, setProdUploadingImage] = (0, import_react.useState)(false);
	const prodFileInputRef = (0, import_react.useRef)(null);
	const adminAdoptionQrisInputRef = (0, import_react.useRef)(null);
	const adminShopQrisInputRef = (0, import_react.useRef)(null);
	const [qrisUploading, setQrisUploading] = (0, import_react.useState)(null);
	const [qrisNotice, setQrisNotice] = (0, import_react.useState)(null);
	const [qrPrintTargets, setQrPrintTargets] = (0, import_react.useState)(null);
	const [proofPreviewSrc, setProofPreviewSrc] = (0, import_react.useState)(null);
	const [staffRole, setStaffRole] = (0, import_react.useState)("vendor_petshop");
	const [staffDisplayName, setStaffDisplayName] = (0, import_react.useState)("");
	const [staffDivisionName, setStaffDivisionName] = (0, import_react.useState)("Vendor Supplier Petshop");
	const [staffUsername, setStaffUsername] = (0, import_react.useState)("");
	const [staffPassword, setStaffPassword] = (0, import_react.useState)("");
	const [staffNotes, setStaffNotes] = (0, import_react.useState)("");
	const [staffSubmitting, setStaffSubmitting] = (0, import_react.useState)(false);
	const [staffFeedback, setStaffFeedback] = (0, import_react.useState)(null);
	const [copiedStaffId, setCopiedStaffId] = (0, import_react.useState)(null);
	const [resetPwdTarget, setResetPwdTarget] = (0, import_react.useState)(null);
	const [resetPwdValue, setResetPwdValue] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setAdminFeeLabel(adoptionSettings.adminFeeLabel);
		setWaiveDowry(adoptionSettings.waiveDowry);
	}, [adoptionSettings.adminFeeLabel, adoptionSettings.waiveDowry]);
	(0, import_react.useEffect)(() => {
		setShopStoreName(petshopSettings.storeName);
		setShopIsOpen(petshopSettings.isOpen);
		setShopPromoBanner(petshopSettings.promoBanner);
		setShopShippingFee(String(petshopSettings.shippingFeeIdr));
		setShopFreeShippingMin(String(petshopSettings.freeShippingMinIdr));
		setShopHandlingFee(String(petshopSettings.handlingFeeIdr));
	}, [petshopSettings]);
	(0, import_react.useEffect)(() => {
		onRefreshAnalytics();
		if (activeTab === "mitra") onRefreshStaffAccounts();
		if (activeTab !== "analytics") return;
		const id = window.setInterval(() => {
			onRefreshAnalytics();
		}, 15e3);
		return () => window.clearInterval(id);
	}, [
		activeTab,
		onRefreshAnalytics,
		onRefreshStaffAccounts
	]);
	const displayedUsers = adminUsers.length > 0 ? adminUsers : ADMIN_USER_LIST;
	const activeVisitors = analytics?.activeVisitors || [];
	const sessionUids = new Set(activeVisitors.map((v) => v.uid).filter(Boolean));
	const cloudOnlyOnlineUsers = displayedUsers.filter((u) => u.isOnline && !sessionUids.has(u.uid));
	const totalOnlineCount = Math.max(analytics?.onlineCount ?? 0, activeVisitors.length + cloudOnlyOnlineUsers.length);
	const screenBreakdown = analytics?.screenBreakdown || [];
	const maxScreenCount = Math.max(1, ...screenBreakdown.map((item) => item.count));
	const handleOpenEdit = (pet) => {
		setEditingPet(pet);
		setEditName(pet.name);
		setEditCategory(getPetCategory(pet));
		setEditGender(pet.gender);
		setEditMeta(pet.meta);
		setEditLocation(pet.location);
		setEditFee(pet.feeLabel);
		setEditDescription(pet.description);
		setEditStatus(pet.status);
		setEditImageDataUrl(pet.imageDataUrl);
		setEditPetImageError(null);
	};
	const handleEditPetFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setEditPetImageError(null);
		setEditPetUploadingImage(true);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setEditImageDataUrl(compressed);
		} catch (err) {
			setEditPetImageError(err instanceof Error ? err.message : "Gagal memproses foto hewan.");
		} finally {
			setEditPetUploadingImage(false);
			if (editPetFileInputRef.current) editPetFileInputRef.current.value = "";
		}
	};
	const handleNewPetFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setNewPetImageError(null);
		setNewPetUploadingImage(true);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setNewPetImageDataUrl(compressed);
		} catch (err) {
			setNewPetImageError(err instanceof Error ? err.message : "Gagal memproses foto hewan.");
		} finally {
			setNewPetUploadingImage(false);
			if (newPetFileInputRef.current) newPetFileInputRef.current.value = "";
		}
	};
	const handleSaveEdit = async () => {
		if (!editingPet) return;
		const prevCategory = getPetCategory(editingPet);
		const nextImageKey = editCategory !== prevCategory ? getDefaultPetImageKey(editCategory) : editingPet.imageKey;
		await onUpdatePet(editingPet.id, {
			name: editName.trim() || editingPet.name,
			category: editCategory,
			gender: editGender,
			meta: editMeta.trim() || `${editCategory} · Sehat`,
			location: editLocation.trim() || editingPet.location,
			feeLabel: editFee.trim() || editingPet.feeLabel,
			description: editDescription.trim() || editingPet.description,
			status: editStatus,
			imageKey: nextImageKey,
			imageDataUrl: editImageDataUrl || ""
		});
		setEditingPet(null);
	};
	const handleCreatePet = async () => {
		await onAddPet({
			name: newPetName.trim() || "Mochi",
			category: newPetCategory,
			gender: newPetGender,
			meta: newPetMeta.trim() || `${newPetCategory} · Sehat & Terawat`,
			location: newPetLocation.trim() || "Jakarta",
			feeLabel: newPetFee.trim() || "Rp200.000",
			description: newPetDescription.trim() || "Siap menyambut keluarga baru yang penuh kasih sayang.",
			status: "Tersedia",
			imageKey: getDefaultPetImageKey(newPetCategory),
			imageDataUrl: newPetImageDataUrl
		});
		setNewPetName("");
		setNewPetCategory("Kucing");
		setNewPetGender("male");
		setNewPetMeta("Persia · 3 bulan · Sehat");
		setNewPetFee("Rp200.000");
		setNewPetLocation("Jakarta");
		setNewPetDescription("");
		setNewPetImageDataUrl(void 0);
		setNewPetImageError(null);
		setShowAddModal(false);
	};
	const handleSaveSettingsClick = async () => {
		await onSaveSettings({
			...adoptionSettings,
			adminFeeLabel,
			waiveDowry
		});
		setSavedNotice(true);
		window.setTimeout(() => setSavedNotice(false), 1800);
	};
	const handleUploadAdminQris = async (target, file) => {
		if (!file) return;
		setQrisUploading(target);
		setQrisNotice(null);
		try {
			await onSaveAdminQris(target, await compressImageFileToDataUrl(file));
			setQrisNotice(target === "adoption" ? "QRIS Pembayaran Adopsi Admin berhasil diperbarui." : "QRIS Pembayaran Petshop Admin berhasil diperbarui.");
		} catch (err) {
			setQrisNotice(err instanceof Error ? err.message : "Gagal memproses gambar QRIS.");
		} finally {
			setQrisUploading(null);
		}
	};
	const handleStaffRoleSelect = (role) => {
		setStaffRole(role);
		setStaffDivisionName(role === "vendor_petshop" ? "Vendor Supplier Petshop" : role === "marketing" ? "Divisi Marketing" : "Divisi Keuangan");
	};
	const handleCreateStaffSubmit = async (e) => {
		e.preventDefault();
		if (staffSubmitting) return;
		setStaffSubmitting(true);
		setStaffFeedback(null);
		try {
			const res = await onCreateStaffAccount({
				username: staffUsername.trim(),
				password: staffPassword,
				displayName: staffDisplayName.trim(),
				divisionName: staffDivisionName.trim(),
				role: staffRole,
				notes: staffNotes.trim() || void 0
			});
			if (!res.ok) setStaffFeedback({
				type: "err",
				text: res.error || "Gagal membuat akun mitra/staf."
			});
			else {
				setStaffFeedback({
					type: "ok",
					text: `Akun @${staffUsername.trim().toLowerCase()} berhasil dibuat dan siap dipakai login.`
				});
				setStaffDisplayName("");
				setStaffUsername("");
				setStaffPassword("");
				setStaffNotes("");
			}
		} finally {
			setStaffSubmitting(false);
		}
	};
	const handleSavePetshopSettingsClick = async () => {
		await onSavePetshopSettings({
			...petshopSettings,
			storeName: shopStoreName.trim() || "Lunea Petshop",
			isOpen: shopIsOpen,
			promoBanner: shopPromoBanner.trim() || "Gratis ongkir untuk belanja minimal Rp 150.000 hari ini.",
			shippingFeeIdr: Math.max(0, Number.parseInt(shopShippingFee || "0", 10) || 0),
			freeShippingMinIdr: Math.max(0, Number.parseInt(shopFreeShippingMin || "0", 10) || 0),
			handlingFeeIdr: Math.max(0, Number.parseInt(shopHandlingFee || "0", 10) || 0)
		});
		setPetshopSavedNotice(true);
		window.setTimeout(() => setPetshopSavedNotice(false), 1800);
	};
	const handleOpenAddProduct = () => {
		setEditingProduct(null);
		setProdName("");
		setProdCategory("Makanan & Camilan");
		setProdPetCategory("Semua Hewan");
		setProdPrice("75000");
		setProdStock("15");
		setProdUnit("1 kg");
		setProdStatus("Tersedia");
		setProdFeatured(false);
		setProdDescription("");
		setProdImageDataUrl(void 0);
		setProdImageError(null);
		setProductModalMode("add");
	};
	const handleOpenEditProduct = (product) => {
		setEditingProduct(product);
		setProdName(product.name);
		setProdCategory(product.category);
		setProdPetCategory(product.petCategory);
		setProdPrice(String(product.priceIdr));
		setProdStock(String(product.stock));
		setProdUnit(product.unitLabel);
		setProdStatus(product.status);
		setProdFeatured(Boolean(product.isFeatured));
		setProdDescription(product.description);
		setProdImageDataUrl(product.imageDataUrl);
		setProdImageError(null);
		setProductModalMode("edit");
	};
	const handleProductFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setProdImageError(null);
		setProdUploadingImage(true);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setProdImageDataUrl(compressed);
		} catch (err) {
			setProdImageError(err instanceof Error ? err.message : "Gagal memproses foto produk.");
		} finally {
			setProdUploadingImage(false);
			if (prodFileInputRef.current) prodFileInputRef.current.value = "";
		}
	};
	const handleSaveProductModal = async () => {
		const numericPrice = Math.max(0, Number.parseInt(prodPrice || "0", 10) || 0);
		const numericStock = Math.max(0, Number.parseInt(prodStock || "0", 10) || 0);
		const resolvedStatus = numericStock === 0 ? "Habis" : prodStatus;
		const payload = {
			name: prodName.trim() || "Produk Petshop Lunea",
			category: prodCategory,
			petCategory: prodPetCategory,
			priceIdr: numericPrice,
			stock: numericStock,
			unitLabel: prodUnit.trim() || "1 pcs",
			description: prodDescription.trim() || "Produk perawatan dan kebutuhan harian sahabat berbulu.",
			status: resolvedStatus,
			imageKey: getDefaultProductImageKey(prodCategory),
			imageDataUrl: prodImageDataUrl,
			isFeatured: prodFeatured
		};
		if (productModalMode === "edit" && editingProduct) await onUpdatePetshopProduct(editingProduct.id, payload);
		else if (productModalMode === "add") await onAddPetshopProduct(payload);
		setProductModalMode(null);
		setEditingProduct(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onNavigate("profil"),
							"aria-label": "Kembali ke Profil",
							className: "md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "arrow_back"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined material-symbols-filled text-headline-md text-accent",
							"aria-hidden": "true",
							children: "workspace_premium"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
							children: "Admin Dashboard"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Notifikasi admin",
					onClick: () => setActiveTab("laporan"),
					className: "w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-lg",
						"aria-hidden": "true",
						children: "favorite_border"
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "tablist",
						"aria-label": "Kategori Admin",
						className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-gutter-xs p-gutter-xs rounded-2xl sm:rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-5xl",
						children: [
							{
								id: "analytics",
								label: "Analytics"
							},
							{
								id: "pets",
								label: "Pets Adoption"
							},
							{
								id: "petshop",
								label: "Petshop"
							},
							{
								id: "mitra",
								label: "Mitra & Staf"
							},
							{
								id: "pengguna",
								label: "Pengguna"
							},
							{
								id: "laporan",
								label: "Laporan"
							},
							{
								id: "natal",
								label: "Tema Natal"
							}
						].map((tab) => {
							const selected = activeTab === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "tab",
								"aria-selected": selected,
								onClick: () => setActiveTab(tab.id),
								className: `min-h-[40px] py-gutter-sm px-gutter-sm rounded-full text-center transition-colors ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md whitespace-nowrap",
									children: tab.label
								})
							}, tab.id);
						})
					}),
					activeTab === "analytics" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
									children: "Statistik Pengunjung & Kehadiran Langsung"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Pantau jumlah pengunjung dan siapa saja yang sedang aktif membuka Lunea saat ini."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: analyticsLoading,
									onClick: () => void onRefreshAnalytics(),
									className: "min-h-[38px] inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-60",
									children: [analyticsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, { size: "xs" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: "refresh"
									}), analyticsLoading ? "Memuat..." : "Perbarui Data"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 lg:grid-cols-4 gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Sedang Online"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-2.5 h-2.5 rounded-full bg-light-primary animate-pulse",
													"aria-hidden": "true"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums",
												children: totalOnlineCount
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Pengguna aktif sekarang"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Pengunjung Hari Ini"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums",
												children: analytics?.todayVisits ?? 0
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Sesi kunjungan hari ini"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Total Pengunjung"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums",
												children: analytics?.totalVisits ?? 0
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Akumulasi kunjungan aplikasi"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Pengunjung Unik"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-headline text-headline-lg text-accent tabular-nums",
												children: analytics?.uniqueVisitorsCount ?? 0
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Perangkat berbeda tercatat"
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
											children: "Siapa Saja yang Sedang Online"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums",
											children: [totalOnlineCount, " Online"]
										})]
									}), totalOnlineCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm",
										children: "Belum ada pengunjung online yang tercatat saat ini."
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-gutter-sm",
										children: [activeVisitors.map((visitor) => {
											const matchedUser = visitor.uid ? displayedUsers.find((u) => u.uid === visitor.uid) : void 0;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
												className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start gap-gutter-sm min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "mt-1.5 w-2.5 h-2.5 rounded-full bg-light-primary shrink-0",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-wrap items-center gap-gutter-xs",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
																	children: visitor.displayName
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: ["@", visitor.username]
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																children: [
																	"Halaman: ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																		className: "text-light-on-surface dark:text-dark-on-surface",
																		children: visitor.screen
																	}),
																	" ·",
																	" ",
																	visitor.lastSeenAgoSec <= 10 ? "Aktif baru saja" : `${visitor.lastSeenAgoSec} dtk lalu`
																]
															}),
															matchedUser && (matchedUser.podcastAlias || matchedUser.karaokeAlias || matchedUser.postAlias) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-body text-label-sm text-light-primary dark:text-dark-primary mt-0.5",
																children: ["Samaran: ", [
																	matchedUser.podcastAlias ? `Podcast: ${matchedUser.podcastAlias}` : null,
																	matchedUser.karaokeAlias ? `Karaoke: ${matchedUser.karaokeAlias}` : null,
																	matchedUser.postAlias ? `Curhat: ${matchedUser.postAlias}` : null
																].filter(Boolean).join(" · ")]
															})
														]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-gutter-sm py-0.5 rounded-full font-label text-label-md shrink-0 self-start sm:self-center ${visitor.isAuthenticated ? "bg-success-container text-on-success-container" : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
													children: visitor.isAuthenticated ? "Terverifikasi" : "Pengguna"
												})]
											}, visitor.visitorId);
										}), cloudOnlyOnlineUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
											className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-gutter-sm min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "mt-1.5 w-2.5 h-2.5 rounded-full bg-light-primary shrink-0",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-gutter-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
															children: u.displayName
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
															children: ["@", u.username]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: [u.currentScreen ? `Halaman: ${u.currentScreen} · ` : "", u.lastSeenLabel || "Online sekarang"]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0",
												children: "Cloud Online"
											})]
										}, u.uid))]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: "Halaman Sedang Dikunjungi"
									}), screenBreakdown.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Belum ada aktivitas halaman yang tercatat."
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-col gap-gutter-sm",
										children: screenBreakdown.map((item) => {
											const widthPct = Math.max(12, Math.round(item.count / maxScreenCount * 100));
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-col gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-gutter-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate",
														children: item.screen
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums",
														children: [item.count, " org"]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all",
														style: { width: `${widthPct}%` }
													})
												})]
											}, item.screen);
										})
									})]
								})]
							})
						]
					}),
					activeTab === "pets" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: "Manajemen Hewan Adopsi"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "overflow-x-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "w-full text-left border-collapse",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: "border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm pr-gutter-sm font-label text-label-md",
														children: "Nama"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm px-gutter-xs font-label text-label-md",
														children: "Status"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm px-gutter-xs font-label text-label-md",
														children: "Biaya Mahar"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm pl-gutter-xs text-right font-label text-label-md",
														children: "Aksi"
													})
												]
											}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant",
												children: pets.map((pet) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-gutter-sm pr-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
																src: pet.imageDataUrl || getPetImage(pet.imageKey),
																alt: pet.name,
																fallbackIcon: "pets",
																className: "w-10 h-10 rounded-md object-cover shrink-0 border border-light-outline-variant dark:border-dark-outline-variant"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-title text-body-md truncate",
																	children: pet.name
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																	children: [
																		getPetCategory(pet),
																		" · ",
																		pet.location
																	]
																})]
															})]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-gutter-sm px-gutter-xs",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `inline-block px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${pet.status === "Tersedia" ? "bg-success-container text-on-success-container" : "bg-warning-container text-on-warning-container"}`,
															children: pet.status
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-gutter-sm px-gutter-xs font-body text-body-sm tabular-nums text-light-on-surface dark:text-dark-on-surface",
														children: pet.feeLabel
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-gutter-sm pl-gutter-xs text-right whitespace-nowrap",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": `Edit ${pet.name}`,
															onClick: () => handleOpenEdit(pet),
															className: "text-light-primary dark:text-dark-primary p-1.5",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "edit"
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": `Hapus ${pet.name}`,
															onClick: () => void onDeletePet(pet.id),
															className: "text-light-error dark:text-dark-error p-1.5",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "delete"
															})
														})]
													})
												] }, pet.id))
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setShowAddModal(true),
										className: "w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "add"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-lg",
											children: "Tambah Hewan"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: "Pengaturan Biaya Adopsi"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between py-gutter-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
											children: "Biaya Layanan Admin"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											"aria-label": "Biaya Layanan Admin",
											value: adminFeeLabel,
											onChange: (e) => setAdminFeeLabel(e.target.value),
											className: "px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md tabular-nums",
											children: FEE_OPTIONS.map((fee) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: fee,
												children: fee
											}, fee))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center justify-between py-gutter-xs cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
											children: "Bebaskan Biaya Mahar"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											role: "switch",
											"aria-checked": waiveDowry,
											onClick: () => setWaiveDowry((v) => !v),
											className: `w-11 h-6 rounded-full relative transition-colors ${waiveDowry ? "bg-light-primary dark:bg-dark-primary" : "bg-light-outline-variant"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-1 w-4 h-4 rounded-full bg-light-on-primary transition-all ${waiveDowry ? "right-1" : "left-1"}` })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void handleSaveSettingsClick(),
										className: "w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-lg",
											children: savedNotice ? "Pengaturan Tersimpan!" : "Simpan Pengaturan"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface",
												children: "QRIS Pembayaran Mahar Adopsi (Admin)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Ditampilkan ke pengaju adopsi saat membayar mahar / biaya layanan admin."
											})] }),
											adoptionSettings.adminQrisImageDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white p-3 flex flex-col items-center gap-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: adoptionSettings.adminQrisImageDataUrl,
													alt: "QRIS Admin Adopsi",
													className: "max-h-44 object-contain rounded-lg"
												})
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Belum ada QRIS Adopsi yang diupload."
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: adminAdoptionQrisInputRef,
												type: "file",
												accept: "image/*",
												className: "hidden",
												onChange: (e) => {
													const f = e.target.files?.[0];
													handleUploadAdminQris("adoption", f);
													e.target.value = "";
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: qrisUploading === "adoption",
													onClick: () => adminAdoptionQrisInputRef.current?.click(),
													className: "flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "qr_code_2"
													}), qrisUploading === "adoption" ? "Mengunggah..." : adoptionSettings.adminQrisImageDataUrl ? "Ganti QRIS Adopsi" : "Upload QRIS Adopsi"]
												}), adoptionSettings.adminQrisImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void onSaveAdminQris("adoption", null),
													className: "min-h-[40px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
													children: "Hapus"
												})]
											}),
											qrisNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-primary dark:text-dark-primary",
												children: qrisNotice
											})
										]
									}),
									isCloudAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Sinkronkan data awal (hewan, postingan, poling, siaran, laporan) ke Cloud Firestore."
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: seeding,
											onClick: async () => {
												setSeeding(true);
												try {
													await onSeedDatabase();
													setSeedDone(true);
												} finally {
													setSeeding(false);
												}
											},
											className: "w-full min-h-[42px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-md",
												"aria-hidden": "true",
												children: "cloud_upload"
											}), seeding ? "Mengisi Database..." : seedDone ? "Database Awal Terisi!" : "Isi Data Awal ke Database"]
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-12 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
									children: "Pengajuan Adopsi Terbaru"
								}), adoptionRequests.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Belum ada pengajuan adopsi yang masuk."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
									children: adoptionRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between gap-gutter-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-title text-title-md truncate",
														children: [
															req.petName,
															" · ",
															req.applicantName
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
														children: [
															"Kontak: ",
															req.contact,
															" · ",
															req.status
														]
													}),
													req.paymentStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-label text-label-sm text-light-primary dark:text-dark-primary mt-0.5",
														children: ["Pembayaran Mahar: ", req.paymentStatus]
													})
												]
											}), req.qrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setProofPreviewSrc(req.qrisProofDataUrl || null),
												className: "shrink-0 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden bg-white p-1",
												title: "Lihat bukti QRIS mahar",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: req.qrisProofDataUrl,
													alt: `Bukti QRIS ${req.applicantName}`,
													className: "w-12 h-12 object-cover rounded"
												})
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-gutter-xs",
											children: [req.qrisProofDataUrl && req.paymentStatus !== "Terverifikasi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onUpdateAdoptionStatus(req.petId, req.id, req.status, "Terverifikasi"),
												className: "px-gutter-md py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md min-h-[34px]",
												children: "Verifikasi QRIS"
											}), req.status === "Menunggu" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onUpdateAdoptionStatus(req.petId, req.id, "Disetujui", req.qrisProofDataUrl ? "Terverifikasi" : req.paymentStatus),
												className: "px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md min-h-[34px]",
												children: "Setujui"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onUpdateAdoptionStatus(req.petId, req.id, "Ditolak"),
												className: "px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md min-h-[34px]",
												children: "Tolak"
											})] })]
										})]
									}, req.id))
								})]
							})
						]
					}),
					activeTab === "petshop" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-gutter-sm flex-wrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
											children: "Manajemen Produk Petshop"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Tambah, perbarui stok & harga, atau hapus produk dari katalog Petshop."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-gutter-xs shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setQrPrintTargets(petshopProducts),
													className: "min-h-[36px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-label text-label-md shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "qr_code_2"
													}), "Cetak QR Produk"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => onNavigate("vendor"),
													className: "min-h-[36px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "qr_code_scanner"
													}), "Portal Vendor"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => onNavigate("petshop"),
													className: "min-h-[36px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "storefront"
													}), "Buka Toko"]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "overflow-x-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "w-full text-left border-collapse",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: "border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm pr-gutter-sm font-label text-label-md",
														children: "Produk"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm px-gutter-xs font-label text-label-md",
														children: "Harga"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm px-gutter-xs font-label text-label-md",
														children: "Stok"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-gutter-sm pl-gutter-xs text-right font-label text-label-md",
														children: "Aksi"
													})
												]
											}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant",
												children: petshopProducts.map((product) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-gutter-sm pr-gutter-sm",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-gutter-sm min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
																src: product.imageDataUrl || getPetshopProductImage(product.imageKey),
																alt: product.name,
																fallbackIcon: "storefront",
																className: "w-10 h-10 rounded-md object-cover shrink-0"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-[190px]",
																	children: product.name
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																	children: [
																		product.category,
																		" · ",
																		product.unitLabel
																	]
																})]
															})]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-gutter-sm px-gutter-xs font-body text-body-sm tabular-nums whitespace-nowrap",
														children: formatRupiah(product.priceIdr)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-gutter-sm px-gutter-xs whitespace-nowrap",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `inline-block px-gutter-sm py-0.5 rounded-full font-label text-label-sm tabular-nums ${product.status === "Tersedia" && product.stock > 0 ? "bg-success-container text-on-success-container" : "bg-light-error-container text-light-on-error-container"}`,
															children: product.status === "Habis" || product.stock <= 0 ? "Habis" : `${product.stock} pcs`
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-gutter-sm pl-gutter-xs text-right whitespace-nowrap",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																"aria-label": `Cetak QR ${product.name}`,
																onClick: () => setQrPrintTargets([product]),
																className: "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary p-1.5",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "qr_code_2"
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																"aria-label": `Edit ${product.name}`,
																onClick: () => handleOpenEditProduct(product),
																className: "text-light-primary dark:text-dark-primary p-1.5",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "edit"
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																"aria-label": `Hapus ${product.name}`,
																onClick: () => void onDeletePetshopProduct(product.id),
																className: "text-light-error dark:text-dark-error p-1.5",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "delete"
																})
															})
														]
													})
												] }, product.id))
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleOpenAddProduct,
										className: "w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "add"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-lg",
											children: "Tambah Produk Petshop"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: "Pengaturan Toko Petshop"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: "Nama Toko"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: shopStoreName,
											onChange: (e) => setShopStoreName(e.target.value),
											className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center justify-between py-gutter-xs cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
											children: "Toko Aktif Menerima Pesanan"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											role: "switch",
											"aria-checked": shopIsOpen,
											onClick: () => setShopIsOpen((v) => !v),
											className: `w-11 h-6 rounded-full relative transition-colors ${shopIsOpen ? "bg-light-primary dark:bg-dark-primary" : "bg-light-outline-variant"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-1 w-4 h-4 rounded-full bg-light-on-primary transition-all ${shopIsOpen ? "right-1" : "left-1"}` })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
											children: "Banner Promo Petshop"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											rows: 2,
											value: shopPromoBanner,
											onChange: (e) => setShopPromoBanner(e.target.value),
											className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex flex-col gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-sm",
													children: "Ongkir (Rp)"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													min: 0,
													value: shopShippingFee,
													onChange: (e) => setShopShippingFee(e.target.value),
													className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex flex-col gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-sm",
													children: "Gratis Ongkir Min."
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													min: 0,
													value: shopFreeShippingMin,
													onChange: (e) => setShopFreeShippingMin(e.target.value),
													className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex flex-col gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-sm",
													children: "Biaya Kemas (Rp)"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													min: 0,
													value: shopHandlingFee,
													onChange: (e) => setShopHandlingFee(e.target.value),
													className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void handleSavePetshopSettingsClick(),
										className: "w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-lg",
											children: petshopSavedNotice ? "Pengaturan Petshop Tersimpan!" : "Simpan Pengaturan Petshop"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface",
												children: "QRIS Pembayaran Petshop (Admin)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Upload gambar QRIS rekening Lunea Admin untuk opsi bayar QRIS Admin di Petshop."
											})] }),
											petshopSettings.adminQrisImageDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white p-3 flex flex-col items-center gap-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: petshopSettings.adminQrisImageDataUrl,
													alt: "QRIS Admin Petshop",
													className: "max-h-44 object-contain rounded-lg"
												})
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Belum ada QRIS Petshop Admin yang diunggah."
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: adminShopQrisInputRef,
												type: "file",
												accept: "image/*",
												className: "hidden",
												onChange: (e) => {
													const f = e.target.files?.[0];
													handleUploadAdminQris("petshop", f);
													e.target.value = "";
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: qrisUploading === "petshop",
													onClick: () => adminShopQrisInputRef.current?.click(),
													className: "flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "qr_code_2"
													}), qrisUploading === "petshop" ? "Mengunggah..." : petshopSettings.adminQrisImageDataUrl ? "Ganti QRIS Admin" : "Upload QRIS Admin"]
												}), petshopSettings.adminQrisImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void onSaveAdminQris("petshop", null),
													className: "min-h-[40px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
													children: "Hapus"
												})]
											}),
											petshopSettings.vendorQrisImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "QRIS Vendor Petshop juga sudah aktif"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setProofPreviewSrc(petshopSettings.vendorQrisImageDataUrl || null),
													className: "font-label text-label-sm text-light-primary dark:text-dark-primary underline",
													children: "Lihat"
												})]
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-12 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
									children: [
										"Pesanan Petshop Masuk (",
										petshopOrders.length,
										")"
									]
								}), petshopOrders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Belum ada pesanan Petshop yang masuk."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
									children: petshopOrders.map((order) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-title text-title-md truncate",
														children: [
															order.buyerName,
															" · ",
															formatRupiah(order.totalIdr)
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: order.itemsSummary
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
														children: [
															"Kontak: ",
															order.contact,
															" · ",
															order.shippingAddress
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-label text-label-sm text-light-primary dark:text-dark-primary mt-0.5",
														children: [
															order.paymentMethod || "COD",
															" · ",
															order.paymentStatus || "COD",
															" · ",
															order.sourceChannel || "Katalog"
														]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												"aria-label": `Status pesanan ${order.buyerName}`,
												value: order.status,
												onChange: (e) => void onUpdatePetshopOrderStatus(order.id, e.target.value),
												className: "px-gutter-sm py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm shrink-0",
												children: ORDER_STATUS_OPTIONS.map((statusOpt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: statusOpt,
													children: statusOpt
												}, statusOpt))
											})]
										}), (order.qrisProofDataUrl || order.paymentStatus && order.paymentStatus !== "Terverifikasi" && order.paymentStatus !== "COD") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
											children: [order.qrisProofDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setProofPreviewSrc(order.qrisProofDataUrl || null),
												className: "inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary dark:text-dark-primary underline",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "receipt_long"
												}), "Lihat Bukti QRIS"]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Menunggu bukti QRIS"
											}), order.paymentStatus !== "Terverifikasi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onUpdatePetshopOrderStatus(order.id, order.status === "Menunggu" ? "Diproses" : order.status, "Terverifikasi"),
												className: "min-h-[32px] px-gutter-md rounded-full bg-success-container text-on-success-container font-label text-label-sm",
												children: "Verifikasi Bayar"
											})]
										})]
									}, order.id))
								})]
							})
						]
					}),
					activeTab === "mitra" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Buat Akun & Kredensial Mitra / Staf"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Tambahkan akun akses terpisah untuk Vendor Supplier Petshop, Marketing, dan Keuangan."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: (e) => void handleCreateStaffSubmit(e),
								className: "flex flex-col gap-gutter-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: "Peran / Divisi"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: staffRole,
											onChange: (e) => handleStaffRoleSelect(e.target.value),
											className: "w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "vendor_petshop",
													children: "Vendor Supplier Petshop"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "marketing",
													children: "Marketing"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "keuangan",
													children: "Keuangan"
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: "Nama PIC / Penanggung Jawab"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											required: true,
											value: staffDisplayName,
											onChange: (e) => setStaffDisplayName(e.target.value),
											placeholder: "Contoh: Nadia (PawSupply)",
											className: "w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: "Nama Toko / Divisi"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: staffDivisionName,
											onChange: (e) => setStaffDivisionName(e.target.value),
											placeholder: "Contoh: PT PawSupply Nusantara",
											className: "w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md",
												children: "Username Login"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												required: true,
												value: staffUsername,
												onChange: (e) => setStaffUsername(e.target.value),
												placeholder: "vendor_paws",
												className: "w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md",
												children: "Kata Sandi Awal"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "password",
												required: true,
												minLength: 6,
												value: staffPassword,
												onChange: (e) => setStaffPassword(e.target.value),
												placeholder: "Minimal 6 karakter",
												className: "w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: "Catatan Akses (Opsional)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: staffNotes,
											onChange: (e) => setStaffNotes(e.target.value),
											placeholder: "Contoh: Supplier pakan kucing & anjing area Jabodetabek",
											className: "w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
										})]
									}),
									staffFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `rounded-lg px-3 py-2 font-body text-body-sm ${staffFeedback.type === "ok" ? "bg-success-container text-on-success-container" : "bg-light-error-container text-light-on-error-container"}`,
										children: staffFeedback.text
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "submit",
										disabled: staffSubmitting,
										className: "w-full min-h-[46px] inline-flex items-center justify-center gap-gutter-xs px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm disabled:opacity-60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "person_add"
										}), staffSubmitting ? "Menyimpan Kredensial..." : "Buat Akun Mitra / Staf"]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-gutter-sm flex-wrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
									children: [
										"Daftar Kredensial Mitra & Staf (",
										staffAccounts.length,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Kata sandi tersimpan aman dengan hashing scrypt di server. Mitra dapat masuk via tombol Login Mitra di Welcome Page."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: staffAccountsLoading,
										onClick: () => void onRefreshStaffAccounts(),
										className: "min-h-[38px] px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-md inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: "refresh"
										}), "Refresh"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onNavigate("vendor"),
										className: "min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: "open_in_new"
										}), "Buka Portal Mitra"]
									})]
								})]
							}), staffAccounts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Belum ada akun Vendor Supplier, Marketing, atau Keuangan yang dibuat. Gunakan formulir di samping untuk menambahkan akun baru."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-col gap-gutter-sm",
								children: staffAccounts.map((acc) => {
									const roleText = acc.role === "vendor_petshop" ? "Vendor Supplier Petshop" : acc.role === "marketing" ? "Marketing" : "Keuangan";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 space-y-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-gutter-xs",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
															children: acc.displayName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-2 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm",
															children: roleText
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `px-2 py-0.5 rounded-full font-label text-label-sm ${acc.isActive ? "bg-success-container text-on-success-container" : "bg-light-error-container text-light-on-error-container"}`,
															children: acc.isActive ? "Aktif" : "Nonaktif"
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-mono text-mono-sm text-light-primary dark:text-dark-primary",
													children: [
														"@",
														acc.username,
														" · ",
														acc.divisionName
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: [
														"Dibuat: ",
														acc.createdAtLabel,
														acc.lastLoginLabel ? ` · Login terakhir: ${acc.lastLoginLabel}` : "",
														acc.notes ? ` · ${acc.notes}` : ""
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-gutter-xs shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: async () => {
														try {
															await navigator.clipboard.writeText(acc.username);
															setCopiedStaffId(acc.id);
															window.setTimeout(() => setCopiedStaffId(null), 1800);
														} catch {}
													},
													className: "min-h-[36px] px-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm",
													children: copiedStaffId === acc.id ? "Tersalin" : "Salin Username"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setResetPwdTarget(acc);
														setResetPwdValue("");
													},
													className: "min-h-[36px] px-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm",
													children: "Reset Sandi"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void onUpdateStaffAccount(acc.id, { isActive: !acc.isActive }),
													className: "min-h-[36px] px-gutter-sm rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm",
													children: acc.isActive ? "Nonaktifkan" : "Aktifkan"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-label": `Hapus akun ${acc.username}`,
													onClick: () => void onDeleteStaffAccount(acc.id),
													className: "min-h-[36px] w-9 rounded-lg bg-light-error-container text-light-on-error-container flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "delete"
													})
												})
											]
										})]
									}, acc.id);
								})
							})]
						})]
					}),
					activeTab === "pengguna" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
							children: "Daftar Pengguna & Kehadiran"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left border-collapse",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-gutter-sm pr-gutter-sm font-label text-label-md",
											children: "Nama"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-gutter-sm px-gutter-xs font-label text-label-md",
											children: "Username"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-gutter-sm px-gutter-xs font-label text-label-md",
											children: "Poin"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-gutter-sm pl-gutter-xs text-right font-label text-label-md",
											children: "Status"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant",
									children: displayedUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-gutter-sm pr-gutter-sm font-body text-body-md",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `w-2 h-2 rounded-full shrink-0 ${u.isOnline ? "bg-light-primary animate-pulse" : "bg-light-outline-variant"}`,
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: u.displayName })]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-gutter-sm px-gutter-xs font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [
												"@",
												u.username,
												u.lastSeenLabel ? ` · ${u.lastSeenLabel}` : ""
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-gutter-sm px-gutter-xs font-mono text-mono-sm tabular-nums",
											children: u.points
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-gutter-sm pl-gutter-xs text-right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-block px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${u.isOnline ? "bg-success-container text-on-success-container" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
												children: u.isOnline ? "Online" : u.status
											})
										})
									] }, u.uid))
								})]
							})
						})]
					}),
					activeTab === "laporan" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "flex flex-col gap-gutter-md",
						children: reports.map((rep) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
										children: rep.targetType
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: ["· ", rep.createdAtLabel]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: rep.reason
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${rep.status === "Selesai" ? "bg-success-container text-on-success-container" : "bg-warning-container text-on-warning-container"}`,
									children: rep.status
								}), rep.status !== "Selesai" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onUpdateReportStatus(rep.id, "Selesai"),
									className: "px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md min-h-[36px]",
									children: "Selesaikan"
								})]
							})]
						}, rep.id))
					}),
					activeTab === "natal" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminChristmasSettingsPanel, {
						settings: christmasSettings,
						onSave: onSaveChristmasSettings
					})
				]
			}),
			editingPet && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-headline text-title-lg",
								children: ["Edit ", editingPet.name]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setEditingPet(null),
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
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Foto Hewan"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
									src: editImageDataUrl || getPetImage(editCategory !== getPetCategory(editingPet) ? getDefaultPetImageKey(editCategory) : editingPet.imageKey),
									alt: `Pratinjau ${editName || editingPet.name}`,
									fallbackIcon: "pets",
									className: "w-full h-40 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: editPetFileInputRef,
											type: "file",
											accept: "image/*",
											onChange: (e) => void handleEditPetFileChange(e),
											className: "hidden"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: editPetUploadingImage,
											onClick: () => editPetFileInputRef.current?.click(),
											className: "inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md min-h-[38px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "add_photo_alternate"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: editPetUploadingImage ? "Mengompres..." : editImageDataUrl ? "Ganti Foto" : "Upload Foto" })]
										}),
										editImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setEditImageDataUrl(void 0),
											className: "px-gutter-sm py-1.5 rounded-full text-light-error font-label text-label-md min-h-[38px]",
											children: "Pakai Foto Default"
										})
									]
								}),
								editPetImageError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error",
									children: editPetImageError
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Nama"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: editName,
									onChange: (e) => setEditName(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Kategori Hewan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: editCategory,
									onChange: (e) => setEditCategory(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md",
									children: PET_CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Jenis Kelamin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: editGender,
									onChange: (e) => setEditGender(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "male",
										children: "Jantan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "female",
										children: "Betina"
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Status"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: editStatus,
									onChange: (e) => setEditStatus(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Tersedia",
											children: "Tersedia"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Proses",
											children: "Proses"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Diadopsi",
											children: "Diadopsi"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Ras · Umur · Kondisi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: editMeta,
								onChange: (e) => setEditMeta(e.target.value),
								placeholder: "Contoh: Persia · 4 bulan · Vaksin Lengkap",
								className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Lokasi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: editLocation,
									onChange: (e) => setEditLocation(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Biaya Mahar"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: editFee,
									onChange: (e) => setEditFee(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Deskripsi & Kebiasaan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: editDescription,
								onChange: (e) => setEditDescription(e.target.value),
								className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: editPetUploadingImage,
							onClick: () => void handleSaveEdit(),
							className: "w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60",
							children: "Simpan Perubahan"
						})
					]
				})
			}),
			showAddModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg",
								children: "Tambah Hewan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setShowAddModal(false),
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
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Foto Hewan"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
									src: newPetImageDataUrl || getPetImage(getDefaultPetImageKey(newPetCategory)),
									alt: "Pratinjau foto hewan baru",
									fallbackIcon: "pets",
									className: "w-full h-40 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: newPetFileInputRef,
											type: "file",
											accept: "image/*",
											onChange: (e) => void handleNewPetFileChange(e),
											className: "hidden"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: newPetUploadingImage,
											onClick: () => newPetFileInputRef.current?.click(),
											className: "inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md min-h-[38px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "add_photo_alternate"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: newPetUploadingImage ? "Mengompres..." : newPetImageDataUrl ? "Ganti Foto" : "Upload Foto" })]
										}),
										newPetImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setNewPetImageDataUrl(void 0),
											className: "px-gutter-sm py-1.5 rounded-full text-light-error font-label text-label-md min-h-[38px]",
											children: "Hapus Foto"
										})
									]
								}),
								newPetImageError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error",
									children: newPetImageError
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Nama Hewan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newPetName,
									onChange: (e) => setNewPetName(e.target.value),
									placeholder: "Contoh: Mochi",
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Kategori Hewan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: newPetCategory,
									onChange: (e) => setNewPetCategory(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md",
									children: PET_CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Jenis Kelamin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: newPetGender,
									onChange: (e) => setNewPetGender(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "male",
										children: "Jantan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "female",
										children: "Betina"
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Lokasi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newPetLocation,
									onChange: (e) => setNewPetLocation(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Ras · Umur · Kondisi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newPetMeta,
									onChange: (e) => setNewPetMeta(e.target.value),
									placeholder: "Contoh: Persia · 3 bulan · Sehat",
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Biaya Mahar"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newPetFee,
									onChange: (e) => setNewPetFee(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Deskripsi & Kebiasaan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: newPetDescription,
								onChange: (e) => setNewPetDescription(e.target.value),
								placeholder: "Ceritakan karakter dan kebutuhan hewan...",
								className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: newPetUploadingImage,
							onClick: () => void handleCreatePet(),
							className: "w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60",
							children: "Tambahkan Hewan"
						})
					]
				})
			}),
			productModalMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg",
								children: productModalMode === "edit" ? `Edit ${editingProduct?.name}` : "Tambah Produk Petshop"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => {
									setProductModalMode(null);
									setEditingProduct(null);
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
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Foto Produk"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
									src: prodImageDataUrl || getPetshopProductImage(getDefaultProductImageKey(prodCategory)),
									alt: "Pratinjau produk",
									fallbackIcon: "storefront",
									className: "w-full h-36 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: prodFileInputRef,
											type: "file",
											accept: "image/*",
											onChange: (e) => void handleProductFileChange(e),
											className: "hidden"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: prodUploadingImage,
											onClick: () => prodFileInputRef.current?.click(),
											className: "min-h-[36px] inline-flex items-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "add_a_photo"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: prodUploadingImage ? "Memproses..." : prodImageDataUrl ? "Ganti Foto" : "Unggah Foto Produk" })]
										}),
										prodImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setProdImageDataUrl(void 0),
											className: "min-h-[36px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
											children: "Pakai Foto Default"
										})
									]
								}),
								prodImageError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error",
									children: prodImageError
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Nama Produk"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: prodName,
								onChange: (e) => setProdName(e.target.value),
								placeholder: "Contoh: Nature Balance Salmon Kibble",
								className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Kategori Produk"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: prodCategory,
									onChange: (e) => setProdCategory(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md",
									children: PETSHOP_CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.id
									}, opt.id))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Jenis Hewan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: prodPetCategory,
									onChange: (e) => setProdPetCategory(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Semua Hewan",
										children: "Semua Hewan"
									}), PET_CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-3 gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Harga (Rp)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										value: prodPrice,
										onChange: (e) => setProdPrice(e.target.value),
										className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md tabular-nums"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Stok"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										value: prodStock,
										onChange: (e) => setProdStock(e.target.value),
										className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md tabular-nums"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Kemasan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: prodUnit,
										onChange: (e) => setProdUnit(e.target.value),
										placeholder: "1 kg",
										className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Status"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: prodStatus,
									onChange: (e) => setProdStatus(e.target.value),
									className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Tersedia",
										children: "Tersedia"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Habis",
										children: "Habis"
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center justify-between pt-5 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Produk Favorit"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: prodFeatured,
									onChange: (e) => setProdFeatured(e.target.checked),
									className: "w-4 h-4 accent-light-primary"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Deskripsi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: prodDescription,
								onChange: (e) => setProdDescription(e.target.value),
								placeholder: "Manfaat, komposisi, dan cara pakai produk...",
								className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => void handleSaveProductModal(),
							className: "w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg",
							children: productModalMode === "edit" ? "Simpan Perubahan Produk" : "Simpan Produk Baru"
						})
					]
				})
			}),
			qrPrintTargets && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrProductPrintModal, {
				products: qrPrintTargets,
				onClose: () => setQrPrintTargets(null)
			}),
			resetPwdTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg space-y-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-title text-title-md",
								children: ["Reset Sandi @", resetPwdTarget.username]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setResetPwdTarget(null),
								className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md",
								children: "Kata Sandi Baru (min. 6 karakter)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								minLength: 6,
								value: resetPwdValue,
								onChange: (e) => setResetPwdValue(e.target.value),
								placeholder: "Masukkan sandi baru",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: resetPwdValue.trim().length < 6,
							onClick: async () => {
								const res = await onUpdateStaffAccount(resetPwdTarget.id, { password: resetPwdValue.trim() });
								if (res.ok) {
									setStaffFeedback({
										type: "ok",
										text: `Kata sandi untuk @${resetPwdTarget.username} berhasil diperbarui.`
									});
									setResetPwdTarget(null);
								} else setStaffFeedback({
									type: "err",
									text: res.error || "Gagal memperbarui kata sandi."
								});
							},
							className: "w-full min-h-[42px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50",
							children: "Simpan Sandi Baru"
						})
					]
				})
			}),
			proofPreviewSrc && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				onClick: () => setProofPreviewSrc(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-md w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container p-gutter-md space-y-gutter-sm",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-title text-title-md",
							children: "Pratinjau QRIS / Bukti Pembayaran"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setProofPreviewSrc(null),
							className: "w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "close"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: proofPreviewSrc,
						alt: "Bukti QRIS",
						className: "w-full max-h-[70vh] object-contain rounded-xl bg-white p-2"
					})]
				})
			})
		]
	});
}
export { AdminScreen };
