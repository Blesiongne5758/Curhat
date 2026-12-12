import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { h as getPetImage, m as getPetCategory, o as ResilientImage, u as PET_CATEGORY_OPTIONS } from "./index-RE72Vaql.js";
import { t as compressImageFileToDataUrl } from "./imageUpload-3Fz9oHJK.js";
// src/screens/PetsScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function PetsScreen({ pets, adoptionRequests, adoptionSettings, onNavigate, onToggleFavoritePet, onSubmitAdoption, onUpdateAdoptionStatus, onCreatePetOffer, onDeletePetOffer, onReportPet }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("cari-adopsi");
	const [selectedCategory, setSelectedCategory] = (0, import_react.useState)("Semua");
	const [previewPhoto, setPreviewPhoto] = (0, import_react.useState)(null);
	const [adoptTarget, setAdoptTarget] = (0, import_react.useState)(null);
	const [applicantName, setApplicantName] = (0, import_react.useState)("");
	const [contact, setContact] = (0, import_react.useState)("");
	const [adoptQrisProofDataUrl, setAdoptQrisProofDataUrl] = (0, import_react.useState)(void 0);
	const [adoptProofError, setAdoptProofError] = (0, import_react.useState)(null);
	const adoptProofInputRef = (0, import_react.useRef)(null);
	const [adoptSubmitted, setAdoptSubmitted] = (0, import_react.useState)(false);
	const [reportPetTarget, setReportPetTarget] = (0, import_react.useState)(null);
	const [reportReason, setReportReason] = (0, import_react.useState)("");
	const [reportSent, setReportSent] = (0, import_react.useState)(false);
	const [showOfferModal, setShowOfferModal] = (0, import_react.useState)(false);
	const [offerName, setOfferName] = (0, import_react.useState)("");
	const [offerCategory, setOfferCategory] = (0, import_react.useState)("Kucing");
	const [offerGender, setOfferGender] = (0, import_react.useState)("male");
	const [offerMeta, setOfferMeta] = (0, import_react.useState)("");
	const [offerLoc, setOfferLoc] = (0, import_react.useState)("");
	const [offerFee, setOfferFee] = (0, import_react.useState)("");
	const [offerDesc, setOfferDesc] = (0, import_react.useState)("");
	const [offerImageDataUrl, setOfferImageDataUrl] = (0, import_react.useState)(void 0);
	const [offerImageError, setOfferImageError] = (0, import_react.useState)(null);
	const [offerUploadingImage, setOfferUploadingImage] = (0, import_react.useState)(false);
	const offerFileInputRef = (0, import_react.useRef)(null);
	const myOffers = pets.filter((p) => p.isMine);
	const categoryCounts = (0, import_react.useMemo)(() => {
		const counts = { Semua: pets.length };
		for (const opt of PET_CATEGORY_OPTIONS) counts[opt.id] = 0;
		for (const pet of pets) {
			const cat = getPetCategory(pet);
			counts[cat] = (counts[cat] || 0) + 1;
		}
		return counts;
	}, [pets]);
	const filteredPets = (0, import_react.useMemo)(() => {
		if (selectedCategory === "Semua") return pets;
		return pets.filter((pet) => getPetCategory(pet) === selectedCategory);
	}, [pets, selectedCategory]);
	(0, import_react.useEffect)(() => {
		if (!previewPhoto) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") setPreviewPhoto(null);
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [previewPhoto]);
	const getCategoryDefaultImageKey = (category) => {
		return PET_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.defaultImageKey || "cat";
	};
	const getPetDisplaySrc = (pet) => pet.imageDataUrl || getPetImage(pet.imageKey);
	const handleOpenPetPreview = (pet) => {
		setPreviewPhoto({
			src: getPetDisplaySrc(pet),
			title: pet.name,
			category: getPetCategory(pet),
			subtitle: pet.meta,
			location: pet.location,
			status: pet.status,
			pet
		});
	};
	const handleOfferFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setOfferImageError(null);
		setOfferUploadingImage(true);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setOfferImageDataUrl(compressed);
		} catch (err) {
			setOfferImageError(err instanceof Error ? err.message : "Gagal memproses foto hewan.");
		} finally {
			setOfferUploadingImage(false);
			if (offerFileInputRef.current) offerFileInputRef.current.value = "";
		}
	};
	const handleOpenAdopt = (pet) => {
		setAdoptTarget(pet);
		setAdoptSubmitted(false);
		setApplicantName("");
		setContact("");
		setAdoptQrisProofDataUrl(void 0);
		setAdoptProofError(null);
	};
	const handleAdoptProofFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setAdoptProofError(null);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setAdoptQrisProofDataUrl(compressed);
		} catch (err) {
			setAdoptProofError(err instanceof Error ? err.message : "Gagal membaca file bukti QRIS.");
		} finally {
			if (adoptProofInputRef.current) adoptProofInputRef.current.value = "";
		}
	};
	const handleConfirmAdopt = async () => {
		if (!adoptTarget) return;
		await onSubmitAdoption(adoptTarget, applicantName.trim() || "Dreamer", contact.trim() || "0812xxxx", adoptQrisProofDataUrl);
		setAdoptSubmitted(true);
	};
	const handlePublishOffer = async () => {
		const defaultMetaByCategory = `${offerCategory} · 3 bulan · Sehat`;
		const imageKey = getCategoryDefaultImageKey(offerCategory);
		await onCreatePetOffer({
			name: offerName.trim() || "Luna",
			category: offerCategory,
			gender: offerGender,
			meta: offerMeta.trim() || defaultMetaByCategory,
			location: offerLoc.trim() || "Jakarta",
			feeLabel: offerFee.trim() || "Rp200.000",
			description: offerDesc.trim() || "Hewan sehat, ramah, dan siap menjadi teman baru di rumahmu.",
			imageKey,
			imageDataUrl: offerImageDataUrl
		});
		setOfferName("");
		setOfferCategory("Kucing");
		setOfferGender("male");
		setOfferMeta("");
		setOfferLoc("");
		setOfferFee("");
		setOfferDesc("");
		setOfferImageDataUrl(void 0);
		setOfferImageError(null);
		setShowOfferModal(false);
		setActiveTab("tawaran-saya");
	};
	const offerPreviewSrc = offerImageDataUrl || getPetImage(getCategoryDefaultImageKey(offerCategory));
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
							onClick: () => onNavigate("beranda"),
							"aria-label": "Kembali ke Beranda",
							className: "md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "arrow_back"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined material-symbols-filled text-headline-md text-light-primary dark:text-dark-primary",
							"aria-hidden": "true",
							children: "pets"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
							children: "Pets Adoption"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-xs shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onNavigate("petshop"),
						"aria-label": "Buka Petshop",
						title: "Buka Petshop",
						className: "inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:opacity-90 transition-opacity shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "storefront"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setShowOfferModal(true),
						"aria-label": "Tawarkan Hewan Adopsi",
						title: "Tawarkan Hewan Adopsi",
						className: "inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "add"
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "tablist",
							"aria-label": "Menu Adopsi",
							className: "grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm w-full",
							children: [{
								id: "cari-adopsi",
								label: "Cari Adopsi"
							}, {
								id: "tawaran-saya",
								label: "Tawaran Saya"
							}].map((tab) => {
								const selected = activeTab === tab.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									role: "tab",
									"aria-selected": selected,
									onClick: () => setActiveTab(tab.id),
									className: `min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: tab.label
									})
								}, tab.id);
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: adoptionSettings.waiveDowry ? `Bebas biaya mahar · Biaya layanan ${adoptionSettings.adminFeeLabel}` : `Biaya layanan ${adoptionSettings.adminFeeLabel}`
						})]
					}),
					activeTab === "cari-adopsi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "group",
							"aria-label": "Kategori Jenis Hewan Peliharaan",
							className: "flex items-center gap-gutter-xs overflow-x-auto pb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": selectedCategory === "Semua",
								onClick: () => setSelectedCategory("Semua"),
								className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border shrink-0 transition-colors ${selectedCategory === "Semua" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-xs" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-sm",
									"aria-hidden": "true",
									children: "apps"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-label text-label-md whitespace-nowrap",
									children: [
										"Semua (",
										categoryCounts.Semua || 0,
										")"
									]
								})]
							}), PET_CATEGORY_OPTIONS.map((cat) => {
								const isSelected = selectedCategory === cat.id;
								const count = categoryCounts[cat.id] || 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": isSelected,
									onClick: () => setSelectedCategory(cat.id),
									className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border shrink-0 transition-colors ${isSelected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-xs" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-sm",
										"aria-hidden": "true",
										children: cat.icon
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-md whitespace-nowrap",
										children: [cat.label, count > 0 ? ` (${count})` : ""]
									})]
								}, cat.id);
							})]
						}), filteredPets.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant",
									"aria-hidden": "true",
									children: "pets"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [
										"Belum ada hewan peliharaan kategori ",
										selectedCategory,
										" yang ditawarkan saat ini."
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-center gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setSelectedCategory("Semua"),
										className: "min-h-[40px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
										children: "Tampilkan Semua Hewan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											if (selectedCategory !== "Semua") setOfferCategory(selectedCategory);
											setShowOfferModal(true);
										},
										className: "min-h-[40px] px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
										children: ["Tawarkan ", selectedCategory]
									})]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md",
							children: filteredPets.map((pet) => {
								const petCategory = getPetCategory(pet);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative group",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleOpenPetPreview(pet),
												"aria-label": `Lihat foto ${pet.name} ke layar penuh`,
												className: "block w-full text-left cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
													src: getPetDisplaySrc(pet),
													alt: `${pet.name}, siap diadopsi`,
													fallbackIcon: "pets",
													className: "w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													className: "absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-xs shadow-sm",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														children: "fullscreen"
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "pointer-events-none absolute bottom-3 left-3 px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-label text-label-md",
													children: pet.status === "Tersedia" ? "Siap Diadopsi" : pet.status
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": `Laporkan ${pet.name}`,
												onClick: () => {
													setReportPetTarget(pet);
													setReportReason("");
													setReportSent(false);
												},
												className: "absolute top-3 left-3 w-9 h-9 rounded-full bg-light-surface-container-lowest/90 flex items-center justify-center text-light-on-surface-variant shadow-sm",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "flag"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": `Simpan ${pet.name} ke favorit`,
												onClick: () => onToggleFavoritePet(pet.id),
												className: "absolute top-3 right-3 w-10 h-10 rounded-full bg-light-surface-container-lowest/90 flex items-center justify-center text-accent shadow-sm",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-title-lg ${pet.isFavorited ? "material-symbols-filled" : ""}`,
													"aria-hidden": "true",
													children: pet.isFavorited ? "favorite" : "favorite_border"
												})
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-gutter-lg flex flex-col gap-gutter-md",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-gutter-xs min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
														className: "font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface truncate",
														children: pet.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0",
														"aria-hidden": "true",
														children: pet.gender
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-gutter-sm py-0.5 rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm shrink-0",
													children: petCategory
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: pet.meta
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-gutter-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "inline-flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary",
														"aria-hidden": "true",
														children: "location_on"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-body text-body-md",
														children: pet.location
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-accent-container text-on-accent-container",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md",
														"aria-hidden": "true",
														children: "payments"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-label text-label-lg tabular-nums",
														children: adoptionSettings.waiveDowry ? "Gratis Mahar" : pet.feeLabel
													})]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty",
												children: pet.description
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
										className: "px-gutter-lg pb-gutter-lg pt-gutter-xs",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: pet.status === "Diadopsi",
											onClick: () => handleOpenAdopt(pet),
											className: `w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full shadow-sm transition-colors duration-state-change ${pet.status === "Diadopsi" ? "bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-lg",
												children: pet.status === "Diadopsi" ? "Sudah Diadopsi" : "Ajukan Adopsi"
											})
										})
									})]
								}, pet.id);
							})
						})]
					}),
					activeTab === "tawaran-saya" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-lg",
						children: [myOffers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm shadow-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary",
									"aria-hidden": "true",
									children: "pets"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
									children: "Belum ada tawaran adopsi darimu"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md",
									children: "Kamu bisa menawarkan kucing, anjing, kelinci, burung, hamster, ikan, atau hewan peliharaan lainnya agar menemukan rumah penuh kasih."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowOfferModal(true),
									className: "mt-1 inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-lg py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: "add"
									}), "Tawarkan Hewan"]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
							children: myOffers.map((pet) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-md min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleOpenPetPreview(pet),
										"aria-label": `Lihat foto ${pet.name} ke layar penuh`,
										className: "relative shrink-0 rounded-md overflow-hidden cursor-zoom-in group",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
											src: getPetDisplaySrc(pet),
											alt: pet.name,
											fallbackIcon: "pets",
											className: "w-14 h-14 rounded-md object-cover"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											className: "absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												children: "fullscreen"
											})
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
												children: pet.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-1.5 py-0.5 rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm shrink-0",
												children: getPetCategory(pet)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
											children: [
												pet.meta,
												" · ",
												pet.location
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: pet.status
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": `Hapus tawaran ${pet.name}`,
										onClick: () => void onDeletePetOffer(pet.id),
										className: "w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "delete"
										})
									})]
								})]
							}, pet.id))
						}), adoptionRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "flex flex-col gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Pengajuan Adopsi Masuk"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
								children: adoptionRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
												className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
												children: [
													req.petName,
													" · ",
													req.applicantName
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: [
													"Kontak: ",
													req.contact,
													req.paymentStatus ? ` · Mahar: ${req.paymentStatus}` : ""
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
												children: req.status
											})]
										}),
										req.qrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: req.qrisProofDataUrl,
												alt: `Bukti QRIS mahar ${req.petName}`,
												className: "w-16 h-16 rounded-lg object-cover border border-light-outline-variant bg-white"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Bukti pembayaran QRIS mahar telah diunggah"
											})]
										}),
										req.status === "Menunggu" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-xs pt-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onUpdateAdoptionStatus(req.petId, req.id, "Disetujui"),
												className: "flex-1 min-h-[36px] rounded-full bg-light-primary text-light-on-primary font-label text-label-md",
												children: "Setujui"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onUpdateAdoptionStatus(req.petId, req.id, "Ditolak"),
												className: "flex-1 min-h-[36px] rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
												children: "Tolak"
											})]
										})
									]
								}, req.id))
							})]
						})]
					})
				]
			}),
			showOfferModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Tawarkan Hewan Adopsi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setShowOfferModal(false),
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
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Foto Hewan"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setPreviewPhoto({
											src: offerPreviewSrc,
											title: offerName.trim() || `Foto ${offerCategory}`,
											category: offerCategory,
											subtitle: offerMeta.trim() || `${offerCategory} · Siap Diadopsi`,
											location: offerLoc.trim() || void 0
										}),
										"aria-label": "Lihat foto pratinjau layar penuh",
										className: "block w-full cursor-zoom-in",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
											src: offerPreviewSrc,
											alt: `Pratinjau foto ${offerCategory}`,
											fallbackIcon: "pets",
											className: "w-full h-40 object-cover"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											className: "absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												children: "fullscreen"
											})
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: offerFileInputRef,
											type: "file",
											accept: "image/*",
											onChange: (e) => void handleOfferFileChange(e),
											className: "hidden"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: offerUploadingImage,
											onClick: () => offerFileInputRef.current?.click(),
											className: "min-h-[36px] inline-flex items-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "add_a_photo"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: offerUploadingImage ? "Memproses..." : offerImageDataUrl ? "Ganti Foto" : "Unggah Foto Hewan" })]
										}),
										offerImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setOfferImageDataUrl(void 0),
											className: "min-h-[36px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
											children: "Hapus Foto"
										})
									]
								}),
								offerImageError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error",
									children: offerImageError
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Kategori Hewan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: offerCategory,
									onChange: (e) => setOfferCategory(e.target.value),
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: PET_CATEGORY_OPTIONS.map((cat) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: cat.id,
										children: cat.label
									}, cat.id))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Jenis Kelamin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: offerGender,
									onChange: (e) => setOfferGender(e.target.value),
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "male",
										children: "Jantan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "female",
										children: "Betina"
									})]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Nama Hewan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: offerName,
								onChange: (e) => setOfferName(e.target.value),
								placeholder: "Contoh: Luna / Bruno / Mochi",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Ras, Usia & Kondisi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: offerMeta,
								onChange: (e) => setOfferMeta(e.target.value),
								placeholder: `Contoh: ${offerCategory} · 3 bulan · Sehat`,
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Lokasi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: offerLoc,
									onChange: (e) => setOfferLoc(e.target.value),
									placeholder: "Jakarta",
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Biaya Mahar"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: offerFee,
									onChange: (e) => setOfferFee(e.target.value),
									placeholder: "Rp200.000",
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Deskripsi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: offerDesc,
								onChange: (e) => setOfferDesc(e.target.value),
								placeholder: "Ceritakan sifat dan kebiasaan hewan...",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => void handlePublishOffer(),
							className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
							children: "Publikasikan Tawaran"
						})
					]
				})
			}),
			previewPhoto && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": `Pratinjau foto ${previewPhoto.title}`,
				onClick: () => setPreviewPhoto(null),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Tutup pratinjau foto",
					onClick: () => setPreviewPhoto(null),
					className: "fixed top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-headline-md",
						"aria-hidden": "true",
						children: "close"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-5xl w-full flex flex-col items-center gap-gutter-md",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
						src: previewPhoto.src,
						alt: previewPhoto.title,
						fallbackIcon: "pets",
						className: "max-w-full max-h-[76vh] w-auto h-auto object-contain rounded-xl shadow-2xl"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full max-w-xl rounded-xl bg-white/10 border border-white/15 backdrop-blur-md px-gutter-lg py-gutter-md text-white flex flex-wrap items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-xs flex-wrap",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-headline text-title-lg text-white",
										children: previewPhoto.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-white/20 font-label text-label-sm text-white",
										children: previewPhoto.category
									}),
									previewPhoto.status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-emerald-500/25 font-label text-label-sm text-emerald-200",
										children: previewPhoto.status === "Tersedia" ? "Siap Diadopsi" : previewPhoto.status
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-white/80",
								children: [previewPhoto.subtitle, previewPhoto.location ? ` · ${previewPhoto.location}` : ""]
							})]
						}), previewPhoto.pet && previewPhoto.pet.status !== "Diadopsi" && !previewPhoto.pet.isMine && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								const target = previewPhoto.pet;
								setPreviewPhoto(null);
								handleOpenAdopt(target);
							},
							className: "min-h-[40px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0",
							children: "Ajukan Adopsi"
						})]
					})]
				})]
			}),
			adoptTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
							children: ["Ajukan Adopsi ", adoptTarget.name]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup",
							onClick: () => setAdoptTarget(null),
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}), !adoptSubmitted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-body-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: ["Mahar Adopsi · Admin ", adoptionSettings.adminFeeLabel]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-title text-title-sm text-light-primary dark:text-dark-primary tabular-nums",
									children: adoptionSettings.waiveDowry ? "Gratis Mahar" : adoptTarget.feeLabel
								})]
							}),
							adoptionSettings.adminQrisImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-white p-3 border border-light-outline-variant flex flex-col items-center gap-1.5 text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: adoptionSettings.adminQrisImageDataUrl,
									alt: "QRIS Pembayaran Mahar Adopsi Lunea",
									className: "max-h-44 object-contain rounded-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-neutral-700",
									children: "Scan QRIS untuk pembayaran mahar adopsi, lalu upload bukti bayar di bawah."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Nama Pengaju"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: applicantName,
									onChange: (e) => setApplicantName(e.target.value),
									placeholder: "Nama lengkapmu",
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Kontak / WhatsApp"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "tel",
									value: contact,
									onChange: (e) => setContact(e.target.value),
									placeholder: "0812xxxxxxxx",
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-gutter-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
										children: "Upload Bukti QRIS Pembayaran Mahar"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: adoptProofInputRef,
										type: "file",
										accept: "image/*",
										onChange: (e) => void handleAdoptProofFileChange(e),
										className: "hidden"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-gutter-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => adoptProofInputRef.current?.click(),
											className: "min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "qr_code_2"
											}), adoptQrisProofDataUrl ? "Ganti Bukti QRIS" : "Upload Bukti QRIS"]
										}), adoptQrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setAdoptQrisProofDataUrl(void 0),
											className: "min-h-[38px] px-gutter-sm rounded-full text-light-error font-label text-label-md",
											children: "Hapus"
										})]
									}),
									adoptQrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: adoptQrisProofDataUrl,
										alt: "Pratinjau bukti bayar mahar QRIS",
										className: "w-24 h-24 object-cover rounded-lg border border-light-outline-variant mt-1 bg-white"
									}),
									adoptProofError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-error",
										children: adoptProofError
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void handleConfirmAdopt(),
								className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
								children: "Kirim Pengajuan"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center mx-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-headline-md",
									"aria-hidden": "true",
									children: "check_circle"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty",
								children: "Pengajuan adopsi terkirim! Pengasuh hewan akan segera menghubungimu."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAdoptTarget(null),
								className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
								children: "Selesai"
							})
						]
					})]
				})
			}),
			reportPetTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
							children: ["Laporkan Listing ", reportPetTarget.name]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup",
							onClick: () => setReportPetTarget(null),
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}), reportSent ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: [
								"Laporan untuk ",
								reportPetTarget.name,
								" telah dikirim ke tim moderasi Lunea."
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setReportPetTarget(null),
							className: "w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg",
							children: "Selesai"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						value: reportReason,
						onChange: (e) => setReportReason(e.target.value),
						placeholder: "Alasan pelaporan (misal: informasi tidak sesuai)...",
						className: "w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant p-gutter-md text-body-md"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: async () => {
							await onReportPet(reportPetTarget, reportReason.trim() || `Verifikasi listing ${reportPetTarget.name}`);
							setReportSent(true);
						},
						className: "w-full min-h-[44px] py-2 rounded-full bg-accent text-on-accent font-label text-label-lg",
						children: "Kirim Laporan"
					})] })]
				})
			})
		]
	});
}
export { PetsScreen };
