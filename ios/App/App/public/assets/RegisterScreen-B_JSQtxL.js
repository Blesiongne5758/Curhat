import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { i as NeonHeartLoader, s as ResilientImage, u as LUNEA_IMAGES } from "./index-CRgxip9D.js";
// src/screens/RegisterScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var AVATAR_CHOICES = [
	{
		id: "cat",
		label: "Pilih avatar kucing oranye",
		img: LUNEA_IMAGES.avatarCat
	},
	{
		id: "calico",
		label: "Pilih avatar kucing belang",
		img: LUNEA_IMAGES.avatarCalico
	},
	{
		id: "paw",
		label: "Pilih avatar jejak kaki"
	},
	{
		id: "milo",
		label: "Pilih avatar kucing persia",
		img: LUNEA_IMAGES.petMilo
	}
];
function RegisterScreen({ onNavigate, onCompleteRegistration, authLoading, authError }) {
	const [username, setUsername] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [displayName, setDisplayName] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [birthDate, setBirthDate] = (0, import_react.useState)("");
	const [selectedAvatar, setSelectedAvatar] = (0, import_react.useState)("cat");
	const [agreed, setAgreed] = (0, import_react.useState)(true);
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [infoModal, setInfoModal] = (0, import_react.useState)(null);
	const todayIso = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const handleSubmit = async (syncGoogle) => {
		const cleanUser = username.trim();
		const cleanDisplay = displayName.trim() || cleanUser || "Dreamer";
		const cleanEmail = email.trim();
		const cleanBirthDate = birthDate.trim();
		if (!syncGoogle) {
			if (cleanUser.length < 2) {
				setFormError("Username minimal 2 karakter.");
				return;
			}
			if (password && password.length < 4) {
				setFormError("Password minimal 4 karakter.");
				return;
			}
			if (password !== confirmPassword) {
				setFormError("Konfirmasi password tidak cocok.");
				return;
			}
		}
		if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
			setFormError("Format alamat email belum valid.");
			return;
		}
		if (!agreed) {
			setFormError("Mohon setujui Syarat & Ketentuan terlebih dahulu.");
			return;
		}
		setFormError(null);
		await onCompleteRegistration({
			username: cleanUser || "dreamer_lunea",
			password,
			displayName: cleanDisplay,
			email: cleanEmail || void 0,
			birthDate: cleanBirthDate || void 0,
			avatarId: selectedAvatar,
			syncGoogle
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full min-h-screen bg-light-surface dark:bg-dark-surface flex flex-col px-gutter-lg py-gutter-lg gap-gutter-lg bg-cover bg-center",
		style: { backgroundImage: `url('${LUNEA_IMAGES.bgGingham}')` },
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md mx-auto flex-1 flex flex-col gap-gutter-lg md:my-auto md:rounded-xl md:bg-light-surface/95 dark:md:bg-dark-surface/95 md:p-gutter-xl md:border md:border-light-outline-variant dark:md:border-dark-outline-variant md:shadow-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between gap-gutter-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onNavigate("welcome"),
						"aria-label": "Kembali ke Welcome",
						className: "inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "arrow_back"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface",
						children: "Daftar Akun"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-11" })
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center text-pretty",
					children: "Buat akun untuk memulai perjalanan menemukan versi dirimu yang lebih tenang."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "flex flex-col gap-gutter-md",
					onSubmit: (e) => {
						e.preventDefault();
						handleSubmit(false);
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sr-only",
								children: "Username"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
									"aria-hidden": "true",
									children: "person"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: username,
									onChange: (e) => setUsername(e.target.value),
									placeholder: "Username (contoh: lunae123)",
									className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sr-only",
								children: "Password"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
									"aria-hidden": "true",
									children: "lock"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									value: password,
									onChange: (e) => setPassword(e.target.value),
									placeholder: "Password",
									className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sr-only",
								children: "Konfirmasi Password"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
									"aria-hidden": "true",
									children: "lock_reset"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									value: confirmPassword,
									onChange: (e) => setConfirmPassword(e.target.value),
									placeholder: "Konfirmasi Password",
									className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sr-only",
								children: "Nama Samaran"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
									"aria-hidden": "true",
									children: "badge"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: displayName,
									onChange: (e) => setDisplayName(e.target.value),
									placeholder: "Nama Samaran (contoh: Dreamer)",
									className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sr-only",
								children: "Alamat Email"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
									"aria-hidden": "true",
									children: "mail"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "email",
									value: email,
									onChange: (e) => setEmail(e.target.value),
									placeholder: "Email (opsional, contoh: kamu@email.com)",
									className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1 w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant px-1",
								children: "Tanggal Lahir (untuk ucapan spesial Elora)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
									"aria-hidden": "true",
									children: "cake"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									max: todayIso,
									value: birthDate,
									onChange: (e) => setBirthDate(e.target.value),
									className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 focus:outline-none"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "flex flex-col items-center gap-gutter-md pt-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
								children: "Pilih Avatar"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-4 gap-gutter-md w-full max-w-xs",
								children: AVATAR_CHOICES.map((av) => {
									const isSelected = selectedAvatar === av.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": av.label,
										"aria-pressed": isSelected,
										onClick: () => setSelectedAvatar(av.id),
										className: `aspect-square rounded-full overflow-hidden p-0.5 transition-all ${av.id === "paw" ? "bg-accent-container flex items-center justify-center" : "bg-light-surface-container-lowest dark:bg-dark-surface-container"} ${isSelected ? "border-2 border-light-primary dark:border-dark-primary ring-2 ring-light-secondary-container" : "border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary"}`,
										children: av.img ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
											src: av.img,
											alt: av.label,
											fallbackIcon: "pets",
											className: "w-full h-full object-cover rounded-full"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined material-symbols-filled text-headline-md text-on-accent-container",
											"aria-hidden": "true",
											children: "pets"
										})
									}, av.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-gutter-sm pt-gutter-sm cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: agreed,
								onChange: (e) => setAgreed(e.target.checked),
								className: "mt-0.5 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: [
									"Saya setuju dengan",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.preventDefault();
											setInfoModal("terms");
										},
										className: "text-light-primary dark:text-dark-primary font-medium underline",
										children: "Syarat & Ketentuan"
									}),
									" ",
									"dan",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.preventDefault();
											setInfoModal("privacy");
										},
										className: "text-light-primary dark:text-dark-primary font-medium underline",
										children: "Kebijakan Privasi"
									})
								]
							})]
						}),
						(formError || authError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-error dark:text-dark-error text-center",
							children: formError || authError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-gutter-sm flex flex-col gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: authLoading,
								className: "w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change ease-state-change disabled:opacity-60",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-lg",
									children: "Daftar Sekarang"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: authLoading,
								onClick: () => void handleSubmit(true),
								className: "w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change disabled:opacity-60",
								children: [authLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, { size: "xs" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "cloud_sync"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md",
									children: authLoading ? "Menyimpan..." : "Daftar & Sinkron dengan Google"
								})]
							})]
						})
					]
				})]
			})]
		}), infoModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
			role: "dialog",
			"aria-modal": "true",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
							children: infoModal === "terms" ? "Syarat & Ketentuan" : "Kebijakan Privasi"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setInfoModal(null),
							"aria-label": "Tutup",
							className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: infoModal === "terms" ? "Lunea adalah ruang komunitas saling mendukung. Pengguna diharapkan menjaga bahasa yang hangat, menghormati privasi sesama, dan tidak menyebarkan ujaran kebencian." : "Diary pribadimu hanya dapat diakses olehmu. Informasi kontak adopsi hewan hanya dibagikan kepada pemilik hewan saat kamu mengajukan adopsi."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setInfoModal(null),
						className: "w-full py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
						children: "Mengerti"
					})
				]
			})
		})]
	});
}
export { RegisterScreen };
