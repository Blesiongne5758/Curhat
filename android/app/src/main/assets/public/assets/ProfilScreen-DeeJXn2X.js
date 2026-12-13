import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { A as getMonthNotableEvents, C as INDONESIAN_DAY_SHORT, D as formatScheduleCategoryLabel, E as formatIndonesianDateFull, F as parseBirthDateParts, M as toLocalIsoDate, N as formatBirthDateIndo, O as getIndonesianHolidaysForDate, P as isBirthdayCelebrationActive, T as buildMonthCalendarGrid, a as LuneaBrand, h as getKaraokeImage, j as getUpcomingPersonalSchedules, k as getIndonesianNationalDaysForDate, o as AvatarBadge, s as ResilientImage, u as LUNEA_IMAGES, w as INDONESIAN_MONTH_NAMES } from "./index-1-meD9M3.js";
import { a as filterPlaylists, i as PlaylistSearchFilterBar, n as getYouTubeThumbnailUrl, o as getPlaylistCounts, r as parseYouTubeLink } from "./youtube-vdzLcwYH.js";
// src/components/ProfileCalendarSection.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var CATEGORY_OPTIONS = [
	{
		id: "aktivitas",
		label: "Aktivitas",
		icon: "directions_run"
	},
	{
		id: "kegiatan",
		label: "Kegiatan",
		icon: "event"
	},
	{
		id: "hari_penting",
		label: "Hari Penting",
		icon: "star"
	},
	{
		id: "kesehatan",
		label: "Kesehatan",
		icon: "spa"
	}
];
var LEAD_OPTIONS = [
	{
		value: 0,
		label: "Hari-H"
	},
	{
		value: 1,
		label: "H-1 (Sehari Sebelumnya)"
	},
	{
		value: 3,
		label: "H-3 (3 Hari Sebelumnya)"
	}
];
function ProfileCalendarSection({ schedules, birthDate, onAddSchedule, onToggleScheduleComplete, onToggleScheduleReminder, onDeleteSchedule, onAskEloraAboutSchedule }) {
	const today = (0, import_react.useMemo)(() => /* @__PURE__ */ new Date(), []);
	const todayStr = (0, import_react.useMemo)(() => toLocalIsoDate(today), [today]);
	const [viewYear, setViewYear] = (0, import_react.useState)(today.getFullYear());
	const [viewMonth, setViewMonth] = (0, import_react.useState)(today.getMonth());
	const [selectedDateStr, setSelectedDateStr] = (0, import_react.useState)(todayStr);
	const [listMode, setListMode] = (0, import_react.useState)("upcoming");
	const [showCreateModal, setShowCreateModal] = (0, import_react.useState)(false);
	const [formTitle, setFormTitle] = (0, import_react.useState)("");
	const [formDate, setFormDate] = (0, import_react.useState)(todayStr);
	const [formTime, setFormTime] = (0, import_react.useState)("");
	const [formCategory, setFormCategory] = (0, import_react.useState)("aktivitas");
	const [formNote, setFormNote] = (0, import_react.useState)("");
	const [formEloraRemind, setFormEloraRemind] = (0, import_react.useState)(true);
	const [formLeadDays, setFormLeadDays] = (0, import_react.useState)(1);
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const cells = (0, import_react.useMemo)(() => buildMonthCalendarGrid(viewYear, viewMonth, schedules, birthDate, today), [
		viewYear,
		viewMonth,
		schedules,
		birthDate,
		today
	]);
	const monthSummary = (0, import_react.useMemo)(() => getMonthNotableEvents(viewYear, viewMonth, schedules, birthDate), [
		viewYear,
		viewMonth,
		schedules,
		birthDate
	]);
	const upcomingSchedules = (0, import_react.useMemo)(() => getUpcomingPersonalSchedules(schedules, today, 12), [schedules, today]);
	const selectedDayDetails = (0, import_react.useMemo)(() => {
		const holidays = getIndonesianHolidaysForDate(selectedDateStr);
		const nationalDays = getIndonesianNationalDaysForDate(selectedDateStr);
		const daySchedules = schedules.filter((s) => s.date === selectedDateStr).sort((a, b) => (a.time || "23:59").localeCompare(b.time || "23:59"));
		const birthParts = parseBirthDateParts(birthDate);
		let isBirthday = false;
		if (birthParts) {
			const selParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(selectedDateStr);
			if (selParts) {
				const y = Number(selParts[1]);
				const m = Number(selParts[2]);
				const d = Number(selParts[3]);
				const daysInSelMonth = new Date(y, m, 0).getDate();
				isBirthday = birthParts.month === m && Math.min(birthParts.day, daysInSelMonth) === d;
			}
		}
		return {
			holidays,
			nationalDays,
			daySchedules,
			isBirthday
		};
	}, [
		selectedDateStr,
		schedules,
		birthDate
	]);
	const handlePrevMonth = () => {
		if (viewMonth === 0) {
			setViewMonth(11);
			setViewYear((y) => y - 1);
		} else setViewMonth((m) => m - 1);
	};
	const handleNextMonth = () => {
		if (viewMonth === 11) {
			setViewMonth(0);
			setViewYear((y) => y + 1);
		} else setViewMonth((m) => m + 1);
	};
	const handleJumpToday = () => {
		setViewYear(today.getFullYear());
		setViewMonth(today.getMonth());
		setSelectedDateStr(todayStr);
	};
	const openCreateModal = (prefillDate) => {
		setFormTitle("");
		setFormDate(prefillDate || selectedDateStr || todayStr);
		setFormTime("");
		setFormCategory("aktivitas");
		setFormNote("");
		setFormEloraRemind(true);
		setFormLeadDays(1);
		setFormError(null);
		setShowCreateModal(true);
	};
	const handleCreateSubmit = async (e) => {
		e.preventDefault();
		const cleanTitle = formTitle.trim();
		if (!cleanTitle) {
			setFormError("Masukkan judul aktivitas, kegiatan, atau hari penting terlebih dahulu.");
			return;
		}
		if (!/^\d{4}-\d{2}-\d{2}$/.test(formDate)) {
			setFormError("Pilih tanggal yang valid.");
			return;
		}
		setSubmitting(true);
		setFormError(null);
		try {
			await onAddSchedule({
				title: cleanTitle,
				date: formDate,
				time: formTime.trim() || void 0,
				category: formCategory,
				note: formNote.trim() || void 0,
				eloraRemind: formEloraRemind,
				remindDaysBefore: formLeadDays,
				isCompleted: false
			});
			setSelectedDateStr(formDate);
			const [y, m] = formDate.split("-").map(Number);
			if (y && m) {
				setViewYear(y);
				setViewMonth(m - 1);
			}
			setShowCreateModal(false);
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Kalender dan Jadwal Pribadi",
		className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm p-gutter-lg flex flex-col gap-gutter-md",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary",
						"aria-hidden": "true",
						children: "calendar_month"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kalender & Jadwal Pribadi" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5",
					children: "Pantau libur nasional, hari besar, dan jadwal pribadimu agar Elora selalu mengingatkan."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => openCreateModal(selectedDateStr),
					className: "min-h-[44px] px-gutter-md py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md inline-flex items-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: "add_alert"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Buat Jadwal Pribadi" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 pt-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handlePrevMonth,
							"aria-label": "Bulan sebelumnya",
							className: "w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "chevron_left"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface min-w-[140px] text-center",
							children: [
								INDONESIAN_MONTH_NAMES[viewMonth],
								" ",
								viewYear
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleNextMonth,
							"aria-label": "Bulan berikutnya",
							className: "w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "chevron_right"
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: handleJumpToday,
					className: "min-h-[40px] px-3 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container transition-colors",
					children: "Hari Ini"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2.5 h-2.5 rounded-full bg-red-500",
							"aria-hidden": "true"
						}), "Libur Nasional"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2.5 h-2.5 rounded-full bg-amber-500",
							"aria-hidden": "true"
						}), "Hari Besar Nasional"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2.5 h-2.5 rounded-full bg-light-primary dark:bg-dark-primary",
							"aria-hidden": "true"
						}), "Jadwal Pribadi"]
					}),
					birthDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2.5 h-2.5 rounded-full bg-accent",
							"aria-hidden": "true"
						}), "Ulang Tahun"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-7 gap-1 text-center pb-1",
					children: INDONESIAN_DAY_SHORT.map((dayLabel, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `font-label text-label-sm ${idx === 6 ? "text-light-error dark:text-dark-error" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
						children: dayLabel
					}, dayLabel))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-7 gap-1",
					children: cells.map((cell) => {
						const isSelected = cell.dateStr === selectedDateStr;
						const hasHoliday = cell.holidays.length > 0;
						const hasNationalDay = cell.nationalDays.length > 0;
						const hasPersonal = cell.schedules.length > 0;
						const isSunday = new Date(Number(cell.dateStr.slice(0, 4)), Number(cell.dateStr.slice(5, 7)) - 1, Number(cell.dateStr.slice(8, 10))).getDay() === 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setSelectedDateStr(cell.dateStr);
								if (!cell.inCurrentMonth) {
									setViewYear(Number(cell.dateStr.slice(0, 4)));
									setViewMonth(Number(cell.dateStr.slice(5, 7)) - 1);
								}
							},
							"aria-label": `Tanggal ${cell.dateStr}${hasHoliday ? `, ${cell.holidays.map((h) => h.name).join(", ")}` : ""}${hasPersonal ? `, ${cell.schedules.length} jadwal pribadi` : ""}`,
							"aria-pressed": isSelected,
							className: `min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-1 py-1 transition-colors relative ${isSelected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs" : cell.isToday ? "bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container ring-1 ring-light-primary" : "hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"} ${!cell.inCurrentMonth && !isSelected ? "opacity-40" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `font-label text-label-md tabular-nums ${isSelected ? "text-light-on-primary dark:text-dark-on-primary font-semibold" : hasHoliday || isSunday ? "text-red-600 dark:text-red-400 font-semibold" : "text-light-on-surface dark:text-dark-on-surface"}`,
								children: cell.dayNumber
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center justify-center gap-0.5 h-2",
								children: [
									hasHoliday && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-red-500"}` }),
									hasNationalDay && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${isSelected ? "bg-amber-200" : "bg-amber-500"}` }),
									hasPersonal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${isSelected ? "bg-emerald-200" : "bg-light-primary dark:bg-dark-primary"}` }),
									cell.isUserBirthday && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${isSelected ? "bg-pink-200" : "bg-accent"}` })
								]
							})]
						}, cell.dateStr);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: "Detail Tanggal Dipilih"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
						children: formatIndonesianDateFull(selectedDateStr)
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => openCreateModal(selectedDateStr),
						className: "min-h-[40px] px-3 py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-sm",
							"aria-hidden": "true",
							children: "add"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tambah di Tanggal Ini" })]
					})]
				}), selectedDayDetails.holidays.length === 0 && selectedDayDetails.nationalDays.length === 0 && selectedDayDetails.daySchedules.length === 0 && !selectedDayDetails.isBirthday ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1",
					children: "Belum ada agenda, hari libur, atau hari besar pada tanggal ini. Ketuk “Tambah di Tanggal Ini” untuk membuat jadwal pribadi."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60",
					children: [
						selectedDayDetails.isBirthday && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-2 flex items-start gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-2.5 h-2.5 rounded-full bg-accent mt-1.5 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: "Hari Ulang Tahunmu"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Hari Spesial · Elora merayakannya bersamamu"
								})]
							})]
						}),
						selectedDayDetails.holidays.map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-2 flex items-start gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-title text-body-md text-red-700 dark:text-red-300",
									children: h.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: ["Hari Libur Nasional ", h.description && h.description !== "Hari Libur Nasional" ? `· ${h.description}` : ""]
								})]
							})]
						}, `${h.date}-h-${i}`)),
						selectedDayDetails.nationalDays.map((nd, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-2 flex items-start gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-2.5 h-2.5 rounded-full bg-amber-500 mt-1.5 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: nd.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Hari Besar Nasional Indonesia"
								})]
							})]
						}, `${nd.monthDay}-nd-${i}`)),
						selectedDayDetails.daySchedules.map((sched) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-2.5 flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void onToggleScheduleComplete(sched.id, !sched.isCompleted),
									"aria-label": sched.isCompleted ? `Tandai ${sched.title} belum selesai` : `Tandai ${sched.title} selesai`,
									className: "mt-0.5 w-6 h-6 rounded-md border border-light-primary dark:border-dark-primary flex items-center justify-center shrink-0 text-light-primary dark:text-dark-primary",
									children: sched.isCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-sm",
										"aria-hidden": "true",
										children: "check"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `font-title text-body-md ${sched.isCompleted ? "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant" : "text-light-on-surface dark:text-dark-on-surface"}`,
											children: sched.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: [
												formatScheduleCategoryLabel(sched.category),
												sched.time ? ` · Pukul ${sched.time}` : " · Sepanjang Hari",
												sched.eloraRemind ? " · Pengingat Elora Aktif" : " · Pengingat Nonaktif"
											]
										}),
										sched.note && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-body text-body-sm text-light-on-surface-variant/90 dark:text-dark-on-surface-variant/90 mt-0.5",
											children: sched.note
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [
									onAskEloraAboutSchedule && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onAskEloraAboutSchedule(sched),
										"aria-label": `Diskusikan ${sched.title} bersama Elora`,
										className: "w-9 h-9 rounded-full text-accent hover:bg-light-surface-container-low flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "smart_toy"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void onToggleScheduleReminder(sched.id, !sched.eloraRemind),
										"aria-label": sched.eloraRemind ? "Nonaktifkan pengingat Elora" : "Aktifkan pengingat Elora",
										className: `w-9 h-9 rounded-full hover:bg-light-surface-container-low flex items-center justify-center ${sched.eloraRemind ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant/50"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: sched.eloraRemind ? "notifications_active" : "notifications_off"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void onDeleteSchedule(sched.id),
										"aria-label": `Hapus jadwal ${sched.title}`,
										className: "w-9 h-9 rounded-full text-light-error hover:bg-light-error-container/40 flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-md",
											"aria-hidden": "true",
											children: "delete"
										})
									})
								]
							})]
						}, sched.id))
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setListMode("upcoming"),
						className: `flex-1 min-h-[40px] px-3 py-1.5 rounded-md font-label text-label-md transition-colors ${listMode === "upcoming" ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
						children: [
							"Jadwal & Pengingat Elora (",
							upcomingSchedules.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setListMode("holidays"),
						className: `flex-1 min-h-[40px] px-3 py-1.5 rounded-md font-label text-label-md transition-colors ${listMode === "holidays" ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
						children: [
							"Libur & Hari Besar Bulan Ini (",
							monthSummary.holidays.length + monthSummary.nationalDays.length,
							")"
						]
					})]
				}), listMode === "upcoming" ? upcomingSchedules.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1",
					children: "Belum ada jadwal pribadi mendatang. Buat jadwal pertamamu agar Elora siap mengingatkan aktivitasmu."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 max-h-60 overflow-y-auto",
					children: upcomingSchedules.map((sched) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setSelectedDateStr(sched.date);
							setViewYear(Number(sched.date.slice(0, 4)));
							setViewMonth(Number(sched.date.slice(5, 7)) - 1);
						},
						className: "w-full py-2.5 text-left flex items-center justify-between gap-2 hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-high/50 rounded-md px-1 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
								children: sched.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
								children: [
									formatIndonesianDateFull(sched.date),
									sched.time ? ` · ${sched.time}` : "",
									" · ",
									formatScheduleCategoryLabel(sched.category)
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `material-symbols-outlined text-title-md shrink-0 ${sched.eloraRemind ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant/40"}`,
							"aria-hidden": "true",
							children: sched.eloraRemind ? "notifications_active" : "notifications_off"
						})]
					}, `up-${sched.id}`))
				}) : monthSummary.holidays.length === 0 && monthSummary.nationalDays.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1",
					children: [
						"Tidak ada hari libur atau hari besar nasional tercatat di bulan ",
						INDONESIAN_MONTH_NAMES[viewMonth],
						"."
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 max-h-60 overflow-y-auto",
					children: [monthSummary.holidays.map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedDateStr(h.date),
						className: "w-full py-2 text-left flex items-start gap-2.5 hover:bg-light-surface-container-low/60 rounded-md px-1 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-body-md text-red-700 dark:text-red-300",
								children: h.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: [formatIndonesianDateFull(h.date), " · Libur Nasional"]
							})]
						})]
					}, `mh-${h.date}-${i}`)), monthSummary.nationalDays.map((nd, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedDateStr(nd.dateStr),
						className: "w-full py-2 text-left flex items-start gap-2.5 hover:bg-light-surface-container-low/60 rounded-md px-1 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2.5 h-2.5 rounded-full bg-amber-500 mt-1.5 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
								children: nd.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: [formatIndonesianDateFull(nd.dateStr), " · Hari Besar Nasional"]
							})]
						})]
					}, `mnd-${nd.dateStr}-${i}`))]
				})]
			}),
			showCreateModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "create-schedule-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => void handleCreateSubmit(e),
					className: "w-full max-w-md max-h-[88vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-xl flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								id: "create-schedule-title",
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Buat Jadwal Pribadi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup form jadwal pribadi",
								onClick: () => setShowCreateModal(false),
								className: "w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Nama Aktivitas / Kegiatan / Hari Penting"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 120,
								value: formTitle,
								onChange: (e) => {
									setFormTitle(e.target.value);
									setFormError(null);
								},
								placeholder: "Contoh: Konsultasi Psikolog / Ulang Tahun Ibu / Yoga Pagi",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Tanggal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: formDate,
									onChange: (e) => {
										setFormDate(e.target.value);
										setFormError(null);
									},
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Jam (Opsional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "time",
									value: formTime,
									onChange: (e) => setFormTime(e.target.value),
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Kategori"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-1.5",
								children: CATEGORY_OPTIONS.map((cat) => {
									const active = formCategory === cat.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setFormCategory(cat.id),
										className: `min-h-[42px] px-3 py-1.5 rounded-lg font-label text-label-md inline-flex items-center justify-center gap-1.5 transition-colors ${active ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: cat.icon
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: cat.label })]
									}, cat.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Catatan untuk Elora (Opsional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								maxLength: 300,
								value: formNote,
								onChange: (e) => setFormNote(e.target.value),
								placeholder: "Contoh: Bawa buku catatan refleksi & minum air dulu sebelum berangkat.",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center justify-between py-1 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
									children: "Ingatkan otomatis oleh Elora"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: formEloraRemind,
									onChange: (e) => setFormEloraRemind(e.target.checked),
									className: "w-5 h-5 rounded-sm text-light-primary focus:ring-light-primary"
								})]
							}), formEloraRemind && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "Kapan Elora mulai mengingatkan?"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-1.5",
									children: LEAD_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setFormLeadDays(opt.value),
										className: `min-h-[40px] px-2 py-1 rounded-lg font-label text-label-sm transition-colors ${formLeadDays === opt.value ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container ring-1 ring-light-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: opt.value === 0 ? "Hari-H" : `H-${opt.value}`
									}, opt.value))
								})]
							})]
						}),
						formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-error dark:text-dark-error",
							children: formError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: submitting,
							className: "w-full min-h-[48px] py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60",
							children: submitting ? "Menyimpan..." : "Simpan Jadwal Pribadi"
						})
					]
				})
			})
		]
	});
}
// src/screens/ProfilScreen.tsx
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
function ProfilScreen({ user, diaries, playlists, schedules, bookmarkedPostsCount, myPetsCount, petshopOrdersCount, isDark, onToggleTheme, onNavigate, onUpdateProfile, onReplayBirthdaySplash, onAddSchedule, onToggleScheduleComplete, onToggleScheduleReminder, onDeleteSchedule, onAskEloraAboutSchedule, onUpdateNotificationPrefs, onAddKaraokePlaylist, onTogglePlaylistVisibility, onDeletePlaylist, onOpenKaraokePlaylist, onUpdateAliases, onChangePassword, onGoogleSync, onLogout }) {
	const [activeSheet, setActiveSheet] = (0, import_react.useState)(null);
	const [editName, setEditName] = (0, import_react.useState)(user.displayName);
	const [editBio, setEditBio] = (0, import_react.useState)(user.bio);
	const [editEmail, setEditEmail] = (0, import_react.useState)(user.email || "");
	const [editBirthDate, setEditBirthDate] = (0, import_react.useState)(user.birthDate || "");
	const [editProfileError, setEditProfileError] = (0, import_react.useState)(null);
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
		setEditEmail(user.email || "");
		setEditBirthDate(user.birthDate || "");
		setEditProfileError(null);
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
		const cleanEmail = editEmail.trim();
		if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
			setEditProfileError("Format alamat email belum valid.");
			return;
		}
		setEditProfileError(null);
		await onUpdateProfile({
			displayName: editName.trim() || user.displayName,
			bio: editBio.trim() || "Terus melangkah...",
			avatarId: editAvatar,
			email: cleanEmail,
			birthDate: editBirthDate.trim()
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
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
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
							(user.email || user.birthDate) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center justify-center gap-x-2 gap-y-1",
								children: [
									user.email && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: user.email }),
									user.email && user.birthDate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									user.birthDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Lahir ", formatBirthDateIndo(user.birthDate)] })
								]
							}),
							isBirthdayCelebrationActive(user.birthDate) && onReplayBirthdaySplash && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onReplayBirthdaySplash,
								className: "mt-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-gutter-lg py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md hover:opacity-90 transition-opacity",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md text-accent",
									"aria-hidden": "true",
									children: "cake"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Putar Ucapan Ulang Tahun Elora" })]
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
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileCalendarSection, {
						schedules,
						birthDate: user.birthDate,
						onAddSchedule,
						onToggleScheduleComplete,
						onToggleScheduleReminder,
						onDeleteSchedule,
						onAskEloraAboutSchedule
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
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
					})
				]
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
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md",
										children: "Email"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "email",
										value: editEmail,
										onChange: (e) => {
											setEditEmail(e.target.value);
											setEditProfileError(null);
										},
										placeholder: "contoh@email.com",
										className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-gutter-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: "Tanggal Lahir"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											max: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
											value: editBirthDate,
											onChange: (e) => setEditBirthDate(e.target.value),
											className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Elora akan menyapamu dengan animasi & lagu ulang tahun di hari spesialmu dan sepanjang bulan lahirmu."
										})
									]
								}),
								editProfileError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error dark:text-dark-error",
									children: editProfileError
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
