import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { t as QrCameraScannerModal } from "./QrCameraScannerModal-DWAWSA-v.js";
import { t as QrProductPrintModal } from "./QrProductPrintModal-LL6q_k7b.js";
import { d as formatRupiah, g as getPetshopProductImage, l as PETSHOP_CATEGORY_OPTIONS, o as ResilientImage, u as PET_CATEGORY_OPTIONS } from "./index-RE72Vaql.js";
import { t as compressImageFileToDataUrl } from "./imageUpload-3Fz9oHJK.js";
// src/screens/PetshopScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var ORDER_STATUS_STYLES = {
	Menunggu: "bg-warning-container text-on-warning-container",
	Diproses: "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container",
	Dikirim: "bg-accent-container text-on-accent-container",
	Selesai: "bg-success-container text-on-success-container",
	Dibatalkan: "bg-light-error-container text-light-on-error-container"
};
function PetshopScreen({ user, products, settings, orders, initialProductId, onClearInitialProduct, onNavigate, onPlaceOrder }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("katalog");
	const [selectedCategory, setSelectedCategory] = (0, import_react.useState)("Semua");
	const [selectedPetType, setSelectedPetType] = (0, import_react.useState)("Semua Hewan");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [cart, setCart] = (0, import_react.useState)([]);
	const [showCartModal, setShowCartModal] = (0, import_react.useState)(false);
	const [previewProduct, setPreviewProduct] = (0, import_react.useState)(null);
	const [showScannerModal, setShowScannerModal] = (0, import_react.useState)(false);
	const [qrViewProduct, setQrViewProduct] = (0, import_react.useState)(null);
	const [buyerName, setBuyerName] = (0, import_react.useState)(user.displayName || "Dreamer");
	const [contact, setContact] = (0, import_react.useState)("");
	const [shippingAddress, setShippingAddress] = (0, import_react.useState)("");
	const [orderNote, setOrderNote] = (0, import_react.useState)("");
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)(() => settings.vendorQrisImageDataUrl ? "QRIS Vendor" : settings.adminQrisImageDataUrl ? "QRIS Admin" : "COD");
	const [qrisProofDataUrl, setQrisProofDataUrl] = (0, import_react.useState)(void 0);
	const [proofError, setProofError] = (0, import_react.useState)(null);
	const proofInputRef = (0, import_react.useRef)(null);
	const [submittingOrder, setSubmittingOrder] = (0, import_react.useState)(false);
	const [orderError, setOrderError] = (0, import_react.useState)(null);
	const [orderSuccessBanner, setOrderSuccessBanner] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setBuyerName((prev) => prev || user.displayName || "Dreamer");
	}, [user.displayName]);
	(0, import_react.useEffect)(() => {
		if (!initialProductId) return;
		const found = products.find((p) => p.id === initialProductId || p.id.toLowerCase() === initialProductId.toLowerCase());
		if (found) {
			setActiveTab("katalog");
			setPreviewProduct(found);
			onClearInitialProduct?.();
		}
	}, [
		initialProductId,
		products,
		onClearInitialProduct
	]);
	(0, import_react.useEffect)(() => {
		if (!previewProduct) return;
		const handleKey = (e) => {
			if (e.key === "Escape") setPreviewProduct(null);
		};
		window.addEventListener("keydown", handleKey);
		return () => window.removeEventListener("keydown", handleKey);
	}, [previewProduct]);
	const getProductSrc = (product) => product.imageDataUrl || getPetshopProductImage(product.imageKey);
	const filteredProducts = (0, import_react.useMemo)(() => {
		const q = searchQuery.trim().toLowerCase();
		return products.filter((product) => {
			if (selectedCategory !== "Semua" && product.category !== selectedCategory) return false;
			if (selectedPetType !== "Semua Hewan" && product.petCategory !== "Semua Hewan" && product.petCategory !== selectedPetType) return false;
			if (q) {
				if (!`${product.name} ${product.description} ${product.category} ${product.petCategory} ${product.unitLabel}`.toLowerCase().includes(q)) return false;
			}
			return true;
		});
	}, [
		products,
		selectedCategory,
		selectedPetType,
		searchQuery
	]);
	const myOrders = (0, import_react.useMemo)(() => orders.filter((o) => o.buyerId === user.uid || o.buyerId === "me" || o.buyerId === "local-dreamer"), [orders, user.uid]);
	const cartWithProducts = (0, import_react.useMemo)(() => {
		const list = [];
		for (const entry of cart) {
			const product = products.find((p) => p.id === entry.productId);
			if (!product || product.status === "Habis" || product.stock <= 0) continue;
			list.push({
				product,
				quantity: Math.max(1, Math.min(product.stock, entry.quantity))
			});
		}
		return list;
	}, [cart, products]);
	const totalCartItems = (0, import_react.useMemo)(() => cartWithProducts.reduce((sum, item) => sum + item.quantity, 0), [cartWithProducts]);
	const subtotalIdr = (0, import_react.useMemo)(() => cartWithProducts.reduce((sum, item) => sum + item.product.priceIdr * item.quantity, 0), [cartWithProducts]);
	const isFreeShipping = settings.freeShippingMinIdr > 0 && subtotalIdr >= settings.freeShippingMinIdr;
	const shippingFeeIdr = cartWithProducts.length === 0 ? 0 : isFreeShipping ? 0 : settings.shippingFeeIdr;
	const handlingFeeIdr = cartWithProducts.length === 0 ? 0 : settings.handlingFeeIdr;
	const grandTotalIdr = subtotalIdr + shippingFeeIdr + handlingFeeIdr;
	const getQtyInCart = (productId) => cartWithProducts.find((c) => c.product.id === productId)?.quantity ?? 0;
	const handleAddToCart = (product) => {
		if (!settings.isOpen || product.status === "Habis" || product.stock <= 0) return;
		setCart((prev) => {
			if (prev.find((item) => item.productId === product.id)) return prev.map((item) => item.productId === product.id ? {
				...item,
				quantity: Math.min(product.stock, item.quantity + 1)
			} : item);
			return [...prev, {
				productId: product.id,
				quantity: 1
			}];
		});
	};
	const handleSetQty = (product, nextQty) => {
		if (nextQty <= 0) {
			setCart((prev) => prev.filter((item) => item.productId !== product.id));
			return;
		}
		const clamped = Math.min(product.stock, nextQty);
		setCart((prev) => prev.map((item) => item.productId === product.id ? {
			...item,
			quantity: clamped
		} : item));
	};
	const activeQrisImage = paymentMethod === "QRIS Vendor" ? settings.vendorQrisImageDataUrl : paymentMethod === "QRIS Admin" ? settings.adminQrisImageDataUrl : void 0;
	const handleProofFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setProofError(null);
		try {
			const compressed = await compressImageFileToDataUrl(file);
			setQrisProofDataUrl(compressed);
		} catch (err) {
			setProofError(err instanceof Error ? err.message : "Gagal membaca file bukti pembayaran.");
		} finally {
			if (proofInputRef.current) proofInputRef.current.value = "";
		}
	};
	const handleSubmitOrder = async () => {
		if (!settings.isOpen || cartWithProducts.length === 0) return;
		const trimmedContact = contact.trim();
		const trimmedAddress = shippingAddress.trim();
		if (trimmedContact.length < 4) {
			setOrderError("Masukkan nomor WhatsApp atau kontak aktif minimal 4 karakter.");
			return;
		}
		if (trimmedAddress.length < 6) {
			setOrderError("Masukkan alamat pengiriman lengkap.");
			return;
		}
		setOrderError(null);
		setSubmittingOrder(true);
		try {
			await onPlaceOrder({
				buyerName: buyerName.trim() || user.displayName || "Dreamer",
				contact: trimmedContact,
				shippingAddress: trimmedAddress,
				note: orderNote.trim() || void 0,
				items: cartWithProducts,
				subtotalIdr,
				shippingFeeIdr,
				handlingFeeIdr,
				totalIdr: grandTotalIdr,
				paymentMethod,
				qrisProofDataUrl,
				sourceChannel: "Katalog"
			});
			setCart([]);
			setOrderNote("");
			setQrisProofDataUrl(void 0);
			setShowCartModal(false);
			setOrderSuccessBanner(true);
			setActiveTab("pesanan");
			window.setTimeout(() => setOrderSuccessBanner(false), 4e3);
		} catch (err) {
			setOrderError(err instanceof Error ? err.message : "Gagal mengirim pesanan. Silakan coba lagi.");
		} finally {
			setSubmittingOrder(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-sm min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onNavigate("beranda"),
							"aria-label": "Kembali ke Beranda",
							className: "md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "arrow_back"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined material-symbols-filled text-headline-md text-light-primary dark:text-dark-primary shrink-0",
							"aria-hidden": "true",
							children: "storefront"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate",
							children: settings.storeName || "Lunea Petshop"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-xs shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowScannerModal(true),
							"aria-label": "Scan QR Produk",
							title: "Scan QR Produk dari Kamera",
							className: "inline-flex items-center gap-1 px-3 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:text-light-primary transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "qr_code_scanner"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline font-label text-label-md",
								children: "Scan QR"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onNavigate("pets"),
							"aria-label": "Buka Pets Adoption",
							title: "Buka Pets Adoption",
							className: "inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "pets"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowCartModal(true),
							"aria-label": `Buka Keranjang (${totalCartItems} item)`,
							className: "relative inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "shopping_bag"
							}), totalCartItems > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-accent text-on-accent font-label text-label-sm flex items-center justify-center tabular-nums shadow-xs",
								children: totalCartItems
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-28 md:pb-gutter-xl max-w-6xl w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": "Informasi Toko",
						className: `rounded-xl border p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm ${settings.isOpen ? "bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 border-light-outline-variant dark:border-dark-outline-variant" : "bg-light-error-container/60 dark:bg-light-error-container/25 border-light-error/40"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start sm:items-center gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `material-symbols-outlined text-headline-sm shrink-0 ${settings.isOpen ? "text-light-primary dark:text-dark-primary" : "text-light-error"}`,
								"aria-hidden": "true",
								children: settings.isOpen ? "local_shipping" : "store_mall_directory"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-xs flex-wrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-full font-label text-label-sm ${settings.isOpen ? "bg-success-container text-on-success-container" : "bg-light-error-container text-light-on-error-container"}`,
										children: settings.isOpen ? "Toko Buka" : "Toko Tutup Sementara"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface",
										children: settings.isOpen ? settings.promoBanner : "Pemesanan ditutup sementara oleh Admin. Kamu tetap dapat melihat katalog produk."
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
									children: [
										"Ongkir standar ",
										formatRupiah(settings.shippingFeeIdr),
										settings.freeShippingMinIdr > 0 ? ` · Gratis ongkir min. belanja ${formatRupiah(settings.freeShippingMinIdr)}` : "",
										settings.handlingFeeIdr > 0 ? ` · Biaya pengemasan ${formatRupiah(settings.handlingFeeIdr)}` : ""
									]
								})]
							})]
						}), user.role === "admin" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onNavigate("admin"),
							className: "min-h-[38px] px-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary shrink-0 self-start sm:self-center",
							children: "Kelola di Admin"
						})]
					}),
					orderSuccessBanner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "status",
						className: "rounded-xl bg-success-container text-on-success-container px-gutter-lg py-gutter-md flex items-center gap-gutter-sm shadow-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "check_circle"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md",
							children: "Pesanan Petshop berhasil dikirim! Pantau status pesananmu di bawah ini."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "tablist",
							"aria-label": "Menu Petshop",
							className: "grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "tab",
								"aria-selected": activeTab === "katalog",
								onClick: () => setActiveTab("katalog"),
								className: `min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${activeTab === "katalog" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Katalog Produk"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "tab",
								"aria-selected": activeTab === "pesanan",
								onClick: () => setActiveTab("pesanan"),
								className: `min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${activeTab === "pesanan" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-label text-label-md",
									children: ["Pesanan Saya", myOrders.length > 0 ? ` (${myOrders.length})` : ""]
								})
							})]
						}), activeTab === "katalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative w-full sm:w-72",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2",
								"aria-hidden": "true",
								children: "search"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								value: searchQuery,
								onChange: (e) => setSearchQuery(e.target.value),
								placeholder: "Cari pakan, vitamin, mainan...",
								"aria-label": "Cari produk petshop",
								className: "w-full min-h-[42px] pl-10 pr-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
							})]
						})]
					}),
					activeTab === "katalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-gutter-md",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "group",
								"aria-label": "Kategori Produk",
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
											products.length,
											")"
										]
									})]
								}), PETSHOP_CATEGORY_OPTIONS.map((cat) => {
									const selected = selectedCategory === cat.id;
									const count = products.filter((p) => p.category === cat.id).length;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": selected,
										onClick: () => setSelectedCategory(cat.id),
										className: `min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border shrink-0 transition-colors ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-xs" : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface"}`,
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
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-xs overflow-x-auto pb-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 mr-1",
										children: "Untuk:"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": selectedPetType === "Semua Hewan",
										onClick: () => setSelectedPetType("Semua Hewan"),
										className: `min-h-[34px] px-gutter-md rounded-full border shrink-0 font-label text-label-sm transition-colors ${selectedPetType === "Semua Hewan" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/30" : "bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: "Semua Hewan"
									}),
									PET_CATEGORY_OPTIONS.map((petOpt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": selectedPetType === petOpt.id,
										onClick: () => setSelectedPetType(petOpt.id),
										className: `min-h-[34px] px-gutter-md rounded-full border shrink-0 font-label text-label-sm transition-colors ${selectedPetType === petOpt.id ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/30" : "bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: petOpt.label
									}, petOpt.id))
								]
							}),
							filteredProducts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant",
										"aria-hidden": "true",
										children: "inventory_2"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Belum ada produk yang cocok dengan filter pencarianmu."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setSelectedCategory("Semua");
											setSelectedPetType("Semua Hewan");
											setSearchQuery("");
										},
										className: "min-h-[40px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
										children: "Reset Filter"
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md",
								children: filteredProducts.map((product) => {
									const qtyInCart = getQtyInCart(product.id);
									const isUnavailable = product.status === "Habis" || product.stock <= 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative group",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setPreviewProduct(product),
													"aria-label": `Lihat foto ${product.name} ke layar penuh`,
													className: "block w-full cursor-zoom-in focus:outline-none",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
														src: getProductSrc(product),
														alt: product.name,
														fallbackIcon: "storefront",
														className: `w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02] ${isUnavailable ? "grayscale opacity-75" : ""}`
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
													className: `pointer-events-none absolute top-3 left-3 px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${isUnavailable ? "bg-light-error-container text-light-on-error-container" : "bg-light-surface-container-lowest/90 text-light-on-surface"}`,
													children: isUnavailable ? "Stok Habis" : `Stok ${product.stock}`
												}),
												product.isFeatured && !isUnavailable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "pointer-events-none absolute top-3 right-3 px-gutter-sm py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm shadow-xs",
													children: "Favorit"
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-gutter-lg flex flex-col gap-gutter-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-gutter-xs flex-wrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm",
														children: product.category
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: [
															product.petCategory,
															" · ",
															product.unitLabel
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface line-clamp-2",
													children: product.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty line-clamp-2",
													children: product.description
												})
											]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
											className: "px-gutter-lg pb-gutter-lg pt-gutter-xs flex items-center justify-between gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-headline text-title-lg text-light-primary dark:text-dark-primary tabular-nums",
												children: formatRupiah(product.priceIdr)
											}), qtyInCart > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-gutter-xs bg-light-surface-container dark:bg-dark-surface-container-high rounded-full p-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														"aria-label": `Kurangi jumlah ${product.name}`,
														onClick: () => handleSetQty(product, qtyInCart - 1),
														className: "w-8 h-8 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface dark:text-dark-on-surface",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-title-sm",
															"aria-hidden": "true",
															children: "remove"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "min-w-[24px] text-center font-label text-label-md tabular-nums",
														children: qtyInCart
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: !settings.isOpen || qtyInCart >= product.stock,
														"aria-label": `Tambah jumlah ${product.name}`,
														onClick: () => handleSetQty(product, qtyInCart + 1),
														className: "w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center disabled:opacity-40",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-title-sm",
															"aria-hidden": "true",
															children: "add"
														})
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !settings.isOpen || isUnavailable,
												onClick: () => handleAddToCart(product),
												className: `min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full font-label text-label-md transition-colors ${!settings.isOpen || isUnavailable ? "bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container shadow-xs"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "add_shopping_cart"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isUnavailable ? "Habis" : "Tambah" })]
											})]
										})]
									}, product.id);
								})
							})
						]
					}),
					activeTab === "pesanan" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						"aria-label": "Daftar Pesanan Petshop",
						className: "flex flex-col gap-gutter-md",
						children: myOrders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant",
									"aria-hidden": "true",
									children: "receipt_long"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Kamu belum memiliki pesanan Petshop. Yuk pilih kebutuhan terbaik untuk sahabat berbulumu!"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setActiveTab("katalog"),
									className: "min-h-[42px] px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
									children: "Jelajahi Katalog"
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-gutter-md",
							children: myOrders.map((order) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [
												order.createdAtLabel,
												" · ",
												order.totalItemsCount,
												" item"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
											children: order.buyerName
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0 ${ORDER_STATUS_STYLES[order.status]}`,
											children: order.status
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
										children: order.itemsSummary
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Tujuan: ", order.shippingAddress] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Kontak: ", order.contact] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Pembayaran: ",
												order.paymentMethod || "COD",
												" · ",
												order.paymentStatus || "COD"
											] }),
											order.note && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Catatan: ", order.note] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Total Pembayaran"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums",
											children: formatRupiah(order.totalIdr)
										})]
									})
								]
							}, order.id))
						})
					})
				]
			}),
			totalCartItems > 0 && activeTab === "katalog" && !showCartModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-2rem)] max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setShowCartModal(true),
					className: "w-full min-h-[52px] px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-lg flex items-center justify-between gap-gutter-sm hover:bg-light-primary-container transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-gutter-xs font-label text-label-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "shopping_bag"
							}),
							totalCartItems,
							" Produk di Keranjang"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-headline text-title-md tabular-nums",
						children: [formatRupiah(subtotalIdr), " →"]
					})]
				})
			}),
			previewProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": `Pratinjau ${previewProduct.name}`,
				onClick: () => setPreviewProduct(null),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Tutup pratinjau produk",
					onClick: () => setPreviewProduct(null),
					className: "fixed top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-headline-md",
						"aria-hidden": "true",
						children: "close"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-4xl w-full flex flex-col items-center gap-gutter-md",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
						src: getProductSrc(previewProduct),
						alt: previewProduct.name,
						fallbackIcon: "storefront",
						className: "max-w-full max-h-[72vh] w-auto h-auto object-contain rounded-xl shadow-2xl"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full max-w-xl rounded-xl bg-white/10 border border-white/15 backdrop-blur-md px-gutter-lg py-gutter-md text-white flex flex-wrap items-center justify-between gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 flex-wrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-headline text-title-lg text-white",
										children: previewProduct.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-white/20 font-label text-label-sm",
										children: previewProduct.unitLabel
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-white/80 mt-0.5",
									children: previewProduct.description
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-headline text-title-md text-emerald-200 mt-1 tabular-nums",
									children: [
										formatRupiah(previewProduct.priceIdr),
										" · Stok ",
										previewProduct.stock
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-gutter-xs shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setQrViewProduct(previewProduct),
								className: "min-h-[42px] px-gutter-md rounded-full bg-white/20 hover:bg-white/30 text-white font-label text-label-md inline-flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-sm",
									"aria-hidden": "true",
									children: "qr_code_2"
								}), "QR Produk"]
							}), settings.isOpen && previewProduct.status === "Tersedia" && previewProduct.stock > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									handleAddToCart(previewProduct);
									setPreviewProduct(null);
									setShowCartModal(true);
								},
								className: "min-h-[42px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0",
								children: "+ Keranjang"
							})]
						})]
					})]
				})]
			}),
			showCartModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Keranjang Belanja Petshop",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
								"aria-hidden": "true",
								children: "shopping_bag"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Keranjang Belanja"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup keranjang",
							onClick: () => setShowCartModal(false),
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}), cartWithProducts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-gutter-xl text-center flex flex-col items-center gap-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-headline-lg text-light-on-surface-variant",
							"aria-hidden": "true",
							children: "shopping_cart"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: "Keranjang belanjamu masih kosong."
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: cartWithProducts.map(({ product, quantity }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm flex items-center justify-between gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-gutter-sm min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
										src: getProductSrc(product),
										alt: product.name,
										fallbackIcon: "storefront",
										className: "w-12 h-12 rounded-md object-cover shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate",
											children: product.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-body text-body-sm text-light-primary dark:text-dark-primary tabular-nums",
											children: [
												formatRupiah(product.priceIdr),
												" · ",
												product.unitLabel
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5 shrink-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": `Kurangi ${product.name}`,
											onClick: () => handleSetQty(product, quantity - 1),
											className: "w-7 h-7 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "remove"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "min-w-[20px] text-center font-label text-label-md tabular-nums",
											children: quantity
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: quantity >= product.stock,
											"aria-label": `Tambah ${product.name}`,
											onClick: () => handleSetQty(product, quantity + 1),
											className: "w-7 h-7 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center disabled:opacity-40",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-title-sm",
												"aria-hidden": "true",
												children: "add"
											})
										})
									]
								})]
							}, product.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col gap-1.5 text-body-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: [
											"Subtotal (",
											totalCartItems,
											" item)"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular-nums",
										children: formatRupiah(subtotalIdr)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: ["Ongkos Kirim ", isFreeShipping ? "(Gratis Ongkir!)" : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular-nums",
										children: isFreeShipping ? "Rp 0" : formatRupiah(shippingFeeIdr)
									})]
								}),
								handlingFeeIdr > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Biaya Pengemasan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular-nums",
										children: formatRupiah(handlingFeeIdr)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-1.5 mt-1 border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-between font-title text-title-md",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Pembayaran" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-light-primary dark:text-dark-primary tabular-nums",
										children: formatRupiah(grandTotalIdr)
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Nama Penerima"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: buyerName,
										onChange: (e) => setBuyerName(e.target.value),
										placeholder: "Nama lengkap penerima",
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Nomor WhatsApp / Kontak"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: contact,
										onChange: (e) => setContact(e.target.value),
										placeholder: "0812xxxxxxxx",
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Alamat Pengiriman"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										value: shippingAddress,
										onChange: (e) => setShippingAddress(e.target.value),
										placeholder: "Jalan, nomor rumah, kecamatan, kota...",
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Catatan (Opsional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: orderNote,
										onChange: (e) => setOrderNote(e.target.value),
										placeholder: "Contoh: Titip di pos satpam",
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: "Metode Pembayaran"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-gutter-xs",
									children: [
										"QRIS Vendor",
										"QRIS Admin",
										"COD"
									].map((method) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPaymentMethod(method),
										className: `min-h-[38px] px-2 rounded-lg font-label text-label-sm border transition-colors ${paymentMethod === method ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant"}`,
										children: method
									}, method))
								}),
								paymentMethod !== "COD" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-gutter-xs pt-1",
									children: [
										activeQrisImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-white p-3 border border-light-outline-variant flex flex-col items-center gap-1.5 text-center",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: activeQrisImage,
												alt: `QRIS ${paymentMethod}`,
												className: "max-h-44 object-contain rounded-lg"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-body text-body-sm text-neutral-700",
												children: [
													"Scan ",
													paymentMethod,
													" sebesar ",
													formatRupiah(grandTotalIdr),
													", lalu upload bukti bayar di bawah."
												]
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [
												"QRIS ",
												paymentMethod,
												" belum diunggah. Kamu tetap bisa mengunggah bukti transfer atau memilih COD."
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: proofInputRef,
											type: "file",
											accept: "image/*",
											onChange: (e) => void handleProofFileChange(e),
											className: "hidden"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => proofInputRef.current?.click(),
												className: "min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm inline-flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "upload_file"
												}), qrisProofDataUrl ? "Ganti Bukti QRIS" : "Upload Bukti QRIS"]
											}), qrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setQrisProofDataUrl(void 0),
												className: "min-h-[38px] px-gutter-sm rounded-full text-light-error font-label text-label-sm",
												children: "Hapus Bukti"
											})]
										}),
										qrisProofDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: qrisProofDataUrl,
											alt: "Pratinjau bukti bayar QRIS",
											className: "w-24 h-24 object-cover rounded-lg border border-light-outline-variant"
										}),
										proofError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-error",
											children: proofError
										})
									]
								})
							]
						}),
						orderError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-error",
							children: orderError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !settings.isOpen || submittingOrder,
							onClick: () => void handleSubmitOrder(),
							className: "w-full min-h-[46px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50",
							children: submittingOrder ? "Memproses Pesanan..." : `Buat Pesanan (${formatRupiah(grandTotalIdr)})`
						})
					] })]
				})
			}),
			showScannerModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCameraScannerModal, {
				products,
				onDetectedProduct: (product) => {
					setShowScannerModal(false);
					setActiveTab("katalog");
					setPreviewProduct(product);
				},
				onClose: () => setShowScannerModal(false)
			}),
			qrViewProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrProductPrintModal, {
				products: [qrViewProduct],
				onClose: () => setQrViewProduct(null)
			})
		]
	});
}
export { PetshopScreen };
