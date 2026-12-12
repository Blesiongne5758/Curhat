import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { c as LUNEA_IMAGES, o as ResilientImage } from "./index-RE72Vaql.js";
import { t as RandomSpotlightBanner } from "./RandomSpotlightBanner-BKUDjDqO.js";
// src/screens/TantanganScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function TantanganScreen({ user, challengePost, poll, spotlightOffer, spotlightFeedback, initialTab = "tantangan", onNavigate, onSubmitChallengeComment, onVotePoll, onDeleteChallengePost, onDeletePoll, onAcceptSpotlight, onRejectSpotlight, onRerollSpotlight }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)(initialTab);
	const [commentText, setCommentText] = (0, import_react.useState)("");
	const [submittedSuccess, setSubmittedSuccess] = (0, import_react.useState)(false);
	const totalVotes = poll.options.reduce((acc, opt) => acc + opt.votes, 0);
	const canDeleteChallenge = challengePost.authorId === user.uid || challengePost.authorId === "me" || challengePost.authorId === "local-dreamer" || user.role === "admin";
	const canDeletePoll = poll.id !== "poll-daily-1" && (poll.authorId === user.uid || poll.authorId === "me" || poll.authorId === "local-dreamer" || user.role === "admin");
	const challengeImageSrc = challengePost.imageDataUrl || (challengePost.imageKey === "sunset" ? LUNEA_IMAGES.diarySunset : LUNEA_IMAGES.challengeLake);
	const handleSubmit = (e) => {
		e.preventDefault();
		const trimmed = commentText.trim();
		if (!trimmed) return;
		onSubmitChallengeComment(challengePost.id, trimmed);
		setCommentText("");
		setSubmittedSuccess(true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-gutter-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onNavigate("beranda"),
						"aria-label": "Kembali ke Beranda",
						className: "md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "arrow_back"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined material-symbols-filled text-headline-md text-accent",
						"aria-hidden": "true",
						children: "star"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
						children: "Tantangan Hari Ini"
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"aria-label": "Poin kebaikan",
				className: "inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined material-symbols-filled text-title-md text-accent",
					"aria-hidden": "true",
					children: "favorite"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-label text-label-md tabular-nums",
					children: [user.kindnessPoints, " Poin"]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-4xl w-full",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RandomSpotlightBanner, {
					offer: spotlightOffer,
					lastFeedback: spotlightFeedback,
					onAccept: onAcceptSpotlight,
					onReject: onRejectSpotlight,
					onReroll: onRerollSpotlight,
					onNavigateToResult: (target) => setActiveTab(target)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "tablist",
					"aria-label": "Menu Tantangan",
					className: "grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": activeTab === "tantangan",
						onClick: () => setActiveTab("tantangan"),
						className: `min-h-[40px] py-gutter-sm px-gutter-md rounded-full font-label text-label-md transition-colors ${activeTab === "tantangan" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
						children: "Tantangan Harian"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": activeTab === "polling",
						onClick: () => setActiveTab("polling"),
						className: `min-h-[40px] py-gutter-sm px-gutter-md rounded-full font-label text-label-md transition-colors ${activeTab === "polling" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
						children: "Jejak Pendapat"
					})]
				}),
				activeTab === "tantangan" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-7 flex flex-col gap-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty",
							children: "Berikan komentar membangun untuk postingan berikut:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
									className: "flex items-center justify-between gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
												"aria-hidden": "true",
												children: "person"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
											children: challengePost.authorLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: challengePost.timeLabel
										})] })]
									}), canDeleteChallenge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-label": "Hapus postingan tantangan",
										onClick: () => void onDeleteChallengePost(challengePost.id),
										className: "inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full text-light-error hover:bg-light-error-container/40 font-label text-label-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "delete"
										}), "Hapus"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty",
									children: challengePost.content
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative rounded-lg overflow-hidden",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
										src: challengeImageSrc,
										alt: "Ilustrasi tantangan kebaikan hari ini",
										fallbackIcon: "landscape",
										className: "w-full aspect-video object-cover"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute bottom-3 right-3 px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-label text-label-md tabular-nums",
											children: [
												"+ ",
												challengePost.pointsReward,
												" Poin"
											]
										})
									})]
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-5 flex flex-col gap-gutter-md",
						children: [submittedSuccess ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-success-container text-on-success-container p-gutter-md flex items-center gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "check_circle"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-body text-body-md",
								children: "Komentar positif terkirim! Kamu mendapatkan +15 Poin kebaikan."
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							className: "flex flex-col gap-gutter-md",
							onSubmit: handleSubmit,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Tuliskan dukungan positif"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 3,
									value: commentText,
									onChange: (e) => setCommentText(e.target.value),
									placeholder: "Tuliskan dukungan atau perspektif positif...",
									className: "w-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-lg",
									children: "Kirim Komentar"
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: [
									"Dukungan Komunitas (",
									challengePost.comments.length,
									")"
								]
							}), challengePost.comments.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm",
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
							}, c.id))]
						})]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md max-w-xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-accent",
									children: "Jejak Pendapat Komunitas"
								}), poll.sourceLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: ["· ", poll.sourceLabel]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
									children: [totalVotes, " suara"]
								}), canDeletePoll && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-label": "Hapus jejak pendapat",
									onClick: () => void onDeletePoll(poll.id),
									className: "inline-flex items-center gap-1 px-2 py-1 rounded-full text-light-error hover:bg-light-error-container/40 font-label text-label-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: "delete"
									}), "Hapus"]
								})]
							})]
						}),
						poll.imageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
								src: poll.imageDataUrl,
								alt: "Foto pendukung jejak pendapat",
								fallbackIcon: "image",
								className: "w-full max-h-56 object-cover"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface text-pretty",
							children: poll.question
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: poll.options.map((opt) => {
								const pct = totalVotes > 0 ? Math.round(opt.votes / totalVotes * 100) : 0;
								const isSelected = poll.votedOptionId === opt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => onVotePoll(opt.id),
									className: `relative overflow-hidden rounded-lg border p-gutter-md text-left transition-colors min-h-[48px] ${isSelected ? "border-light-primary dark:border-dark-primary bg-light-secondary-container/40 dark:bg-dark-secondary-container/40" : "border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high hover:border-light-primary"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "absolute inset-y-0 left-0 bg-light-secondary-container/50 dark:bg-dark-secondary-container/50 transition-all",
										style: { width: poll.votedOptionId ? `${pct}%` : "0%" }
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
											children: opt.label
										}), poll.votedOptionId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums shrink-0",
											children: [pct, "%"]
										})]
									})]
								}, opt.id);
							})
						}),
						poll.votedOptionId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-success dark:text-dark-primary",
							children: "Terima kasih sudah berpartisipasi dalam jejak pendapat hari ini!"
						})
					]
				})
			]
		})]
	});
}
export { TantanganScreen };
