import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { t as QrCameraScannerModal } from "./QrCameraScannerModal-DWAWSA-v.js";
import { t as QrProductPrintModal } from "./QrProductPrintModal-LL6q_k7b.js";
import { d as formatRupiah, g as getPetshopProductImage, l as PETSHOP_CATEGORY_OPTIONS, o as ResilientImage, u as PET_CATEGORY_OPTIONS } from "./index-RE72Vaql.js";
import { t as compressImageFileToDataUrl } from "./imageUpload-3Fz9oHJK.js";
// src/screens/VendorPetshopScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function VendorPetshopScreen({ user, products, petshopSettings, adoptionSettings, orders, adoptionRequests, onNavigate, onAddProduct, onUpdateProduct, onDeleteProduct, onSavePetshopSettings, onSaveVendorQris, onSaveAdminQris, onPlacePosOrder, onUpdateOrderStatus, onUpdateAdoptionStatus }) {
	const defaultTab = user.staffRole === "marketing" ? "marketing" : user.staffRole === "keuangan" ? "keuangan" : "vendor";
	const [activeTab, setActiveTab] = (0, import_react.useState)(defaultTab);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const vendorQrisInputRef = (0, import_react.useRef)(null);
	const adminShopQrisInputRef = (0, import_react.useRef)(null);
	const adminAdoptQrisInputRef = (0, import_react.useRef)(null);
	const posProofInputRef = (0, import_react.useRef)(null);
	const [showCameraScanner, setShowCameraScanner] = (0, import_react.useState)(false);
	const [printProducts, setPrintProducts] = (0, import_react.useState)(null);
	const [posCart, setPosCart] = (0, import_react.useState)([]);
	const [posBuyerName, setPosBuyerName] = (0, import_react.useState)("Pelanggan Gerai");
	const [posContact, setPosContact] = (0, import_react.useState)("");
	const [posPaymentMethod, setPosPaymentMethod] = (0, import_react.useState)("QRIS Vendor");
	const [posProofDataUrl, setPosProofDataUrl] = (0, import_react.useState)(void 0);
	const [posSubmitting, setPosSubmitting] = (0, import_react.useState)(false);
	const [showAddForm, setShowAddForm] = (0, import_react.useState)(false);
	const [newName, setNewName] = (0, import_react.useState)("");
	const [newCategory, setNewCategory] = (0, import_react.useState)("Makanan & Camilan");
	const [newPetCategory, setNewPetCategory] = (0, import_react.useState)("Kucing");
	const [newPrice, setNewPrice] = (0, import_react.useState)("45000");
	const [newStock, setNewStock] = (0, import_react.useState)("25");
	const [newUnit, setNewUnit] = (0, import_react.useState)("1 kg");
	const [newDesc, setNewDesc] = (0, import_react.useState)("");
	const [newProductImage, setNewProductImage] = (0, import_react.useState)(void 0);
	const newProductFileRef = (0, import_react.useRef)(null);
	const [promoDraft, setPromoDraft] = (0, import_react.useState)(petshopSettings.promoBanner);
	const [storeNameDraft, setStoreNameDraft] = (0, import_react.useState)(petshopSettings.storeName);
	const [previewProofImg, setPreviewProofImg] = (0, import_react.useState)(null);
	const canAccessTab = (tab) => {
		if (user.role === "admin") return true;
		if (tab === "vendor") return user.staffRole === "vendor_petshop" || !user.staffRole;
		if (tab === "marketing") return user.staffRole === "marketing";
		if (tab === "keuangan") return user.staffRole === "keuangan";
		return false;
	};
	const handleUploadQrisImage = async (file, handler) => {
		if (!file) return;
		try {
			await handler(await compressImageFileToDataUrl(file));
			setNotice("Gambar QRIS pembayaran berhasil disimpan dan disinkronkan.");
		} catch (err) {
			setNotice(err instanceof Error ? err.message : "Gagal memproses gambar QRIS.");
		}
	};
	const addProductToPosCart = (product) => {
		setPosCart((prev) => {
			const idx = prev.findIndex((i) => i.product.id === product.id);
			if (idx !== -1) return prev.map((item, i) => i === idx ? {
				...item,
				quantity: Math.min(99, item.quantity + 1)
			} : item);
			return [...prev, {
				product,
				quantity: 1
			}];
		});
		setNotice(`"${product.name}" ditambahkan ke keranjang kasir.`);
	};
	const posSubtotal = (0, import_react.useMemo)(() => posCart.reduce((sum, item) => sum + item.product.priceIdr * item.quantity, 0), [posCart]);
	const activePosQrisImage = posPaymentMethod === "QRIS Vendor" ? petshopSettings.vendorQrisImageDataUrl : posPaymentMethod === "QRIS Admin" ? petshopSettings.adminQrisImageDataUrl : void 0;
	const handleCheckoutPos = async (e) => {
		e.preventDefault();
		if (posCart.length === 0 || posSubmitting) return;
		setPosSubmitting(true);
		try {
			await onPlacePosOrder({
				buyerName: posBuyerName.trim() || "Pelanggan Gerai",
				contact: posContact.trim() || "Kasir Langsung",
				shippingAddress: "Pembelian Langsung Gerai Petshop (Scan QR)",
				items: posCart,
				subtotalIdr: posSubtotal,
				shippingFeeIdr: 0,
				handlingFeeIdr: 0,
				totalIdr: posSubtotal,
				paymentMethod: posPaymentMethod,
				qrisProofDataUrl: posProofDataUrl,
				sourceChannel: "Scan Kasir Vendor"
			});
			setPosCart([]);
			setPosProofDataUrl(void 0);
			setPosContact("");
			setNotice("Transaksi kasir QR berhasil dicatat dan stok produk diperbarui.");
		} finally {
			setPosSubmitting(false);
		}
	};
	const handleCreateProductSubmit = async (e) => {
		e.preventDefault();
		if (!newName.trim()) return;
		const catOpt = PETSHOP_CATEGORY_OPTIONS.find((c) => c.id === newCategory);
		const parsedPrice = Math.max(0, Number(newPrice) || 0);
		const parsedStock = Math.max(0, Number(newStock) || 0);
		await onAddProduct({
			name: newName.trim(),
			category: newCategory,
			petCategory: newPetCategory,
			priceIdr: parsedPrice,
			stock: parsedStock,
			unitLabel: newUnit.trim() || "1 pcs",
			description: newDesc.trim() || "Produk berkualitas dari mitra supplier Lunea Petshop.",
			status: parsedStock > 0 ? "Tersedia" : "Habis",
			imageKey: catOpt?.defaultImageKey || "food",
			imageDataUrl: newProductImage,
			isFeatured: false
		});
		setNewName("");
		setNewDesc("");
		setNewProductImage(void 0);
		setShowAddForm(false);
		setNotice("Produk baru supplier berhasil ditambahkan ke katalog.");
	};
	const financeMetrics = (0, import_react.useMemo)(() => {
		return {
			totalRevenue: orders.filter((o) => o.status !== "Dibatalkan").reduce((sum, o) => sum + (o.totalIdr || 0), 0),
			verifiedCount: orders.filter((o) => o.paymentStatus === "Terverifikasi" || o.status === "Selesai").length,
			pendingQrisOrders: orders.filter((o) => (o.paymentMethod === "QRIS Admin" || o.paymentMethod === "QRIS Vendor") && o.paymentStatus !== "Terverifikasi").length,
			adoptionProofs: adoptionRequests.filter((r) => Boolean(r.qrisProofDataUrl)).length
		};
	}, [orders, adoptionRequests]);
	const handleExportFinanceCsv = () => {
		const header = "ID Pesanan,Tanggal,Pembeli,Kanal,Metode Pembayaran,Status Pembayaran,Status Pesanan,Total IDR,Ringkasan\n";
		const rows = orders.map((o) => [
			o.id,
			`"${o.createdAtLabel}"`,
			`"${o.buyerName.replace(/"/g, "\"\"")}"`,
			`"${o.sourceChannel || "Katalog"}"`,
			`"${o.paymentMethod || "COD"}"`,
			`"${o.paymentStatus || "-"}"`,
			`"${o.status}"`,
			o.totalIdr,
			`"${o.itemsSummary.replace(/"/g, "\"\"")}"`
		].join(",")).join("\n");
		const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `laporan-keuangan-lunea-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen pb-28 md:pb-10 px-gutter-md md:px-gutter-xl pt-gutter-lg max-w-6xl mx-auto space-y-gutter-lg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-gutter-xs text-light-primary dark:text-dark-primary font-label text-label-sm uppercase tracking-wider",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "store"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: user.divisionName || (user.staffRole === "marketing" ? "Divisi Marketing" : user.staffRole === "keuangan" ? "Divisi Keuangan" : "Portal Mitra Vendor Petshop") })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface mt-1",
						children: "Workspace Operasional Mitra & Staf"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: [
							"Masuk sebagai ",
							user.displayName,
							" (@",
							user.username,
							") · Kelola QRIS pembayaran, QR label produk, scan kasir kamera, promo, dan verifikasi keuangan."
						]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-gutter-sm shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onNavigate("petshop"),
						className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md flex items-center gap-1 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "storefront"
						}), "Lihat Petshop"]
					}), user.role === "admin" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onNavigate("admin"),
						className: "min-h-[44px] px-gutter-md rounded-xl bg-accent text-on-accent font-label text-label-md flex items-center gap-1 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "admin_panel_settings"
						}), "Admin Dashboard"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-gutter-xs",
				children: [
					canAccessTab("vendor") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveTab("vendor"),
						className: `min-h-[44px] px-gutter-lg rounded-xl font-label text-label-md flex items-center gap-gutter-xs whitespace-nowrap transition-colors ${activeTab === "vendor" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "qr_code_scanner"
						}), "Vendor Supplier · QR & Kasir"]
					}),
					canAccessTab("marketing") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveTab("marketing"),
						className: `min-h-[44px] px-gutter-lg rounded-xl font-label text-label-md flex items-center gap-gutter-xs whitespace-nowrap transition-colors ${activeTab === "marketing" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "campaign"
						}), "Marketing & Promo"]
					}),
					canAccessTab("keuangan") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveTab("keuangan"),
						className: `min-h-[44px] px-gutter-lg rounded-xl font-label text-label-md flex items-center gap-gutter-xs whitespace-nowrap transition-colors ${activeTab === "keuangan" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "account_balance_wallet"
						}), "Keuangan & Verifikasi QRIS"]
					})
				]
			}),
			notice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container px-gutter-md py-gutter-sm font-body text-body-md flex items-center justify-between gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notice }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setNotice(null),
					className: "font-label text-label-sm underline shrink-0",
					children: "Tutup"
				})]
			}),
			activeTab === "vendor" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-gutter-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "lg:col-span-5 rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "QRIS Pembayaran Vendor Petshop"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Upload gambar QRIS rekening/gerai vendor untuk pembayaran produk di kasir maupun checkout pembeli."
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 p-gutter-md flex flex-col items-center justify-center text-center min-h-[220px]",
								children: petshopSettings.vendorQrisImageDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: petshopSettings.vendorQrisImageDataUrl,
									alt: "QRIS Vendor Petshop",
									className: "max-h-52 rounded-xl object-contain bg-white p-2 border border-light-outline-variant"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-4xl",
										children: "qr_code_2"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm",
										children: "Belum ada QRIS Vendor yang diunggah."
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: vendorQrisInputRef,
								type: "file",
								accept: "image/*",
								className: "hidden",
								onChange: (e) => {
									const f = e.target.files?.[0];
									handleUploadQrisImage(f, async (dataUrl) => {
										await onSaveVendorQris(dataUrl);
									});
									e.target.value = "";
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => vendorQrisInputRef.current?.click(),
									className: "flex-1 min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md flex items-center justify-center gap-1 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										children: "upload"
									}), petshopSettings.vendorQrisImageDataUrl ? "Ganti Gambar QRIS" : "Upload QRIS Vendor"]
								}), petshopSettings.vendorQrisImageDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void onSaveVendorQris(null),
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error font-label text-label-md",
									children: "Hapus"
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "lg:col-span-7 rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Kasir Scan QR Kamera & Keranjang POS"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Scan QR Code produk menggunakan kamera perangkat untuk otomatis masuk ke keranjang dan bayar via QRIS."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setShowCameraScanner(true),
								className: "min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md flex items-center gap-1.5 shrink-0 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									children: "photo_camera"
								}), "Scan QR Kamera"]
							})]
						}), posCart.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center space-y-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: [
									"Keranjang kasir kosong. Tekan ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Scan QR Kamera" }),
									" atau tombol ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "+ Keranjang" }),
									" pada daftar produk di bawah."
								]
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleCheckoutPos,
							className: "space-y-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-xl border border-light-outline-variant dark:border-dark-outline-variant",
									children: posCart.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate",
												children: item.product.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
												children: [
													formatRupiah(item.product.priceIdr),
													" × ",
													item.quantity
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-xs shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setPosCart((prev) => prev.map((entry) => entry.product.id === item.product.id ? {
														...entry,
														quantity: entry.quantity - 1
													} : entry).filter((entry) => entry.quantity > 0)),
													className: "w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high font-title",
													children: "-"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-7 text-center font-mono tabular-nums",
													children: item.quantity
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => addProductToPosCart(item.product),
													className: "w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high font-title",
													children: "+"
												})
											]
										})]
									}, item.product.id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: posBuyerName,
											onChange: (e) => setPosBuyerName(e.target.value),
											placeholder: "Nama Pembeli",
											className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-body-md"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: posContact,
											onChange: (e) => setPosContact(e.target.value),
											placeholder: "No. HP / WhatsApp",
											className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-body-md"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: posPaymentMethod,
											onChange: (e) => setPosPaymentMethod(e.target.value),
											className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-body-md",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "QRIS Vendor",
													children: "QRIS Vendor Petshop"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "QRIS Admin",
													children: "QRIS Admin Lunea"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "COD",
													children: "Tunai / COD"
												})
											]
										})
									]
								}),
								activePosQrisImage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col sm:flex-row items-center gap-gutter-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: activePosQrisImage,
										alt: posPaymentMethod,
										className: "w-36 h-36 object-contain bg-white p-1.5 rounded-xl border border-light-outline-variant shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-gutter-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-title text-label-lg",
												children: [
													"Tunjukkan ",
													posPaymentMethod,
													" kepada Pembeli"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: ["Total tagihan: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													className: "tabular-nums",
													children: formatRupiah(posSubtotal)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: posProofInputRef,
												type: "file",
												accept: "image/*",
												className: "hidden",
												onChange: (e) => {
													const f = e.target.files?.[0];
													if (f) compressImageFileToDataUrl(f).then(setPosProofDataUrl);
													e.target.value = "";
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => posProofInputRef.current?.click(),
												className: "min-h-[40px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm",
												children: posProofDataUrl ? "Bukti QRIS Terlampir ✓" : "Lampirkan Bukti QRIS (Opsional)"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-gutter-md pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Total Pembayaran"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-headline text-title-lg text-light-primary dark:text-dark-primary tabular-nums",
										children: formatRupiah(posSubtotal)
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: posSubmitting,
										className: "min-h-[48px] px-gutter-xl rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap",
										children: posSubmitting ? "Memproses..." : "Proses Pembayaran Kasir"
									})]
								})
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Produk Petshop & Cetak QR Code Harga"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Cetak label QR Code berisi nama produk, harga, dan link langsung ke halaman produk Petshop."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-gutter-sm shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setPrintProducts(products),
									disabled: products.length === 0,
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md flex items-center gap-1 whitespace-nowrap",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											children: "print"
										}),
										"Cetak Semua QR (",
										products.length,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowAddForm((v) => !v),
									className: "min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md flex items-center gap-1 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										children: "add"
									}), "Tambah Produk Supplier"]
								})]
							})]
						}),
						showAddForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleCreateProductSubmit,
							className: "rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/40 p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: newName,
									onChange: (e) => setNewName(e.target.value),
									placeholder: "Nama Produk",
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: newCategory,
									onChange: (e) => setNewCategory(e.target.value),
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container",
									children: PETSHOP_CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: newPetCategory,
									onChange: (e) => setNewPetCategory(e.target.value),
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Semua Hewan",
										children: "Semua Hewan"
									}), PET_CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									value: newPrice,
									onChange: (e) => setNewPrice(e.target.value),
									placeholder: "Harga (Rp)",
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									value: newStock,
									onChange: (e) => setNewStock(e.target.value),
									placeholder: "Stok",
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newUnit,
									onChange: (e) => setNewUnit(e.target.value),
									placeholder: "Satuan (mis. 1 kg)",
									className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newDesc,
									onChange: (e) => setNewDesc(e.target.value),
									placeholder: "Deskripsi singkat produk",
									className: "sm:col-span-2 min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-gutter-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: newProductFileRef,
											type: "file",
											accept: "image/*",
											className: "hidden",
											onChange: (e) => {
												const f = e.target.files?.[0];
												if (f) compressImageFileToDataUrl(f).then(setNewProductImage);
												e.target.value = "";
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => newProductFileRef.current?.click(),
											className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm",
											children: newProductImage ? "Foto Siap ✓" : "Foto Produk"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											className: "flex-1 min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
											children: "Simpan"
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md",
							children: products.map((product) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-high/40 p-gutter-md flex flex-col justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
										src: product.imageDataUrl || getPetshopProductImage(product.imageKey),
										alt: product.name,
										fallbackIcon: "inventory_2",
										className: "w-16 h-16 rounded-xl object-cover shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
												children: product.category
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate",
												children: product.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums",
												children: formatRupiah(product.priceIdr)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
												children: [
													"Stok: ",
													product.stock,
													" · ",
													product.unitLabel
												]
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-gutter-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setPrintProducts([product]),
											className: "flex-1 min-h-[40px] px-gutter-sm rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm flex items-center justify-center gap-1 whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												children: "qr_code_2"
											}), "Cetak QR"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => addProductToPosCart(product),
											className: "flex-1 min-h-[40px] px-gutter-sm rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm flex items-center justify-center gap-1 whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												children: "add_shopping_cart"
											}), "+ Kasir"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => void onDeleteProduct(product.id),
											className: "min-h-[40px] px-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error",
											"aria-label": `Hapus ${product.name}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												children: "delete"
											})
										})
									]
								})]
							}, product.id))
						})
					]
				})]
			}),
			activeTab === "marketing" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-gutter-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-title text-title-md",
							children: "Pengaturan Kampanye & Promo Banner Petshop"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-sm",
									children: "Nama Etalase Toko"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: storeNameDraft,
									onChange: (e) => setStoreNameDraft(e.target.value),
									className: "w-full min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-sm",
									children: "Banner Promo Utama"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: promoDraft,
									onChange: (e) => setPromoDraft(e.target.value),
									className: "w-full min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								onSavePetshopSettings({
									...petshopSettings,
									storeName: storeNameDraft.trim() || petshopSettings.storeName,
									promoBanner: promoDraft.trim() || petshopSettings.promoBanner
								});
								setNotice("Promo & nama etalase Petshop berhasil diperbarui.");
							},
							className: "min-h-[44px] px-gutter-lg rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
							children: "Simpan Kampanye Promo"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-title text-title-md",
							children: "Produk Unggulan & Materi QR Promosi"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPrintProducts(products),
							className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md",
							children: "Cetak Materi QR Katalog"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant",
						children: products.map((product) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-label-lg",
								children: product.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
								children: [
									formatRupiah(product.priceIdr),
									" · ",
									product.category
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void onUpdateProduct(product.id, { isFeatured: !product.isFeatured }),
									className: `min-h-[40px] px-gutter-md rounded-xl font-label text-label-sm ${product.isFeatured ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "border border-light-outline-variant dark:border-dark-outline-variant"}`,
									children: product.isFeatured ? "Unggulan Aktif ✓" : "Jadikan Unggulan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setPrintProducts([product]),
									className: "min-h-[40px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm",
									children: "QR Promo"
								})]
							})]
						}, product.id))
					})]
				})]
			}),
			activeTab === "keuangan" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-gutter-lg",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Omzet Petshop Tercatat"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-headline text-headline-sm text-light-primary dark:text-dark-primary tabular-nums mt-1",
									children: formatRupiah(financeMetrics.totalRevenue)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Transaksi Terverifikasi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-headline text-headline-sm tabular-nums mt-1",
									children: financeMetrics.verifiedCount
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Menunggu Verifikasi QRIS"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-headline text-headline-sm tabular-nums mt-1",
									children: financeMetrics.pendingQrisOrders
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Bukti Mahar Adopsi Masuk"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-headline text-headline-sm tabular-nums mt-1",
									children: financeMetrics.adoptionProofs
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-title text-title-sm",
									children: "QRIS Pembayaran Admin (Petshop)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "min-h-[160px] rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-3",
									children: petshopSettings.adminQrisImageDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: petshopSettings.adminQrisImageDataUrl,
										alt: "QRIS Admin Petshop",
										className: "max-h-36 object-contain bg-white p-1.5 rounded-lg"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Belum ada QRIS Admin Petshop"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: adminShopQrisInputRef,
									type: "file",
									accept: "image/*",
									className: "hidden",
									onChange: (e) => {
										const f = e.target.files?.[0];
										handleUploadQrisImage(f, async (dataUrl) => {
											await onSaveAdminQris("petshop", dataUrl);
										});
										e.target.value = "";
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => adminShopQrisInputRef.current?.click(),
									className: "w-full min-h-[44px] rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
									children: "Upload / Perbarui QRIS Admin Petshop"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-title text-title-sm",
									children: "QRIS Mahar & Admin (Pets Adoption)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "min-h-[160px] rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-3",
									children: adoptionSettings.adminQrisImageDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: adoptionSettings.adminQrisImageDataUrl,
										alt: "QRIS Admin Adopsi",
										className: "max-h-36 object-contain bg-white p-1.5 rounded-lg"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Belum ada QRIS Mahar Adopsi"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: adminAdoptQrisInputRef,
									type: "file",
									accept: "image/*",
									className: "hidden",
									onChange: (e) => {
										const f = e.target.files?.[0];
										handleUploadQrisImage(f, async (dataUrl) => {
											await onSaveAdminQris("adoption", dataUrl);
										});
										e.target.value = "";
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => adminAdoptQrisInputRef.current?.click(),
									className: "w-full min-h-[44px] rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
									children: "Upload / Perbarui QRIS Mahar Adopsi"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-title text-title-md",
								children: "Verifikasi Pembayaran Pesanan Petshop"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleExportFinanceCsv,
								className: "min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									children: "download"
								}), "Ekspor CSV Keuangan"]
							})]
						}), orders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Belum ada transaksi pesanan masuk."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant",
							children: orders.map((order) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-gutter-sm flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-title text-label-lg",
											children: [
												order.buyerName,
												" ·",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-light-primary dark:text-dark-primary tabular-nums",
													children: formatRupiah(order.totalIdr)
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: order.itemsSummary
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [
												order.createdAtLabel,
												" · ",
												order.sourceChannel || "Katalog",
												" · ",
												order.paymentMethod || "COD",
												" ·",
												" ",
												order.paymentStatus || "Menunggu Verifikasi"
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-gutter-xs shrink-0",
									children: [order.qrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPreviewProofImg(order.qrisProofDataUrl || null),
										className: "min-h-[40px] px-gutter-sm rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm",
										children: "Lihat Bukti QRIS"
									}), order.paymentStatus !== "Terverifikasi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void onUpdateOrderStatus(order.id, "Diproses", "Terverifikasi"),
										className: "min-h-[40px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm",
										children: "Verifikasi Lunas"
									})]
								})]
							}, order.id))
						})]
					}),
					adoptionRequests.some((r) => Boolean(r.qrisProofDataUrl)) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-title text-title-md",
							children: "Verifikasi QRIS Mahar Adopsi Hewan"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant",
							children: adoptionRequests.filter((r) => Boolean(r.qrisProofDataUrl)).map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-title text-label-lg",
									children: [
										"Adopsi ",
										req.petName,
										" — ",
										req.applicantName
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: [
										"Status Pembayaran: ",
										req.paymentStatus || "Menunggu Verifikasi",
										" · Status Adopsi: ",
										req.status
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-xs shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPreviewProofImg(req.qrisProofDataUrl || null),
										className: "min-h-[40px] px-gutter-sm rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm",
										children: "Bukti QRIS"
									}), req.paymentStatus !== "Terverifikasi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void onUpdateAdoptionStatus(req.petId, req.id, req.status, "Terverifikasi"),
										className: "min-h-[40px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm",
										children: "Verifikasi Mahar"
									})]
								})]
							}, req.id))
						})]
					})
				]
			}),
			showCameraScanner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCameraScannerModal, {
				title: "Scan QR Produk ke Keranjang Kasir",
				subtitle: "Scan label QR Code produk Petshop untuk langsung masuk ke keranjang POS.",
				products,
				onDetectedProduct: (product) => {
					addProductToPosCart(product);
				},
				onClose: () => setShowCameraScanner(false)
			}),
			printProducts && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrProductPrintModal, {
				products: printProducts,
				onClose: () => setPrintProducts(null)
			}),
			previewProofImg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-gutter-md",
				onClick: () => setPreviewProofImg(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-2xl p-gutter-md max-w-md w-full space-y-gutter-sm",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-title text-title-sm",
							children: "Bukti Pembayaran QRIS"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPreviewProofImg(null),
							className: "w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "close"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: previewProofImg,
						alt: "Bukti Pembayaran QRIS",
						className: "w-full max-h-[65vh] object-contain rounded-xl bg-white"
					})]
				})
			})
		]
	});
}
export { VendorPetshopScreen };
