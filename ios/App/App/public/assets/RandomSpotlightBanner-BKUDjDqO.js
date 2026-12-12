import { o as ResilientImage } from "./index-RE72Vaql.js";
import { t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
// src/components/RandomSpotlightBanner.tsx
var import_jsx_runtime = require_jsx_runtime();
function RandomSpotlightBanner({ offer, lastFeedback, onAccept, onReject, onReroll, onNavigateToResult }) {
	if (!offer && !lastFeedback) return null;
	if (!offer && lastFeedback) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-gutter-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-gutter-sm min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: `material-symbols-outlined text-title-lg shrink-0 ${lastFeedback.status === "accepted" ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
				"aria-hidden": "true",
				children: lastFeedback.status === "accepted" ? "check_circle" : "shield"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-body text-body-sm text-light-on-surface dark:text-dark-on-surface",
				children: lastFeedback.message
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-gutter-xs shrink-0",
			children: [lastFeedback.status === "accepted" && onNavigateToResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigateToResult("tantangan"),
				className: "min-h-[36px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
				children: "Lihat Hasilnya"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onReroll,
				className: "min-h-[36px] px-gutter-md py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
				children: "Cek Usulan Acak"
			})]
		})]
	});
	if (!offer) return null;
	const isPoll = offer.target === "polling";
	const targetTitle = isPoll ? "Jejak Pendapat Komunitas" : "Tantangan Harian (+15 Poin)";
	const sourceLabel = offer.sourceType === "diary" ? "Diary" : "Postingan Curhat";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Usulan Acak Sistem",
		className: "rounded-xl bg-light-secondary-container/45 dark:bg-dark-secondary-container/35 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-gutter-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
						"aria-hidden": "true",
						children: isPoll ? "poll" : "emoji_events"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
						children: ["Pilihan Acak Sistem · ", targetTitle]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: [
							"Sistem memilih secara acak ",
							sourceLabel,
							" milikmu untuk menginspirasi komunitas secara anonim. Kamu boleh menerima atau menolaknya."
						]
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onReroll,
					className: "min-h-[36px] inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: "shuffle"
					}), "Acak Lainnya"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-start gap-gutter-sm",
				children: [offer.imageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
					src: offer.imageDataUrl,
					alt: offer.title,
					fallbackIcon: "image",
					className: "w-16 h-16 rounded-md object-cover shrink-0"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 flex flex-col gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-label text-label-sm text-light-primary dark:text-dark-primary",
							children: [
								"Sumber: ",
								sourceLabel,
								" · Ditampilkan sebagai Anonim"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface line-clamp-3",
							children: [
								"“",
								offer.content,
								"”"
							]
						}),
						isPoll && offer.proposedPollQuestion && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1",
							children: ["Pertanyaan polling: ", offer.proposedPollQuestion]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-end gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => void onReject(offer),
					className: "min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error font-label text-label-md hover:bg-light-error-container/30 transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: "close"
					}), "Tolak"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => void onAccept(offer),
					className: "min-h-[40px] inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container transition-colors",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							"aria-hidden": "true",
							children: "check_circle"
						}),
						"Terima & Posting ke ",
						isPoll ? "Jejak Pendapat" : "Tantangan"
					]
				})]
			})
		]
	});
}
export { RandomSpotlightBanner as t };
