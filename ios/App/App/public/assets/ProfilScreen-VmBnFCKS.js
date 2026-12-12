import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { a as AvatarBadge, c as LUNEA_IMAGES, i as LuneaBrand, o as ResilientImage, p as getKaraokeImage } from "./index-RE72Vaql.js";
import { a as filterPlaylists, i as PlaylistSearchFilterBar, n as getYouTubeThumbnailUrl, o as getPlaylistCounts, r as parseYouTubeLink } from "./youtube-vdzLcwYH.js";
// src/screens/ProfilScreen.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var AVATAR_OPTIONS = [
	{
		id: "cat",
		label: "Kucing Oranye",
		img: LUNEA_IMAGES.avatarCat
	},
	{
		id: "calico",
		label: "Kucing Calico",
		img: LUNEA_IMAGES.avatarCalico
	},
	{
		id: "paw",
		label: "Jejak Kaki"
	},
	{
		id: "milo",
		label: "Kucing Persia",
		img: LUNEA_IMAGES.petMilo
	}
];
function ProfilScreen({ user, diaries, playlists, bookmarkedPostsCount, myPetsCount, petshopOrdersCount, isDark, onToggleTheme, onNavigate, onUpdateProfile, onUpdateNotificationPrefs, onAddKaraokePlaylist, onTogglePlaylistVisibility, onDeletePlaylist, onOpenKaraokePlaylist, onUpdateAliases, onChangePassword, onGoogleSync, onLogout }) {
	const [activeSheet, setActiveSheet] = (0, import_react.useState)(null);
	const [editName, setEditName] = (0, import_react.useState)(user.displayName);
	const [editBio, setEditBio] = (0, import_react.useState)(user.bio);
	const [editAvatar, setEditAvatar] = (0, import_react.useState)(user.avatarId);
	const [notifDaily, setNotifDaily] = (0, import_react.useState)(user.notifDaily !== false);
	const [notifCommunity, setNotifCommunity] = (0, import_react.useState)(user.notifCommunity !== false);
	const [podcastAliasInput, setPodcastAliasInput] = (0, import_react.useState)(user.podcastAlias || "");
	const [karaokeAliasInput, setKaraokeAliasInput] = (0, import_react.useState)(user.karaokeAlias || "");
	const [postAliasInput, setPostAliasInput] = (0, import_react.useState)(user.postAlias || "");
	const [aliasSaving, setAliasSaving] = (0, import_react.useState)(false);
	const [aliasFeedback, setAliasFeedback] = (0, import_react.useState)(null);
	const [currentPassword, setCurrentPassword] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [confirmNewPassword, setConfirmNewPassword] = (0, import_react.useState)("");
	const [pwSaving, setPwSaving] = (0, import_react.useState)(false);
	const [pwFeedback, setPwFeedback] = (0, import_react.useState)(null);
	const [ytLinkInput, setYtLinkInput] = (0, import_react.useState)("");
	const [musicTitle, setMusicTitle] = (0, import_react.useState)("");
	const [musicMeta, setMusicMeta] = (0, import_react.useState)("");
	const [musicVisibility, setMusicVisibility] = (0, import_react.useState)("saya");
	const [musicSubmitting, setMusicSubmitting] = (0, import_react.useState)(false);
	const [musicFeedback, setMusicFeedback] = (0, import_react.useState)(null);
	const [playlistSearchQuery, setPlaylistSearchQuery] = (0, import_react.useState)("");
	const [playlistVisibilityFilter, setPlaylistVisibilityFilter] = (0, import_react.useState)("all");
	const parsedYt = ytLinkInput.trim() ? parseYouTubeLink(ytLinkInput) : null;
	const playlistCounts = (0, import_react.useMemo)(() => getPlaylistCounts(playlists), [playlists]);
	const filteredPlaylists = (0, import_react.useMemo)(() => filterPlaylists(playlists, playlistSearchQuery, playlistVisibilityFilter), [
		playlists,
		playlistSearchQuery,
		playlistVisibilityFilter
	]);
	const hasPlaylistFilter = playlistVisibilityFilter !== "all" || playlistSearchQuery.trim().length > 0;
	const openEdit = () => {
		setEditName(user.displayName);
		setEditBio(user.bio);
		setEditAvatar(user.avatarId);
		setActiveSheet("edit");
	};
	const openAccountSettings = () => {
		setPodcastAliasInput(user.podcastAlias || "");
		setKaraokeAliasInput(user.karaokeAlias || "");
		setPostAliasInput(user.postAlias || "");
		setAliasFeedback(null);
		setCurrentPassword("");
		setNewPassword("");
		setConfirmNewPassword("");
		setPwFeedback(null);
		setActiveSheet("account");
	};
	const handleSaveAliases = async () => {
		setAliasSaving(true);
		setAliasFeedback(null);
		try {
			await onUpdateAliases({
				podcastAlias: podcastAliasInput.trim(),
				karaokeAlias: karaokeAliasInput.trim(),
				postAlias: postAliasInput.trim()
			});
			setAliasFeedback("Nama samaran khusus berhasil disimpan.");
		} finally {
			setAliasSaving(false);
		}
	};
	const handleSaveNewPassword = async () => {
		if (newPassword.length < 6) {
			setPwFeedback({
				ok: false,
				message: "Password baru minimal 6 karakter."
			});
			return;
		}
		if (newPassword !== confirmNewPassword) {
			setPwFeedback({
				ok: false,
				message: "Konfirmasi password baru tidak cocok."
			});
			return;
		}
		setPwSaving(true);
		setPwFeedback(null);
		try {
			const res = await onChangePassword(currentPassword, newPassword);
			setPwFeedback(res);
			if (res.ok) {
				setCurrentPassword("");
				setNewPassword("");
				setConfirmNewPassword("");
			}
		} finally {
			setPwSaving(false);
		}
	};
	const handleSaveProfile = async () => {
		await onUpdateProfile({
			displayName: editName.trim() || user.displayName,
			bio: editBio.trim() || "Terus melangkah...",
			avatarId: editAvatar
		});
		setActiveSheet(null);
	};
	const handleAddYouTubeMusic = async () => {
		const trimmedUrl = ytLinkInput.trim();
		const parsed = parseYouTubeLink(trimmedUrl);
		if (!parsed) {
			setMusicFeedback("Masukkan tautan YouTube yang valid terlebih dahulu.");
			return;
		}
		const title = musicTitle.trim() || (parsed.kind === "playlist" ? "Playlist YouTube Saya" : "Lagu YouTube Pilihan");
		const label = musicMeta.trim() || (parsed.kind === "playlist" ? "Playlist · YouTube" : "1 lagu · YouTube");
		setMusicSubmitting(true);
		setMusicFeedback(null);
		try {
			await onAddKaraokePlaylist(title, label, {
				visibility: musicVisibility,
				youtubeUrl: parsed.canonicalUrl,
				youtubeVideoId: parsed.id
			});
			setYtLinkInput("");
			setMusicTitle("");
			setMusicMeta("");
			setMusicFeedback(`"${title}" berhasil ditambahkan ke playlist karaoke.`);
		} finally {
			setMusicSubmitting(false);
		}
	};
	const menuRows = [
		{
			id: "edit",
			icon: "edit_square",
			label: "Edit Profil",
			onClick: openEdit
		},
		{
			id: "music",
			icon: "library_music",
			label: "Manajemen Musik & YouTube"
		},
		{
			id: "history",
			icon: "history",
			label: "Riwayat Aktivitas"
		},
		{
			id: "account",
			icon: "manage_accounts",
			label: "Pengaturan Akun",
			onClick: openAccountSettings
		},
		{
			id: "notifications",
			icon: "notifications",
			label: "Notifikasi"
		},
		{
			id: "faq",
			icon: "help",
			label: "Bantuan & FAQ"
		},
		{
			id: "about",
			icon: "info",
			label: "Tentang Lunea"
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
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
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Pengaturan",
					onClick: openAccountSettings,
					className: "w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-primary dark:text-dark-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-lg",
						"aria-hidden": "true",
						children: "settings"
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-4xl w-full mx-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex flex-col items-center text-center gap-gutter-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-24 h-24 rounded-full p-1 bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 border-light-primary dark:border-dark-primary shadow-sm",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
								avatarId: user.avatarId,
								alt: `Avatar ${user.displayName}`,
								sizeClass: "w-full h-full"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface",
								children: user.displayName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined material-symbols-filled text-title-lg text-accent",
								"aria-hidden": "true",
								children: "favorite"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: user.bio
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-3 gap-gutter-md w-full max-w-md pt-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col items-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums",
										children: user.postsCount + diaries.length
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Postingan"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col items-center border-x border-light-outline-variant dark:border-dark-outline-variant",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums",
										children: user.followersCount
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Pengikut"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col items-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums",
										children: user.followingCount
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Mengikuti"
									})]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"aria-label": "Menu Profil",
					className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant shadow-sm overflow-hidden",
					children: [
						menuRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: row.onClick || (() => setActiveSheet(row.id)),
							className: "w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
									"aria-hidden": "true",
									children: row.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: row.label
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant",
								"aria-hidden": "true",
								children: "chevron_right"
							})]
						}, row.label)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onNavigate("petshop"),
							className: "w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
									"aria-hidden": "true",
									children: "storefront"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: "Petshop Lunea"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant",
								"aria-hidden": "true",
								children: "chevron_right"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onNavigate("admin"),
							className: "w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-md",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined material-symbols-filled text-title-lg text-accent",
									"aria-hidden": "true",
									children: "workspace_premium"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: "Admin Dashboard"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant",
								"aria-hidden": "true",
								children: "chevron_right"
							})]
						})
					]
				})]
			}),
			activeSheet && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[85vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: [
									activeSheet === "edit" && "Edit Profil",
									activeSheet === "music" && "Manajemen Musik Karaoke",
									activeSheet === "history" && "Riwayat Aktivitas",
									activeSheet === "account" && "Pengaturan Akun",
									activeSheet === "notifications" && "Preferensi Notifikasi",
									activeSheet === "faq" && "Bantuan & FAQ",
									activeSheet === "about" && "Tentang Lunea"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setActiveSheet(null),
								className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						activeSheet === "edit" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-4 gap-gutter-sm",
									children: AVATAR_OPTIONS.map((av) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditAvatar(av.id),
										className: `aspect-square rounded-full overflow-hidden p-0.5 flex items-center justify-center ${av.id === "paw" ? "bg-accent-container" : "bg-light-surface-container-low"} ${editAvatar === av.id ? "border-2 border-light-primary ring-2 ring-light-secondary-container" : "border border-light-outline-variant"}`,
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
									}, av.id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Nama Samaran"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: editName,
										onChange: (e) => setEditName(e.target.value),
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Bio Singkat"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										value: editBio,
										onChange: (e) => setEditBio(e.target.value),
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void handleSaveProfile(),
									className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
									children: "Simpan Profil"
								})
							]
						}),
						activeSheet === "music" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Tempel tautan video atau playlist YouTube untuk menambah koleksi lagu yang bisa langsung diputar di Karaoke Room."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Link YouTube"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "url",
												value: ytLinkInput,
												onChange: (e) => {
													setYtLinkInput(e.target.value);
													setMusicFeedback(null);
												},
												placeholder: "https://www.youtube.com/watch?v=... atau https://youtu.be/...",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										ytLinkInput.trim() && (parsedYt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-md bg-success-container text-on-success-container p-gutter-sm flex items-center gap-gutter-sm",
											children: [parsedYt.thumbnailUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: parsedYt.thumbnailUrl,
												alt: "Pratinjau video YouTube",
												className: "w-16 h-10 rounded-sm object-cover shrink-0"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center shrink-0",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-md",
													"aria-hidden": "true",
													children: "playlist_play"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-label text-label-md",
													children: parsedYt.kind === "playlist" ? "Playlist YouTube terdeteksi" : "Video YouTube terdeteksi"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-mono text-mono-sm truncate opacity-85",
													children: ["ID: ", parsedYt.id]
												})]
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-error",
											children: "Format tautan tidak dikenali. Gunakan tautan dari youtube.com, music.youtube.com, atau youtu.be."
										})),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Judul Lagu / Nama Playlist"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: musicTitle,
												onChange: (e) => setMusicTitle(e.target.value),
												placeholder: "Contoh: Hati-Hati di Jalan (Karaoke)",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Artis / Keterangan (Opsional)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: musicMeta,
												onChange: (e) => setMusicMeta(e.target.value),
												placeholder: "Contoh: Tulus · Karaoke",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Visibilitas Playlist"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setMusicVisibility("saya"),
													className: `min-h-[38px] rounded-full font-label text-label-md transition-colors ${musicVisibility === "saya" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"}`,
													children: "Playlist Saya"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setMusicVisibility("publik"),
													className: `min-h-[38px] rounded-full font-label text-label-md transition-colors ${musicVisibility === "publik" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"}`,
													children: "Bagikan Publik"
												})]
											})]
										}),
										musicFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-primary dark:text-dark-primary",
											children: musicFeedback
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: musicSubmitting || !parsedYt,
											onClick: () => void handleAddYouTubeMusic(),
											className: "w-full min-h-[44px] py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50",
											children: musicSubmitting ? "Menyimpan..." : "Tambah ke Playlist Karaoke"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col gap-gutter-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
												children: "Daftar Playlist Musik"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
												children: [filteredPlaylists.length, " item"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlaylistSearchFilterBar, {
											compact: true,
											searchQuery: playlistSearchQuery,
											onSearchChange: setPlaylistSearchQuery,
											visibilityFilter: playlistVisibilityFilter,
											onVisibilityChange: setPlaylistVisibilityFilter,
											counts: playlistCounts,
											placeholder: "Cari playlist pribadi atau publik...",
											ariaLabel: "Cari daftar playlist pribadi dan publik"
										}),
										filteredPlaylists.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col items-center gap-gutter-xs text-center",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: hasPlaylistFilter ? "Tidak ada playlist musik yang cocok dengan pencarianmu." : "Belum ada playlist musik. Tambahkan tautan YouTube pertamamu di atas."
											}), hasPlaylistFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setPlaylistSearchQuery("");
													setPlaylistVisibilityFilter("all");
												},
												className: "min-h-[38px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm",
												children: "Reset Filter"
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-col gap-gutter-xs",
											children: filteredPlaylists.map((pl) => {
												const isMine = pl.ownerId === user.uid || pl.ownerId === "me";
												const ytThumb = getYouTubeThumbnailUrl(pl.youtubeVideoId, pl.youtubeUrl);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-gutter-sm min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
															src: ytThumb || getKaraokeImage(pl.imageKey),
															alt: pl.name,
															fallbackIcon: "music_note",
															className: "w-11 h-11 rounded-md object-cover shrink-0"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
																children: pl.name
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																children: [
																	pl.visibility === "publik" ? "Publik" : "Pribadi",
																	pl.visibility === "publik" && pl.ownerLabel ? ` · Oleh ${pl.ownerLabel}` : "",
																	pl.youtubeVideoId ? " · YouTube" : "",
																	" · ",
																	pl.songsCountLabel
																]
															})]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-1 shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": `Putar ${pl.name} di Karaoke`,
															onClick: () => {
																setActiveSheet(null);
																onOpenKaraokePlaylist(pl.id);
															},
															className: "w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "play_arrow"
															})
														}), isMine && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": pl.visibility === "publik" ? "Jadikan pribadi" : "Bagikan publik",
															onClick: () => void onTogglePlaylistVisibility(pl.id, pl.visibility === "publik" ? "saya" : "publik"),
															className: "w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest flex items-center justify-center",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: pl.visibility === "publik" ? "public" : "lock"
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": `Hapus ${pl.name}`,
															onClick: () => void onDeletePlaylist(pl.id),
															className: "w-8 h-8 rounded-full text-light-error hover:bg-light-error-container/40 flex items-center justify-center",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "delete"
															})
														})] })]
													})]
												}, pl.id);
											})
										})
									]
								})
							]
						}),
						activeSheet === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-md",
										children: "Poin Kebaikan Terkumpul"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-lg text-accent tabular-nums",
										children: [user.kindnessPoints, " Poin"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-md",
										children: "Catatan Diary Tersimpan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-lg tabular-nums",
										children: [diaries.length, " Catatan"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-md",
										children: "Curhatan Tersimpan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-lg tabular-nums",
										children: [bookmarkedPostsCount, " Postingan"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-md",
										children: "Tawaran Adopsi Hewan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-lg tabular-nums",
										children: [myPetsCount, " Hewan"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-md",
										children: "Pesanan Petshop"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-label text-label-lg tabular-nums",
										children: [petshopOrdersCount, " Pesanan"]
									})]
								})
							]
						}),
						activeSheet === "account" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-label-lg",
										children: "Status Sinkronisasi Cloud"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: user.isCloudSynced ? `Terhubung (${user.email || user.username})` : `Akun lokal (@${user.username})`
									})] }), !user.isCloudSynced && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void onGoogleSync(),
										className: "px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md",
										children: "Hubungkan"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface",
											children: "Nama Samaran Khusus per Fitur"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Atur nama samaran berbeda untuk tampil nyaman di tiap ruang Lunea."
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Nama Samaran Podcast"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 40,
												value: podcastAliasInput,
												onChange: (e) => {
													setPodcastAliasInput(e.target.value);
													setAliasFeedback(null);
												},
												placeholder: `Default: ${user.displayName}`,
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Nama Samaran Karaoke (Publik)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 40,
												value: karaokeAliasInput,
												onChange: (e) => {
													setKaraokeAliasInput(e.target.value);
													setAliasFeedback(null);
												},
												placeholder: `Default: ${user.displayName}`,
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Nama Samaran Posting Curhat"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 40,
												value: postAliasInput,
												onChange: (e) => {
													setPostAliasInput(e.target.value);
													setAliasFeedback(null);
												},
												placeholder: "Default: Anonim",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										aliasFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-primary dark:text-dark-primary",
											children: aliasFeedback
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: aliasSaving,
											onClick: () => void handleSaveAliases(),
											className: "w-full min-h-[40px] py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50",
											children: aliasSaving ? "Menyimpan..." : "Simpan Nama Samaran"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface",
											children: "Ganti Password Baru"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Perbarui password untuk menjaga keamanan akses akunmu."
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Password Saat Ini (jika sudah ada)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "password",
												value: currentPassword,
												onChange: (e) => {
													setCurrentPassword(e.target.value);
													setPwFeedback(null);
												},
												placeholder: "Masukkan password lama",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Password Baru"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "password",
												value: newPassword,
												onChange: (e) => {
													setNewPassword(e.target.value);
													setPwFeedback(null);
												},
												placeholder: "Minimal 6 karakter",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex flex-col gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
												children: "Konfirmasi Password Baru"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "password",
												value: confirmNewPassword,
												onChange: (e) => {
													setConfirmNewPassword(e.target.value);
													setPwFeedback(null);
												},
												placeholder: "Ulangi password baru",
												className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
											})]
										}),
										pwFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `font-body text-body-sm ${pwFeedback.ok ? "text-light-primary dark:text-dark-primary" : "text-light-error dark:text-dark-error"}`,
											children: pwFeedback.message
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: pwSaving || !newPassword,
											onClick: () => void handleSaveNewPassword(),
											className: "w-full min-h-[40px] py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50",
											children: pwSaving ? "Memperbarui..." : "Simpan Password Baru"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-label-lg",
										children: "Manajemen Musik & YouTube"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
										children: "Tambah link YouTube ke playlist karaoke"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setActiveSheet("music"),
										className: "px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shrink-0",
										children: "Kelola"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between py-1 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-body text-body-md",
										children: "Tampilan Gelap Tenang"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										role: "switch",
										"aria-checked": isDark,
										onClick: onToggleTheme,
										className: `w-12 h-7 rounded-full relative transition-colors ${isDark ? "bg-light-primary" : "bg-light-outline-variant"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${isDark ? "right-1" : "left-1"}` })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setActiveSheet(null);
										onLogout();
									},
									className: "w-full min-h-[44px] py-gutter-sm rounded-full bg-light-error-container text-light-on-error-container font-label text-label-lg",
									children: "Keluar dari Akun"
								})
							]
						}),
						activeSheet === "notifications" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center justify-between py-2 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-md",
									children: "Pengingat Tantangan Harian"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: notifDaily,
									onChange: (e) => {
										const next = e.target.checked;
										setNotifDaily(next);
										onUpdateNotificationPrefs(next, notifCommunity);
									},
									className: "rounded-sm text-light-primary"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center justify-between py-2 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-md",
									children: "Aktivitas Siaran & Komunitas"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: notifCommunity,
									onChange: (e) => {
										const next = e.target.checked;
										setNotifCommunity(next);
										onUpdateNotificationPrefs(notifDaily, next);
									},
									className: "rounded-sm text-light-primary"
								})]
							})]
						}),
						activeSheet === "faq" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-light-on-surface dark:text-dark-on-surface",
								children: "Apakah curhat dengan Elora aman?"
							}), " Ya, percakapanmu bersifat pribadi dan tidak dibagikan ke linimasa publik."] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-light-on-surface dark:text-dark-on-surface",
								children: "Bagaimana cara mendapat Poin Kebaikan?"
							}), " Berikan komentar suportif pada Tantangan Hari Ini."] })]
						}),
						activeSheet === "about" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center gap-gutter-md text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LuneaBrand, { variant: "crest" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: "Lunea adalah ruang aman untuk refleksi, dukungan komunitas, terapi suara karaoke & podcast, serta adopsi hewan penuh kasih. You Don't Have to be OK."
							})]
						})
					]
				})
			})
		]
	});
}
export { ProfilScreen };
