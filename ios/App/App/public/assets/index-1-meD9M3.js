const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/AdminScreen-Bj5AICFE.js","assets/vendor-react-DoEyy6Xr.js","assets/rolldown-runtime-nwr4M8im.js","assets/QrProductPrintModal-ByNadFU-.js","assets/imageUpload-3Fz9oHJK.js","assets/BerandaScreen-BzmRMME6.js","assets/soundscapeEngine-dmsUQ5Wv.js","assets/RandomSpotlightBanner-Dtu3NBUX.js","assets/DiaryScreen-IS0L9lXF.js","assets/liveAudioClient-BDx-uCmr.js","assets/EloraScreen-Cb7aFSzN.js","assets/KaraokeScreen-BkDerQO1.js","assets/useAudioSystem-BkYe8ybF.js","assets/youtube-vdzLcwYH.js","assets/PetsScreen-C2YbrMYT.js","assets/PetshopScreen-B14SZmiy.js","assets/QrCameraScannerModal-BHX29RK6.js","assets/PodcastScreen-B392RAjV.js","assets/ProfilScreen-DeeJXn2X.js","assets/RegisterScreen-CsiZBMbI.js","assets/TantanganScreen-gOIZSWsF.js","assets/VendorPetshopScreen-C9jSgoie.js"])))=>i.map(i=>d[i]);
import { n as __exportAll } from "./rolldown-runtime-nwr4M8im.js";
import { n as require_client, r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { A as getApp, C as getAuth, D as signInWithPopup, E as reauthenticateWithCredential, M as initializeApp, O as signOut, S as GoogleAuthProvider, T as onAuthStateChanged, _ as getFirestore, a as getDocs, b as serverTimestamp, c as orderBy, d as updateDoc, f as where, g as doc, h as deleteField, i as getDocFromServer, j as getApps, k as updatePassword, l as query, m as collection, n as deleteDoc, o as limit, p as writeBatch, r as getDoc, s as onSnapshot, t as addDoc, u as setDoc, v as increment, w as linkWithCredential, x as EmailAuthProvider, y as initializeFirestore } from "./vendor-firebase-rtvCRRLx.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// src/components/BottomNav.tsx
var import_react = require_react();
var import_client = require_client();
var import_jsx_runtime = require_jsx_runtime();
var NAV_ITEMS = [
	{
		id: "beranda",
		label: "Beranda",
		icon: "home",
		matchScreens: [
			"beranda",
			"tantangan",
			"podcast",
			"elora",
			"petshop"
		]
	},
	{
		id: "diary",
		label: "Diary",
		icon: "menu_book",
		matchScreens: ["diary"]
	},
	{
		id: "karaoke",
		label: "Karaoke",
		icon: "mic",
		matchScreens: ["karaoke"]
	},
	{
		id: "pets",
		label: "Pets",
		icon: "pets",
		matchScreens: ["pets"]
	},
	{
		id: "profil",
		label: "Profil",
		icon: "person",
		matchScreens: ["profil", "admin"]
	}
];
function BottomNav({ currentScreen, onNavigate }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
		"aria-label": "Navigasi Utama",
		className: "md:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-5 items-center",
			children: NAV_ITEMS.map((item) => {
				const isActive = item.matchScreens.includes(currentScreen);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onNavigate(item.id),
					"aria-current": isActive ? "page" : void 0,
					className: `flex flex-col items-center justify-center gap-gutter-xs min-h-[44px] transition-colors duration-state-change whitespace-nowrap shrink-0 ${isActive ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `material-symbols-outlined text-headline-md ${isActive ? "material-symbols-filled" : ""}`,
						"aria-hidden": "true",
						children: item.icon
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-label text-label-md whitespace-nowrap",
						children: item.label
					})]
				}, item.id);
			})
		})
	});
}
// src/lib/birthdayHelper.ts
var BIRTH_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
function parseBirthDateParts(birthDate) {
	if (!birthDate) return null;
	const match = BIRTH_DATE_RE.exec(birthDate.trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
	if (day > new Date(year, month, 0).getDate()) return null;
	return {
		year,
		month,
		day
	};
}
/**
* Returns true if the current date is on or after the user's birthday
* within the same calendar month.
*/
function isBirthdayCelebrationActive(birthDate, now = /* @__PURE__ */ new Date()) {
	const parts = parseBirthDateParts(birthDate);
	if (!parts) return false;
	const nowYear = now.getFullYear();
	const nowMonth = now.getMonth() + 1;
	const nowDay = now.getDate();
	if (nowMonth !== parts.month) return false;
	if (nowYear < parts.year) return false;
	const daysInCurrentMonth = new Date(nowYear, nowMonth, 0).getDate();
	return nowDay >= Math.min(parts.day, daysInCurrentMonth);
}
function isExactBirthdayToday(birthDate, now = /* @__PURE__ */ new Date()) {
	const parts = parseBirthDateParts(birthDate);
	if (!parts) return false;
	const nowYear = now.getFullYear();
	const nowMonth = now.getMonth() + 1;
	const nowDay = now.getDate();
	if (nowMonth !== parts.month) return false;
	const daysInCurrentMonth = new Date(nowYear, nowMonth, 0).getDate();
	return nowDay === Math.min(parts.day, daysInCurrentMonth);
}
function computeTurningAge(birthDate, now = /* @__PURE__ */ new Date()) {
	const parts = parseBirthDateParts(birthDate);
	if (!parts) return null;
	const age = now.getFullYear() - parts.year;
	if (age < 1 || age > 125) return null;
	return age;
}
function formatBirthDateIndo(birthDate) {
	const parts = parseBirthDateParts(birthDate);
	if (!parts) return "";
	return new Date(parts.year, parts.month - 1, parts.day).toLocaleDateString("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric"
	});
}
function formatBirthdayDayMonthIndo(birthDate) {
	const parts = parseBirthDateParts(birthDate);
	if (!parts) return "";
	return new Date(parts.year, parts.month - 1, parts.day).toLocaleDateString("id-ID", {
		day: "numeric",
		month: "long"
	});
}
function getBirthdaySplashSessionKey(uid, birthDate, now = /* @__PURE__ */ new Date()) {
	return `lunea_bday_splash_v1:${uid}:${now.getFullYear()}-${now.getMonth() + 1}:${birthDate}`;
}
function hasSeenBirthdaySplashThisSession(uid, birthDate, now = /* @__PURE__ */ new Date()) {
	if (!birthDate) return true;
	try {
		return sessionStorage.getItem(getBirthdaySplashSessionKey(uid, birthDate, now)) === "seen";
	} catch {
		return false;
	}
}
function markBirthdaySplashSeenThisSession(uid, birthDate, now = /* @__PURE__ */ new Date()) {
	if (!birthDate) return;
	try {
		sessionStorage.setItem(getBirthdaySplashSessionKey(uid, birthDate, now), "seen");
	} catch {}
}
// src/lib/indonesianCalendar.ts
var DATED_NATIONAL_HOLIDAYS = {
	"2025-01-27": [{ name: "Isra Mikraj Nabi Muhammad SAW" }],
	"2025-01-29": [{ name: "Tahun Baru Imlek 2576 Kongzili" }],
	"2025-03-29": [{ name: "Hari Suci Nyepi Tahun Baru Saka 1947" }],
	"2025-03-31": [{ name: "Hari Raya Idul Fitri 1446 H" }],
	"2025-04-01": [{ name: "Hari Raya Idul Fitri 1446 H" }],
	"2025-04-18": [{ name: "Wafat Yesus Kristus" }],
	"2025-04-20": [{ name: "Kebangkitan Yesus Kristus (Paskah)" }],
	"2025-05-12": [{ name: "Hari Raya Waisak 2569 BE" }],
	"2025-05-29": [{ name: "Kenaikan Yesus Kristus" }],
	"2025-06-06": [{ name: "Hari Raya Idul Adha 1446 H" }],
	"2025-06-27": [{ name: "1 Muharam Tahun Baru Islam 1447 H" }],
	"2025-09-05": [{ name: "Maulid Nabi Muhammad SAW" }],
	"2026-01-16": [{ name: "Isra Mikraj Nabi Muhammad SAW" }],
	"2026-02-17": [{ name: "Tahun Baru Imlek 2577 Kongzili" }],
	"2026-03-19": [{ name: "Hari Suci Nyepi Tahun Baru Saka 1948" }],
	"2026-03-21": [{ name: "Hari Raya Idul Fitri 1447 H" }],
	"2026-03-22": [{ name: "Hari Raya Idul Fitri 1447 H" }],
	"2026-04-03": [{ name: "Wafat Yesus Kristus (Jumat Agung)" }],
	"2026-04-05": [{ name: "Kebangkitan Yesus Kristus (Paskah)" }],
	"2026-05-14": [{ name: "Kenaikan Yesus Kristus" }],
	"2026-05-27": [{ name: "Hari Raya Idul Adha 1447 H" }],
	"2026-05-31": [{ name: "Hari Raya Waisak 2570 BE" }],
	"2026-06-16": [{ name: "1 Muharam Tahun Baru Islam 1448 H" }],
	"2026-08-25": [{ name: "Maulid Nabi Muhammad SAW" }],
	"2027-01-05": [{ name: "Isra Mikraj Nabi Muhammad SAW" }],
	"2027-02-06": [{ name: "Tahun Baru Imlek 2578 Kongzili" }],
	"2027-03-09": [{ name: "Hari Suci Nyepi Tahun Baru Saka 1949" }],
	"2027-03-10": [{ name: "Hari Raya Idul Fitri 1448 H" }],
	"2027-03-11": [{ name: "Hari Raya Idul Fitri 1448 H" }],
	"2027-03-26": [{ name: "Wafat Yesus Kristus (Jumat Agung)" }],
	"2027-03-28": [{ name: "Kebangkitan Yesus Kristus (Paskah)" }],
	"2027-05-06": [{ name: "Kenaikan Yesus Kristus" }],
	"2027-05-17": [{ name: "Hari Raya Idul Adha 1448 H" }],
	"2027-05-20": [{ name: "Hari Raya Waisak 2571 BE" }],
	"2027-06-06": [{ name: "1 Muharam Tahun Baru Islam 1449 H" }],
	"2027-08-14": [{ name: "Maulid Nabi Muhammad SAW" }]
};
var FIXED_ANNUAL_NATIONAL_HOLIDAYS = {
	"01-01": [{
		name: "Tahun Baru Masehi",
		description: "Hari Libur Nasional"
	}],
	"05-01": [{
		name: "Hari Buruh Internasional",
		description: "Hari Libur Nasional"
	}],
	"06-01": [{
		name: "Hari Lahir Pancasila",
		description: "Hari Libur Nasional"
	}],
	"08-17": [{
		name: "Hari Kemerdekaan Republik Indonesia",
		description: "HUT Proklamasi RI"
	}],
	"12-25": [{
		name: "Hari Raya Natal",
		description: "Kelahiran Yesus Kristus"
	}]
};
var FIXED_NATIONAL_OBSERVANCES = {
	"01-10": ["Hari Gerakan Satu Juta Pohon"],
	"01-25": ["Hari Gizi Nasional"],
	"02-09": ["Hari Pers Nasional"],
	"02-21": ["Hari Peduli Sampah Nasional"],
	"03-08": ["Hari Perempuan Internasional"],
	"03-09": ["Hari Musik Nasional"],
	"03-30": ["Hari Film Nasional"],
	"04-06": ["Hari Nelayan Indonesia"],
	"04-21": ["Hari Kartini"],
	"04-22": ["Hari Bumi"],
	"05-02": ["Hari Pendidikan Nasional (Hardiknas)"],
	"05-20": ["Hari Kebangkitan Nasional (Harkitnas)"],
	"06-05": ["Hari Lingkungan Hidup Sedunia"],
	"06-29": ["Hari Keluarga Nasional (Harganas)"],
	"07-23": ["Hari Anak Nasional"],
	"08-10": ["Hari Kebangkitan Teknologi Nasional"],
	"08-14": ["Hari Pramuka"],
	"09-04": ["Hari Pelanggan Nasional"],
	"09-09": ["Hari Olahraga Nasional (Haornas)"],
	"09-24": ["Hari Tani Nasional"],
	"10-01": ["Hari Kesaktian Pancasila"],
	"10-02": ["Hari Batik Nasional"],
	"10-05": ["Hari Tentara Nasional Indonesia (TNI)"],
	"10-10": ["Hari Kesehatan Jiwa Sedunia"],
	"10-22": ["Hari Santri Nasional"],
	"10-28": ["Hari Sumpah Pemuda"],
	"11-10": ["Hari Pahlawan"],
	"11-12": ["Hari Kesehatan Nasional"],
	"11-25": ["Hari Guru Nasional"],
	"12-09": ["Hari Anti Korupsi Sedunia"],
	"12-10": ["Hari Hak Asasi Manusia"],
	"12-19": ["Hari Bela Negara"],
	"12-22": ["Hari Ibu Nasional"]
};
var INDONESIAN_MONTH_NAMES = [
	"Januari",
	"Februari",
	"Maret",
	"April",
	"Mei",
	"Juni",
	"Juli",
	"Agustus",
	"September",
	"Oktober",
	"November",
	"Desember"
];
var INDONESIAN_DAY_SHORT = [
	"Sen",
	"Sel",
	"Rab",
	"Kam",
	"Jum",
	"Sab",
	"Min"
];
function toLocalIsoDate(date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function getIndonesianHolidaysForDate(dateStr) {
	const fixed = (FIXED_ANNUAL_NATIONAL_HOLIDAYS[dateStr.slice(5, 10)] || []).map((item) => ({
		date: dateStr,
		name: item.name,
		description: item.description
	}));
	const dated = (DATED_NATIONAL_HOLIDAYS[dateStr] || []).map((item) => ({
		date: dateStr,
		name: item.name,
		description: item.description || "Hari Libur Nasional"
	}));
	return [...fixed, ...dated];
}
function getIndonesianNationalDaysForDate(dateStr) {
	const monthDay = dateStr.slice(5, 10);
	return (FIXED_NATIONAL_OBSERVANCES[monthDay] || []).map((name) => ({
		monthDay,
		name
	}));
}
function buildMonthCalendarGrid(year, monthZeroIndexed, schedules, birthDate, today = /* @__PURE__ */ new Date()) {
	const todayStr = toLocalIsoDate(today);
	const birthParts = parseBirthDateParts(birthDate);
	const scheduleByDate = /* @__PURE__ */ new Map();
	for (const item of schedules) {
		const arr = scheduleByDate.get(item.date) || [];
		arr.push(item);
		scheduleByDate.set(item.date, arr);
	}
	for (const [, arr] of scheduleByDate.entries()) arr.sort((a, b) => (a.time || "23:59").localeCompare(b.time || "23:59"));
	const startOffset = (new Date(year, monthZeroIndexed, 1).getDay() + 6) % 7;
	const totalCells = startOffset + new Date(year, monthZeroIndexed + 1, 0).getDate() > 35 ? 42 : 35;
	const cells = [];
	for (let idx = 0; idx < totalCells; idx++) {
		const cellDate = new Date(year, monthZeroIndexed, 1 - startOffset + idx);
		const dateStr = toLocalIsoDate(cellDate);
		const cellMonth = cellDate.getMonth();
		const cellDay = cellDate.getDate();
		const daysInCellMonth = new Date(cellDate.getFullYear(), cellMonth + 1, 0).getDate();
		const isUserBirthday = Boolean(birthParts && birthParts.month === cellMonth + 1 && Math.min(birthParts.day, daysInCellMonth) === cellDay);
		cells.push({
			dateStr,
			dayNumber: cellDay,
			inCurrentMonth: cellMonth === monthZeroIndexed,
			isToday: dateStr === todayStr,
			holidays: getIndonesianHolidaysForDate(dateStr),
			nationalDays: getIndonesianNationalDaysForDate(dateStr),
			schedules: scheduleByDate.get(dateStr) || [],
			isUserBirthday
		});
	}
	return cells;
}
function getMonthNotableEvents(year, monthZeroIndexed, schedules, birthDate) {
	const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
	const holidays = [];
	const nationalDays = [];
	const monthPrefix = `${year}-${String(monthZeroIndexed + 1).padStart(2, "0")}`;
	for (let day = 1; day <= daysInMonth; day++) {
		const dateStr = `${monthPrefix}-${String(day).padStart(2, "0")}`;
		holidays.push(...getIndonesianHolidaysForDate(dateStr));
		for (const nd of getIndonesianNationalDaysForDate(dateStr)) nationalDays.push({
			dateStr,
			day,
			name: nd.name
		});
	}
	const personalSchedules = schedules.filter((s) => s.date.startsWith(monthPrefix)).sort((a, b) => a.date.localeCompare(b.date) || (a.time || "23:59").localeCompare(b.time || "23:59"));
	const birthParts = parseBirthDateParts(birthDate);
	let birthdayDateStr = null;
	if (birthParts && birthParts.month === monthZeroIndexed + 1) {
		const effDay = Math.min(birthParts.day, daysInMonth);
		birthdayDateStr = `${monthPrefix}-${String(effDay).padStart(2, "0")}`;
	}
	return {
		holidays,
		nationalDays,
		personalSchedules,
		birthdayDateStr
	};
}
function formatScheduleCategoryLabel(category) {
	switch (category) {
		case "aktivitas": return "Aktivitas Harian";
		case "kegiatan": return "Kegiatan & Acara";
		case "hari_penting": return "Hari Penting";
		case "kesehatan": return "Kesehatan & Istirahat";
	}
}
function formatIndonesianDateFull(dateStr) {
	const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
	if (!parts) return dateStr;
	return new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])).toLocaleDateString("id-ID", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric"
	});
}
function diffCalendarDays(targetDateStr, now) {
	const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateStr);
	if (!parts) return null;
	const targetMidnight = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
	const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	return Math.round((targetMidnight.getTime() - todayMidnight.getTime()) / 864e5);
}
function getActiveEloraScheduleReminders(schedules, now = /* @__PURE__ */ new Date()) {
	const reminders = [];
	const nowMinutes = now.getHours() * 60 + now.getMinutes();
	for (const schedule of schedules) {
		if (schedule.isCompleted || !schedule.eloraRemind) continue;
		const daysUntil = diffCalendarDays(schedule.date, now);
		if (daysUntil === null || daysUntil < 0) continue;
		if (daysUntil > (schedule.remindDaysBefore ?? 1)) continue;
		let urgency = "mendatang";
		let timingLabel = `Dalam ${daysUntil} hari`;
		const timeSuffix = schedule.time ? ` pukul ${schedule.time}` : "";
		if (daysUntil === 0) {
			if (schedule.time) {
				const [hh, mm] = schedule.time.split(":").map(Number);
				const deltaMin = hh * 60 + mm - nowMinutes;
				if (deltaMin >= -15 && deltaMin <= 60) {
					urgency = "sekarang";
					timingLabel = deltaMin <= 0 ? `Waktunya sekarang (${schedule.time})` : `${deltaMin} menit lagi (${schedule.time})`;
				} else {
					urgency = "hari_ini";
					timingLabel = `Hari ini${timeSuffix}`;
				}
			} else {
				urgency = "hari_ini";
				timingLabel = "Hari ini";
			}
		} else if (daysUntil === 1) {
			urgency = "besok";
			timingLabel = `Besok${timeSuffix}`;
		} else {
			urgency = "mendatang";
			timingLabel = `${daysUntil} hari lagi${timeSuffix}`;
		}
		const notePart = schedule.note ? ` Catatanmu: "${schedule.note}".` : "";
		const eloraMessage = urgency === "sekarang" ? `Waktunya "${schedule.title}" (${timingLabel}). Jangan lupa siapkan dirimu dengan tenang ya.${notePart}` : urgency === "hari_ini" ? `Hari ini kamu punya jadwal "${schedule.title}"${timeSuffix}. Elora siap menemanimu menjalaninya!${notePart}` : `Pengingat lembut: ${timingLabel} adalah "${schedule.title}".${notePart}`;
		reminders.push({
			schedule,
			daysUntil,
			urgency,
			timingLabel,
			eloraMessage
		});
	}
	const urgencyRank = {
		sekarang: 0,
		hari_ini: 1,
		besok: 2,
		mendatang: 3
	};
	return reminders.sort((a, b) => urgencyRank[a.urgency] - urgencyRank[b.urgency] || a.daysUntil - b.daysUntil || (a.schedule.time || "23:59").localeCompare(b.schedule.time || "23:59"));
}
function getUpcomingPersonalSchedules(schedules, now = /* @__PURE__ */ new Date(), limitCount = 10) {
	const todayStr = toLocalIsoDate(now);
	return schedules.filter((s) => !s.isCompleted && s.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date) || (a.time || "23:59").localeCompare(b.time || "23:59")).slice(0, limitCount);
}
function formatUpcomingSchedulesSummaryForElora(schedules, now = /* @__PURE__ */ new Date()) {
	return getUpcomingPersonalSchedules(schedules, now, 6).map((s) => ({
		title: s.title,
		date: s.date,
		time: s.time,
		category: formatScheduleCategoryLabel(s.category),
		note: s.note
	}));
}
// src/lib/christmasHelper.ts
function isChristmasThemeActive(settings, now = /* @__PURE__ */ new Date()) {
	if (!settings.enabled) return false;
	const todayStr = toLocalIsoDate(now);
	const start = settings.startDate?.trim() || "";
	const end = settings.endDate?.trim() || "";
	if (start && todayStr < start) return false;
	if (end && todayStr > end) return false;
	return true;
}
function getChristmasStatusSummary(settings, now = /* @__PURE__ */ new Date()) {
	if (!settings.enabled) return {
		active: false,
		label: "Nonaktif",
		detail: "Dekorasi Natal sedang dimatikan oleh Admin."
	};
	const todayStr = toLocalIsoDate(now);
	const start = settings.startDate?.trim() || "";
	const end = settings.endDate?.trim() || "";
	if (start && todayStr < start) return {
		active: false,
		label: "Terjadwal",
		detail: `Akan aktif otomatis mulai ${start}.`
	};
	if (end && todayStr > end) return {
		active: false,
		label: "Periode Selesai",
		detail: `Periode dekorasi berakhir pada ${end}.`
	};
	if (start || end) return {
		active: true,
		label: "Aktif (Terjadwal)",
		detail: `Tampil di Beranda${start ? ` dari ${start}` : ""}${end ? ` hingga ${end}` : ""}.`
	};
	return {
		active: true,
		label: "Aktif Sekarang",
		detail: "Animasi Natal sedang menghiasi Welcome, Beranda, Curhat, Diary, Profil, Petshop, dan Pets Adoption."
	};
}
/**
* Plays a gentle music-box celesta rendition of the opening phrase of
* "We Wish You a Merry Christmas" via Web Audio API. Returns a stop handle.
*/
function playGentleChristmasChime(onEnded) {
	if (typeof window === "undefined") {
		onEnded?.();
		return () => {};
	}
	const AudioCtx = window.AudioContext || window.webkitAudioContext;
	if (!AudioCtx) {
		onEnded?.();
		return () => {};
	}
	let closed = false;
	const ctx = new AudioCtx();
	const master = ctx.createGain();
	master.gain.setValueAtTime(.14, ctx.currentTime);
	master.connect(ctx.destination);
	const melody = [
		{
			freq: 392,
			start: 0,
			dur: .35
		},
		{
			freq: 523.25,
			start: .34,
			dur: .35
		},
		{
			freq: 523.25,
			start: .68,
			dur: .18
		},
		{
			freq: 587.33,
			start: .86,
			dur: .18
		},
		{
			freq: 523.25,
			start: 1.04,
			dur: .18
		},
		{
			freq: 493.88,
			start: 1.22,
			dur: .18
		},
		{
			freq: 440,
			start: 1.4,
			dur: .35
		},
		{
			freq: 440,
			start: 1.75,
			dur: .35
		},
		{
			freq: 587.33,
			start: 2.1,
			dur: .35
		},
		{
			freq: 587.33,
			start: 2.44,
			dur: .18
		},
		{
			freq: 659.25,
			start: 2.62,
			dur: .18
		},
		{
			freq: 587.33,
			start: 2.8,
			dur: .18
		},
		{
			freq: 523.25,
			start: 2.98,
			dur: .18
		},
		{
			freq: 493.88,
			start: 3.16,
			dur: .35
		},
		{
			freq: 392,
			start: 3.52,
			dur: .35
		},
		{
			freq: 659.25,
			start: 3.88,
			dur: .35
		},
		{
			freq: 659.25,
			start: 4.22,
			dur: .18
		},
		{
			freq: 698.46,
			start: 4.4,
			dur: .18
		},
		{
			freq: 659.25,
			start: 4.58,
			dur: .18
		},
		{
			freq: 587.33,
			start: 4.76,
			dur: .18
		},
		{
			freq: 523.25,
			start: 4.94,
			dur: .38
		},
		{
			freq: 440,
			start: 5.32,
			dur: .38
		},
		{
			freq: 392,
			start: 5.7,
			dur: .24
		},
		{
			freq: 392,
			start: 5.94,
			dur: .24
		},
		{
			freq: 440,
			start: 6.18,
			dur: .35
		},
		{
			freq: 587.33,
			start: 6.53,
			dur: .35
		},
		{
			freq: 493.88,
			start: 6.88,
			dur: .35
		},
		{
			freq: 523.25,
			start: 7.23,
			dur: .9
		}
	];
	const baseTime = ctx.currentTime + .05;
	for (const n of melody) {
		const osc = ctx.createOscillator();
		const overtone = ctx.createOscillator();
		const env = ctx.createGain();
		osc.type = "sine";
		osc.frequency.setValueAtTime(n.freq, baseTime + n.start);
		overtone.type = "triangle";
		overtone.frequency.setValueAtTime(n.freq * 2, baseTime + n.start);
		const overGain = ctx.createGain();
		overGain.gain.setValueAtTime(.18, baseTime + n.start);
		overtone.connect(overGain);
		overGain.connect(env);
		osc.connect(env);
		env.connect(master);
		env.gain.setValueAtTime(.001, baseTime + n.start);
		env.gain.exponentialRampToValueAtTime(.95, baseTime + n.start + .025);
		env.gain.exponentialRampToValueAtTime(.001, baseTime + n.start + n.dur + .28);
		osc.start(baseTime + n.start);
		overtone.start(baseTime + n.start);
		osc.stop(baseTime + n.start + n.dur + .32);
		overtone.stop(baseTime + n.start + n.dur + .32);
	}
	const endTimer = window.setTimeout(() => {
		if (!closed) {
			closed = true;
			ctx.close().catch(() => {});
			onEnded?.();
		}
	}, 8500);
	return () => {
		window.clearTimeout(endTimer);
		if (!closed) {
			closed = true;
			ctx.close().catch(() => {});
			onEnded?.();
		}
	};
}
// src/components/ChristmasHomeDecorations.tsx
function getFlakeCount(intensity, isCompact) {
	if (isCompact) {
		if (intensity === "subtle") return 14;
		if (intensity === "moderate") return 24;
		return 36;
	}
	if (intensity === "subtle") return 26;
	if (intensity === "moderate") return 48;
	return 78;
}
function ChristmasSnowCanvas({ intensity, containerMode = "viewport" }) {
	const canvasRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const prefersReduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
		let animId = 0;
		let width = 0;
		let height = 0;
		let dpr = 1;
		const measure = () => {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			if (containerMode === "contained" && canvas.parentElement) {
				width = canvas.parentElement.clientWidth || 320;
				height = canvas.parentElement.clientHeight || 180;
			} else {
				width = window.innerWidth;
				height = window.innerHeight;
			}
			canvas.width = Math.max(1, Math.floor(width * dpr));
			canvas.height = Math.max(1, Math.floor(height * dpr));
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};
		measure();
		const count = getFlakeCount(intensity, containerMode === "contained");
		const flakes = Array.from({ length: count }, (_, idx) => {
			const isGoldDust = idx % 5 === 0;
			return {
				x: Math.random() * width,
				y: Math.random() * height,
				r: isGoldDust ? 1.4 + Math.random() * 1.8 : 2.1 + Math.random() * 3.1,
				speedY: isGoldDust ? .35 + Math.random() * .45 : .65 + Math.random() * 1.05,
				swayAmp: .35 + Math.random() * .75,
				swayPhase: Math.random() * Math.PI * 2,
				swaySpeed: .01 + Math.random() * .015,
				opacity: isGoldDust ? .45 + Math.random() * .45 : .4 + Math.random() * .5,
				isGoldDust
			};
		});
		const renderFrame = (animate) => {
			ctx.clearRect(0, 0, width, height);
			for (const f of flakes) {
				if (animate) {
					f.y += f.speedY;
					f.swayPhase += f.swaySpeed;
					f.x += Math.sin(f.swayPhase) * f.swayAmp;
					if (f.y > height + 10) {
						f.y = -10;
						f.x = Math.random() * width;
					}
					if (f.x > width + 10) f.x = -10;
					if (f.x < -10) f.x = width + 10;
				}
				ctx.save();
				ctx.globalAlpha = f.opacity;
				if (f.isGoldDust) {
					ctx.fillStyle = "#F6C453";
					ctx.shadowColor = "rgba(246, 196, 83, 0.75)";
					ctx.shadowBlur = 7;
				} else {
					ctx.fillStyle = "#FFFFFF";
					ctx.shadowColor = "rgba(186, 230, 253, 0.65)";
					ctx.shadowBlur = 5;
				}
				ctx.beginPath();
				ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			}
		};
		if (prefersReduced) renderFrame(false);
		else {
			const tick = () => {
				renderFrame(true);
				animId = window.requestAnimationFrame(tick);
			};
			animId = window.requestAnimationFrame(tick);
		}
		const handleResize = () => measure();
		window.addEventListener("resize", handleResize);
		return () => {
			window.cancelAnimationFrame(animId);
			window.removeEventListener("resize", handleResize);
		};
	}, [intensity, containerMode]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
		ref: canvasRef,
		"aria-hidden": "true",
		className: "w-full h-full pointer-events-none block"
	});
}
var STRING_BULBS = [
	{
		x: 40,
		y: 20,
		color: "#FACC15",
		cls: "lunea-xmas-twinkle-a"
	},
	{
		x: 115,
		y: 31,
		color: "#EF4444",
		cls: "lunea-xmas-twinkle-b"
	},
	{
		x: 195,
		y: 25,
		color: "#34D399",
		cls: "lunea-xmas-twinkle-a"
	},
	{
		x: 275,
		y: 34,
		color: "#FDE68A",
		cls: "lunea-xmas-twinkle-b"
	},
	{
		x: 355,
		y: 22,
		color: "#F87171",
		cls: "lunea-xmas-twinkle-a"
	},
	{
		x: 440,
		y: 32,
		color: "#60A5FA",
		cls: "lunea-xmas-twinkle-b"
	},
	{
		x: 525,
		y: 24,
		color: "#FACC15",
		cls: "lunea-xmas-twinkle-a"
	},
	{
		x: 610,
		y: 33,
		color: "#EF4444",
		cls: "lunea-xmas-twinkle-b"
	},
	{
		x: 695,
		y: 23,
		color: "#34D399",
		cls: "lunea-xmas-twinkle-a"
	},
	{
		x: 780,
		y: 32,
		color: "#FDE68A",
		cls: "lunea-xmas-twinkle-b"
	},
	{
		x: 865,
		y: 23,
		color: "#F87171",
		cls: "lunea-xmas-twinkle-a"
	},
	{
		x: 950,
		y: 30,
		color: "#FACC15",
		cls: "lunea-xmas-twinkle-b"
	}
];
function ChristmasTopGarland({ showLights, showPine }) {
	if (!showLights && !showPine) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		className: "w-full overflow-hidden pointer-events-none select-none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 1000 54",
			preserveAspectRatio: "none",
			className: "w-full h-11 sm:h-13 block",
			children: [showPine && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M0,0 Q125,28 250,8 Q375,30 500,9 Q625,30 750,8 Q875,28 1000,0 L1000,0 L0,0 Z",
					fill: "#274E2E",
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M0,0 Q125,20 250,4 Q375,22 500,5 Q625,22 750,4 Q875,20 1000,0 L1000,0 L0,0 Z",
					fill: "#3A6B43",
					opacity: "0.88"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
					fill: "#C83232",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "122",
							cy: "14",
							r: "3.4"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "129",
							cy: "16",
							r: "2.8"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "372",
							cy: "15",
							r: "3.4"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "379",
							cy: "17",
							r: "2.8"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "622",
							cy: "15",
							r: "3.4"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "629",
							cy: "17",
							r: "2.8"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "872",
							cy: "14",
							r: "3.4"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "879",
							cy: "16",
							r: "2.8"
						})
					]
				})
			] }), showLights && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0,8 Q80,34 165,24 T335,28 T500,24 T665,29 T835,24 T1000,12",
				fill: "none",
				stroke: "#33412A",
				strokeWidth: "2.2",
				opacity: "0.72"
			}), STRING_BULBS.map((b, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: b.x - 2.5,
				y: b.y - 6,
				width: "5",
				height: "5",
				rx: "1",
				fill: "#3B4232"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: b.x,
				cy: b.y + 3,
				rx: "4.8",
				ry: "6.8",
				fill: b.color,
				className: b.cls,
				style: { animationDelay: `${i % 4 * .35}s` }
			})] }, i))] })]
		})
	});
}
function ChristmasHomeOverlay({ settings }) {
	if (!(0, import_react.useMemo)(() => isChristmasThemeActive(settings), [settings])) return null;
	const showSnow = settings.effectStyle === "snowfall" || settings.effectStyle === "festive_complete";
	const showLights = settings.effectStyle === "twinkle_lights" || settings.effectStyle === "festive_complete";
	const showSleigh = settings.showSantaSleigh && settings.effectStyle === "festive_complete";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		showSnow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"aria-hidden": "true",
			className: "fixed inset-0 z-[15] pointer-events-none overflow-hidden",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasSnowCanvas, {
				intensity: settings.intensity,
				containerMode: "viewport"
			})
		}),
		(showLights || settings.showPineGarland) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"aria-hidden": "true",
			className: "fixed top-0 left-0 right-0 z-[18] pointer-events-none",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasTopGarland, {
				showLights,
				showPine: settings.showPineGarland
			})
		}),
		showSleigh && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"aria-hidden": "true",
			className: "fixed top-14 left-0 right-0 z-[16] pointer-events-none overflow-hidden h-14",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lunea-xmas-sleigh-glide inline-flex items-center gap-1.5 opacity-85",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 130 38",
					className: "w-28 h-8 drop-shadow-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "8",
							cy: "24",
							r: "1.4",
							fill: "#FACC15",
							opacity: "0.55"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "17",
							cy: "21",
							r: "1.8",
							fill: "#FDE68A",
							opacity: "0.75"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "27",
							cy: "25",
							r: "2.1",
							fill: "#FACC15",
							opacity: "0.9"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M34,26 C40,29 52,29 58,24 L61,15 L41,15 L39,21 L34,21 Z",
							fill: "#991B1B"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M31,29 Q47,33 63,28",
							fill: "none",
							stroke: "#D99B26",
							strokeWidth: "2.2",
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "49",
							cy: "12",
							r: "3.4",
							fill: "#DC2626"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "50",
							cy: "9",
							r: "1.4",
							fill: "#FFFFFF"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: "61",
							y1: "18",
							x2: "88",
							y2: "17",
							stroke: "#F6C453",
							strokeWidth: "1",
							opacity: "0.8"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M84,21 Q90,14 96,19 L98,25 L95,25 L94,21 L88,21 L87,26 L84,26 Z",
							fill: "#78350F"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M95,14 L98,9 M96,12 L99,11",
							stroke: "#D99B26",
							strokeWidth: "1.2",
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M104,19 Q110,12 116,17 L118,23 L115,23 L114,19 L108,19 L107,24 L104,24 Z",
							fill: "#92400E"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M115,12 L118,7 M116,10 L119,9",
							stroke: "#D99B26",
							strokeWidth: "1.2",
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "118.5",
							cy: "17",
							r: "1.6",
							fill: "#EF4444"
						})
					]
				})
			})
		})
	] });
}
function ChristmasFestiveBanner({ settings, compactPreview = false, onOpenCalendar, onTalkToElora, onDismiss }) {
	const [isPlayingChime, setIsPlayingChime] = (0, import_react.useState)(false);
	const stopChimeRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		return () => {
			stopChimeRef.current?.();
			stopChimeRef.current = null;
		};
	}, []);
	const handleToggleChime = () => {
		if (isPlayingChime) {
			stopChimeRef.current?.();
			stopChimeRef.current = null;
			setIsPlayingChime(false);
			return;
		}
		setIsPlayingChime(true);
		stopChimeRef.current = playGentleChristmasChime(() => {
			stopChimeRef.current = null;
			setIsPlayingChime(false);
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Ucapan Natal Lunea",
		className: "relative overflow-hidden rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant shadow-sm p-gutter-lg",
		children: [compactPreview && settings.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"aria-hidden": "true",
			className: "absolute inset-0 pointer-events-none overflow-hidden",
			children: [(settings.effectStyle === "twinkle_lights" || settings.effectStyle === "festive_complete") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasTopGarland, {
				showLights: true,
				showPine: settings.showPineGarland
			}), (settings.effectStyle === "snowfall" || settings.effectStyle === "festive_complete") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasSnowCanvas, {
				intensity: settings.intensity,
				containerMode: "contained"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative z-10 flex flex-col sm:flex-row sm:items-center gap-gutter-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shrink-0 flex items-center justify-center w-20 h-20 rounded-xl bg-[#274E2E]/10 dark:bg-[#3A6B43]/25 border border-[#3A6B43]/25 mx-auto sm:mx-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 80 80",
					className: "w-16 h-16",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
							points: "40,5 43,13 51,13 45,18 47,26 40,21 33,26 35,18 29,13 37,13",
							fill: "#F59E0B",
							className: "lunea-xmas-star-shimmer"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
							points: "40,18 23,37 57,37",
							fill: "#2F6138"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
							points: "40,29 18,50 62,50",
							fill: "#27522F"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
							points: "40,41 14,64 66,64",
							fill: "#1F4426"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
							x: "35",
							y: "64",
							width: "10",
							height: "9",
							rx: "2",
							fill: "#6D4C2F"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
							className: "lunea-xmas-ornament-swing",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
									x1: "32",
									y1: "37",
									x2: "32",
									y2: "44",
									stroke: "#F6C453",
									strokeWidth: "1.4"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
									cx: "32",
									cy: "48",
									r: "4.2",
									fill: "#DC2626"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
									cx: "30.8",
									cy: "46.6",
									r: "1.1",
									fill: "#FCA5A5"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "46",
							cy: "34",
							r: "2.3",
							fill: "#FACC15",
							className: "lunea-xmas-twinkle-a"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "48",
							cy: "51",
							r: "2.5",
							fill: "#F87171",
							className: "lunea-xmas-twinkle-b"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "27",
							cy: "57",
							r: "2.4",
							fill: "#FDE68A",
							className: "lunea-xmas-twinkle-a"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "54",
							cy: "59",
							r: "2.2",
							fill: "#60A5FA",
							className: "lunea-xmas-twinkle-b"
						})
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-w-0 flex flex-col gap-1.5 text-center sm:text-left",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-label text-label-sm uppercase tracking-wider text-[#9C6500] dark:text-[#F6C453]",
								children: "Edisi Musim Natal Lunea"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface text-balance",
								children: settings.headlineText || "Damai & Hangatnya Natal Bersama Lunea"
							})]
						}), onDismiss && !compactPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onDismiss,
							"aria-label": "Sembunyikan banner Natal sesi ini",
							className: "w-8 h-8 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-sm",
								"aria-hidden": "true",
								children: "close"
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty",
						children: settings.subtextText || "Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu."
					}),
					!compactPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleToggleChime,
								className: `min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-label text-label-md transition-colors ${isPlayingChime ? "bg-[#991B1B] text-white" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-sm",
									"aria-hidden": "true",
									children: isPlayingChime ? "stop_circle" : "music_note"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isPlayingChime ? "Hentikan Melodi Natal" : "Putar Melodi Natal" })]
							}),
							onTalkToElora && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onTalkToElora,
								className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md hover:opacity-90 transition-opacity",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-sm",
									"aria-hidden": "true",
									children: "forum"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cerita Natal ke Elora" })]
							}),
							onOpenCalendar && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onOpenCalendar,
								className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-sm",
									"aria-hidden": "true",
									children: "calendar_month"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kalender Libur" })]
							})
						]
					})
				]
			})]
		})]
	});
}
// src/assets/images/avatar_calico_cat_1796998180936.jpg
var avatar_calico_cat_1796998180936_default = "/assets/avatar_calico_cat_1796998180936-BCfL7FIB.jpg";
// src/assets/images/avatar_orange_cat_1796988753250.jpg
var avatar_orange_cat_1796988753250_default = "/assets/avatar_orange_cat_1796988753250-EsfC-0mp.jpg";
// src/assets/images/bg_gingham_pastel_1796998182023.jpg
var bg_gingham_pastel_1796998182023_default = "/assets/bg_gingham_pastel_1796998182023-CJPDzkJ4.jpg";
// src/assets/images/bg_welcome_clean_sky_1797011033560.jpg
var bg_welcome_clean_sky_1797011033560_default = "/assets/bg_welcome_clean_sky_1797011033560-B9hyYe4b.jpg";
// src/assets/images/diary_chamomile_morning_1796998182349.jpg
var diary_chamomile_morning_1796998182349_default = "/assets/diary_chamomile_morning_1796998182349-t9iYAO8F.jpg";
// src/assets/images/diary_sunset_lake_1796988753931.jpg
var diary_sunset_lake_1796988753931_default = "/assets/diary_sunset_lake_1796988753931-CcoRVBdh.jpg";
// src/assets/images/elora_anime_portrait_1796999756282.jpg
var elora_anime_portrait_1796999756282_default = "/assets/elora_anime_portrait_1796999756282-CTdQmQ-P.jpg";
// src/assets/images/elora_anime_companion_1796999756017.jpg
var elora_anime_companion_1796999756017_default = "/assets/elora_anime_companion_1796999756017-BEEkYXEs.jpg";
// src/assets/images/lunea_audio_studio_1796988754767.jpg
var lunea_audio_studio_1796988754767_default = "/assets/lunea_audio_studio_1796988754767-Dx-w8_k4.jpg";
// src/assets/images/lunea_crest_lockup_exact.jpg
var lunea_crest_lockup_exact_default = "/assets/lunea_crest_lockup_exact-Bop7WtSa.jpg";
// src/assets/images/lunea_heart_icon_final.jpg
var lunea_heart_icon_final_default = "/assets/lunea_heart_icon_final-Diaejoa7.jpg";
// src/assets/images/welcome_hero_lunea_exact.jpg
var welcome_hero_lunea_exact_default = "/assets/welcome_hero_lunea_exact-D6xB-vjB.jpg";
// src/assets/images/pet_bird_1796926196403.jpg
var pet_bird_1796926196403_default = "/assets/pet_bird_1796926196403-eIPkBzTz.jpg";
// src/assets/images/pet_dog_1796926196473.jpg
var pet_dog_1796926196473_default = "/assets/pet_dog_1796926196473-DmltDfyk.jpg";
// src/assets/images/pet_fish_1796926214114.jpg
var pet_fish_1796926214114_default = "/assets/pet_fish_1796926214114-BOsT5DEg.jpg";
// src/assets/images/pet_hamster_1796926197813.jpg
var pet_hamster_1796926197813_default = "/assets/pet_hamster_1796926197813-DYBVJTeH.jpg";
// src/assets/images/pet_milo_persian_1796988755532.jpg
var pet_milo_persian_1796988755532_default = "/assets/pet_milo_persian_1796988755532-DnJvrIed.jpg";
// src/assets/images/pet_rabbit_1796926197352.jpg
var pet_rabbit_1796926197352_default = "/assets/pet_rabbit_1796926197352-BTICnSDQ.jpg";
// src/assets/images/pet_turtle_1796926213811.jpg
var pet_turtle_1796926213811_default = "/assets/pet_turtle_1796926213811-DL3ifDSy.jpg";
// src/assets/images/petshop_cozy_toy_1796986691265.jpg
var petshop_cozy_toy_1796986691265_default = "/assets/petshop_cozy_toy_1796986691265-MFNbWm5v.jpg";
// src/assets/images/petshop_food_bag_1796986692707.jpg
var petshop_food_bag_1796986692707_default = "/assets/petshop_food_bag_1796986692707-4EAigPBt.jpg";
// src/assets/images/petshop_plush_bed_1796986692048.jpg
var petshop_plush_bed_1796986692048_default = "/assets/petshop_plush_bed_1796986692048-H2Ec4c2u.jpg";
// src/assets/images/petshop_vitamin_care_1796986691934.jpg
var petshop_vitamin_care_1796986691934_default = "/assets/petshop_vitamin_care_1796986691934-DTT0yROv.jpg";
// src/data/luneaAssets.ts
var INITIAL_CHRISTMAS_SETTINGS = {
	enabled: true,
	effectStyle: "festive_complete",
	intensity: "moderate",
	showFestiveBanner: true,
	headlineText: "Damai & Hangatnya Natal Bersama Lunea",
	subtextText: "Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.",
	showPineGarland: true,
	showSantaSleigh: true,
	startDate: "",
	endDate: ""
};
var LUNEA_IMAGES = {
	welcomeHero: "https://lh3.googleusercontent.com/aida/ALJJyrAHK-2lUgdUznNaY7HG9mVcZ7JKR_z0xKFPeWNq0TsVOYQilms0TtwZGxV00pfMNuQ7uLodp086NpghliIzYEAXCSS1PCZlVvSmELFLSX-cB0acMqcheh_oSl69w13o_V1XqugTZMECaDf4rgbS_d46XVGeJtLESo5nJJDJbK68kgumojqw0QeI3qH17otqHAMqVGT0_EGV2juKm_kwc7nfrAadfuIUzN7HyEd_o94nBZPyfPTU",
	welcomeHeroFallback: welcome_hero_lunea_exact_default,
	bgGingham: bg_gingham_pastel_1796998182023_default,
	appSkyBackground: bg_welcome_clean_sky_1797011033560_default,
	luneaLogo: lunea_heart_icon_final_default,
	luneaCrest: lunea_crest_lockup_exact_default,
	eloraBanner: elora_anime_portrait_1796999756282_default,
	eloraCompanion: elora_anime_companion_1796999756017_default,
	avatarCat: avatar_orange_cat_1796988753250_default,
	avatarCalico: avatar_calico_cat_1796998180936_default,
	petMilo: pet_milo_persian_1796988755532_default,
	diarySunset: diary_sunset_lake_1796988753931_default,
	diaryFlowers: diary_chamomile_morning_1796998182349_default,
	challengeLake: diary_sunset_lake_1796988753931_default,
	karaokeStage: lunea_audio_studio_1796988754767_default,
	podcastStudio: lunea_audio_studio_1796988754767_default
};
function getAvatarImage(avatarId) {
	switch (avatarId) {
		case "cat": return LUNEA_IMAGES.avatarCat;
		case "calico": return LUNEA_IMAGES.avatarCalico;
		case "milo": return LUNEA_IMAGES.petMilo;
		case "paw": return null;
	}
}
function getDiaryImage(key) {
	switch (key) {
		case "sunset": return LUNEA_IMAGES.diarySunset;
		case "flowers": return LUNEA_IMAGES.diaryFlowers;
		case "lake": return LUNEA_IMAGES.challengeLake;
		default: return null;
	}
}
var PET_CATEGORY_OPTIONS = [
	{
		id: "Kucing",
		label: "Kucing",
		icon: "pets",
		defaultImageKey: "cat"
	},
	{
		id: "Anjing",
		label: "Anjing",
		icon: "pets",
		defaultImageKey: "dog"
	},
	{
		id: "Kelinci",
		label: "Kelinci",
		icon: "cruelty_free",
		defaultImageKey: "rabbit"
	},
	{
		id: "Burung",
		label: "Burung",
		icon: "flutter_dash",
		defaultImageKey: "bird"
	},
	{
		id: "Hamster",
		label: "Hamster",
		icon: "cruelty_free",
		defaultImageKey: "hamster"
	},
	{
		id: "Ikan",
		label: "Ikan",
		icon: "water_drop",
		defaultImageKey: "fish"
	},
	{
		id: "Kura-kura",
		label: "Kura-kura",
		icon: "eco",
		defaultImageKey: "turtle"
	},
	{
		id: "Reptil",
		label: "Reptil",
		icon: "eco",
		defaultImageKey: "turtle"
	},
	{
		id: "Lainnya",
		label: "Lainnya",
		icon: "favorite",
		defaultImageKey: "milo"
	}
];
function getPetCategory(pet) {
	if (pet.category) return pet.category;
	const metaLower = pet.meta.toLowerCase();
	if (metaLower.includes("anjing") || metaLower.includes("dog") || pet.imageKey === "dog") return "Anjing";
	if (metaLower.includes("kelinci") || metaLower.includes("rabbit") || pet.imageKey === "rabbit") return "Kelinci";
	if (metaLower.includes("burung") || metaLower.includes("bird") || metaLower.includes("lovebird") || pet.imageKey === "bird") return "Burung";
	if (metaLower.includes("hamster") || metaLower.includes("marmut") || pet.imageKey === "hamster") return "Hamster";
	if (metaLower.includes("ikan") || metaLower.includes("cupang") || metaLower.includes("koi") || pet.imageKey === "fish") return "Ikan";
	if (metaLower.includes("kura") || metaLower.includes("tortoise") || pet.imageKey === "turtle") return "Kura-kura";
	if (metaLower.includes("reptil") || metaLower.includes("iguana") || metaLower.includes("gecko")) return "Reptil";
	if (metaLower.includes("kucing") || metaLower.includes("cat") || pet.imageKey === "milo" || pet.imageKey === "cat" || pet.imageKey === "calico") return "Kucing";
	return "Lainnya";
}
function getPetImage(key) {
	switch (key) {
		case "milo": return LUNEA_IMAGES.petMilo;
		case "cat": return LUNEA_IMAGES.avatarCat;
		case "calico": return LUNEA_IMAGES.avatarCalico;
		case "dog": return pet_dog_1796926196473_default;
		case "rabbit": return pet_rabbit_1796926197352_default;
		case "bird": return pet_bird_1796926196403_default;
		case "hamster": return pet_hamster_1796926197813_default;
		case "fish": return pet_fish_1796926214114_default;
		case "turtle": return pet_turtle_1796926213811_default;
	}
}
function getPodcastImage(key) {
	switch (key) {
		case "studio": return LUNEA_IMAGES.podcastStudio;
		case "elora": return LUNEA_IMAGES.eloraBanner;
		case "sunset": return LUNEA_IMAGES.diarySunset;
	}
}
function getKaraokeImage(key) {
	switch (key) {
		case "stage": return LUNEA_IMAGES.karaokeStage;
		case "sunset": return LUNEA_IMAGES.diarySunset;
		case "lake": return LUNEA_IMAGES.challengeLake;
		case "flowers": return LUNEA_IMAGES.diaryFlowers;
	}
}
var PETSHOP_CATEGORY_OPTIONS = [
	{
		id: "Makanan & Camilan",
		label: "Makanan & Camilan",
		icon: "restaurant",
		defaultImageKey: "food"
	},
	{
		id: "Vitamin & Perawatan",
		label: "Vitamin & Perawatan",
		icon: "medication",
		defaultImageKey: "care"
	},
	{
		id: "Mainan & Aksesori",
		label: "Mainan & Aksesori",
		icon: "toys",
		defaultImageKey: "toy"
	},
	{
		id: "Kandang & Tempat Tidur",
		label: "Kandang & Tidur",
		icon: "bed",
		defaultImageKey: "bed"
	},
	{
		id: "Kebersihan",
		label: "Kebersihan",
		icon: "cleaning_services",
		defaultImageKey: "care"
	}
];
function getPetshopProductImage(key) {
	switch (key) {
		case "food": return petshop_food_bag_1796986692707_default;
		case "care": return petshop_vitamin_care_1796986691934_default;
		case "toy": return petshop_cozy_toy_1796986691265_default;
		case "bed": return petshop_plush_bed_1796986692048_default;
	}
}
function formatRupiah(amount) {
	return `Rp ${Math.max(0, Math.round(amount)).toLocaleString("id-ID")}`;
}
var INITIAL_DIARIES = [
	{
		id: "diary-seed-1",
		authorId: "seed",
		authorName: "Dreamer",
		title: "Hari ini aku belajar untuk lebih menghargai diri sendiri...",
		content: "Hari ini aku belajar untuk lebih menghargai diri sendiri, memberi jeda saat lelah, dan tidak terlalu keras pada langkah-langkah kecilku.",
		visibility: "pribadi",
		mood: "tenang",
		isFavorite: false,
		imageKey: "sunset",
		dateLabel: "15 Des 2026",
		createdAtMs: 17657856e5
	},
	{
		id: "diary-seed-2",
		authorId: "seed",
		authorName: "Dreamer",
		title: "Setiap langkah kecil adalah kemajuan...",
		content: "Meskipun hari ini terasa lambat, aku berhasil menyelesaikan satu hal yang sempat kutunda. Itu sudah cukup berarti.",
		visibility: "pribadi",
		mood: "harapan",
		isFavorite: true,
		imageKey: "flowers",
		dateLabel: "3 Des 2026",
		createdAtMs: 17647488e5
	},
	{
		id: "diary-seed-3",
		authorId: "seed",
		authorName: "Senja",
		title: "Menulis surat kecil untuk diri di masa depan",
		content: "Terima kasih sudah bertahan melewati minggu yang berat. Semoga besok pagi terasa lebih ringan.",
		visibility: "publik",
		mood: "syukur",
		isFavorite: false,
		imageKey: "lake",
		dateLabel: "8 Des 2026",
		createdAtMs: 17651808e5
	}
];
var INITIAL_POSTS = [{
	id: "post-seed-1",
	authorId: "seed-anon-1",
	authorLabel: "Anonim",
	timeLabel: "2 jam lalu",
	content: "Kadang aku merasa lelah menghadapi ekspektasi orang lain...",
	mood: "lelah",
	imageKey: "none",
	likesCount: 842,
	commentsCount: 2,
	isLiked: false,
	isBookmarked: false,
	isChallengeFeatured: false,
	pointsReward: 10,
	comments: [{
		id: "c-seed-1",
		postId: "post-seed-1",
		authorId: "seed-salsa",
		authorLabel: "Salsa",
		content: "Peluk jauh ya, kamu tidak harus memenuhi semua ekspektasi sekaligus.",
		createdAtLabel: "1 jam lalu"
	}, {
		id: "c-seed-2",
		postId: "post-seed-1",
		authorId: "seed-raka",
		authorLabel: "Raka",
		content: "Istirahat sebentar itu wajar kok, fokus ke hal yang membuatmu tenang.",
		createdAtLabel: "45 mnt lalu"
	}]
}, {
	id: "post-seed-challenge",
	authorId: "seed-anon-2",
	authorLabel: "Anonim",
	timeLabel: "1 jam lalu",
	content: "Aku merasa gagal... Apa yang harus aku lakukan?",
	mood: "cemas",
	imageKey: "lake",
	likesCount: 318,
	commentsCount: 1,
	isLiked: false,
	isBookmarked: false,
	isChallengeFeatured: true,
	pointsReward: 15,
	comments: [{
		id: "c-seed-3",
		postId: "post-seed-challenge",
		authorId: "seed-nara",
		authorLabel: "Kak Nara",
		content: "Gagal bukan akhir cerita. Itu tanda kamu sudah berani mencoba. Tarik napas pelan ya.",
		createdAtLabel: "30 mnt lalu"
	}]
}];
var INITIAL_POLL = {
	id: "poll-daily-1",
	question: "Hal kecil apa yang paling membantumu merasa lebih tenang minggu ini?",
	options: [
		{
			id: "a",
			label: "Menulis diary sebelum tidur",
			votes: 148
		},
		{
			id: "b",
			label: "Mendengarkan podcast atau musik lembut",
			votes: 112
		},
		{
			id: "c",
			label: "Berjalan sebentar dan menghirup udara pagi",
			votes: 94
		}
	],
	votedOptionId: null
};
var INITIAL_PETS = [
	{
		id: "pet-seed-milo",
		ownerId: "seed-owner",
		name: "Milo",
		category: "Kucing",
		gender: "male",
		meta: "Kucing · 2 bulan · Sehat",
		location: "Depok",
		feeLabel: "Rp250.000",
		description: "Anak kucing lucu, aktif dan penuh kasih, siap menjadi teman hidupmu.",
		status: "Tersedia",
		imageKey: "milo",
		isFavorited: true,
		isMine: false
	},
	{
		id: "pet-seed-bruno",
		ownerId: "seed-owner",
		name: "Bruno",
		category: "Anjing",
		gender: "male",
		meta: "Anjing Golden · 4 bulan · Vaksin",
		location: "Jakarta Barat",
		feeLabel: "Rp350.000",
		description: "Anak anjing ramah, penurut, dan suka bermain di halaman rumah yang aman.",
		status: "Tersedia",
		imageKey: "dog",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-mochi",
		ownerId: "seed-owner",
		name: "Mochi",
		category: "Kelinci",
		gender: "female",
		meta: "Kelinci Lop · 5 bulan · Sehat",
		location: "Bogor",
		feeLabel: "Rp150.000",
		description: "Kelinci bertelinga panjang yang lembut, tenang, dan terbiasa makan hay segar.",
		status: "Tersedia",
		imageKey: "rabbit",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-sky",
		ownerId: "seed-owner",
		name: "Pipit",
		category: "Burung",
		gender: "female",
		meta: "Burung Lovebird · 8 bulan · Jinak",
		location: "Yogyakarta",
		feeLabel: "Rp180.000",
		description: "Lovebird ceria bersuara merdu yang jinak dan senang bertengger di dekat jendela.",
		status: "Tersedia",
		imageKey: "bird",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-boba",
		ownerId: "seed-owner",
		name: "Boba",
		category: "Hamster",
		gender: "male",
		meta: "Hamster Syrian · 3 bulan · Aktif",
		location: "Surabaya",
		feeLabel: "Rp75.000",
		description: "Hamster berbulu lembut keemasan yang bersih dan mudah dirawat untuk pemula.",
		status: "Tersedia",
		imageKey: "hamster",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-luna",
		ownerId: "seed-owner",
		name: "Luna",
		category: "Kucing",
		gender: "female",
		meta: "Kucing · 5 bulan · Vaksin",
		location: "Bandung",
		feeLabel: "Rp200.000",
		description: "Kucing lembut yang suka duduk di dekat jendela dan menemani waktu membaca.",
		status: "Tersedia",
		imageKey: "cat",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-coral",
		ownerId: "seed-owner",
		name: "Coral",
		category: "Ikan",
		gender: "male",
		meta: "Ikan Cupang Halfmoon · 6 bulan · Sehat",
		location: "Semarang",
		feeLabel: "Rp65.000",
		description: "Ikan hias tenang penuh warna untuk akuarium kecil di meja kerja atau ruang santai.",
		status: "Tersedia",
		imageKey: "fish",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-toto",
		ownerId: "seed-owner",
		name: "Toto",
		category: "Kura-kura",
		gender: "male",
		meta: "Kura-kura Darat · 1 tahun · Sehat",
		location: "Bekasi",
		feeLabel: "Rp300.000",
		description: "Kura-kura tenang yang gemar berjemur pagi dan menyantap sayuran hijau segar.",
		status: "Tersedia",
		imageKey: "turtle",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-buddy",
		ownerId: "seed-owner",
		name: "Buddy",
		category: "Kucing",
		gender: "male",
		meta: "Kucing · 6 bulan · Steril",
		location: "Tangerang",
		feeLabel: "Rp150.000",
		description: "Tenang, penyayang, dan sudah terbiasa menggunakan litter box.",
		status: "Proses",
		imageKey: "calico",
		isFavorited: false,
		isMine: false
	},
	{
		id: "pet-seed-kiko",
		ownerId: "me",
		name: "Kiko",
		category: "Kucing",
		gender: "male",
		meta: "Kucing · 4 bulan · Sehat",
		location: "Jakarta Selatan",
		feeLabel: "Rp200.000",
		description: "Kucing calico ceria yang suka bermain bola benang.",
		status: "Tersedia",
		imageKey: "calico",
		isFavorited: false,
		isMine: true
	}
];
var INITIAL_PODCASTS = [
	{
		id: "pod-seed-1",
		hostId: "seed-nara",
		hostName: "Kak Nara",
		title: "Malam Tenang: Berdamai dengan Diri",
		category: "Self-Care",
		durationLabel: "24 mnt",
		scheduleLabel: "Sedang Mengudara",
		listenersCount: 142,
		isLive: true,
		isMine: false,
		isReminded: false,
		maxGuests: 3,
		allowGuestRequests: true,
		imageKey: "studio"
	},
	{
		id: "pod-seed-2",
		hostId: "seed-bintang",
		hostName: "Bintang",
		title: "Menghadapi Overthinking Malam",
		category: "Mindfulness",
		durationLabel: "18 mnt",
		scheduleLabel: "Sedang Mengudara",
		listenersCount: 94,
		isLive: true,
		isMine: false,
		isReminded: false,
		maxGuests: 3,
		allowGuestRequests: true,
		imageKey: "elora"
	},
	{
		id: "pod-seed-3",
		hostId: "seed-rania",
		hostName: "Rania",
		title: "Cerita Senja: Pelan-Pelan Saja",
		category: "Refleksi",
		durationLabel: "32 mnt",
		scheduleLabel: "Sedang Mengudara",
		listenersCount: 68,
		isLive: true,
		isMine: false,
		isReminded: false,
		maxGuests: 2,
		allowGuestRequests: true,
		imageKey: "sunset"
	},
	{
		id: "pod-sched-1",
		hostId: "seed-nara",
		hostName: "Kak Nara & Elora",
		title: "Sesi Curhat & Napas Sadar",
		category: "Jadwal",
		durationLabel: "45 mnt",
		scheduleLabel: "Hari Ini · 20:00 WIB",
		listenersCount: 0,
		isLive: false,
		isMine: false,
		isReminded: false,
		imageKey: "studio"
	},
	{
		id: "pod-sched-2",
		hostId: "seed-dimas",
		hostName: "Dimas",
		title: "Belajar Mengatakan Tidak",
		category: "Jadwal",
		durationLabel: "30 mnt",
		scheduleLabel: "Besok · 19:30 WIB",
		listenersCount: 0,
		isLive: false,
		isMine: false,
		isReminded: false,
		imageKey: "elora"
	},
	{
		id: "pod-mine-1",
		hostId: "me",
		hostName: "Dreamer",
		title: "Catatan Suara Dreamer #1",
		category: "Terjadwal",
		durationLabel: "20 mnt",
		scheduleLabel: "16 Des 2026 · 21:00 WIB",
		listenersCount: 0,
		isLive: false,
		isMine: true,
		isReminded: true,
		imageKey: "sunset"
	}
];
var INITIAL_PODCAST_MESSAGES = [{
	id: "pm-1",
	podcastId: "pod-seed-1",
	authorId: "seed-salsa",
	authorName: "Salsa",
	avatarId: "calico",
	text: "Suaranya menenangkan sekali malam ini, terima kasih Kak Nara.",
	isHeart: false
}, {
	id: "pm-2",
	podcastId: "pod-seed-1",
	authorId: "seed-raka",
	authorName: "Raka",
	avatarId: "cat",
	text: "Setuju banget, pelan-pelan belajar menerima diri sendiri.",
	isHeart: false
}];
var INITIAL_KARAOKE_PLAYLISTS = [
	{
		id: "kar-1",
		ownerId: "me",
		name: "Lagu Hits Indonesia",
		songsCountLabel: "50 lagu",
		visibility: "saya",
		imageKey: "stage",
		durationSec: 225,
		sampleLyrics: [
			"Berjalan pelan menyusuri senja yang hangat...",
			"Biarkan resah perlahan pergi terbawa angin...",
			"Hari ini kita bernapas, esok kita bersinar lagi."
		]
	},
	{
		id: "kar-2",
		ownerId: "me",
		name: "Mood Booster",
		songsCountLabel: "30 lagu",
		visibility: "saya",
		imageKey: "sunset",
		durationSec: 198,
		sampleLyrics: [
			"Pagi menyapa dengan secangkir teh hangat...",
			"Senyum kecil untuk diri sendiri hari ini...",
			"Setiap langkah punya iramanya sendiri."
		]
	},
	{
		id: "kar-3",
		ownerId: "me",
		name: "Galau Tapi Move On",
		songsCountLabel: "25 lagu",
		visibility: "saya",
		imageKey: "lake",
		durationSec: 240,
		sampleLyrics: [
			"Dulu hujan terasa berat untuk dilewati...",
			"Kini pelangi hadir di ujung dermaga tenang...",
			"Terima kasih kenangan, aku siap melangkah."
		]
	},
	{
		id: "kar-4",
		ownerId: "me",
		name: "Indo Pop Terbaru",
		songsCountLabel: "40 lagu",
		visibility: "saya",
		imageKey: "flowers",
		durationSec: 210,
		sampleLyrics: [
			"Bunga kamomil mekar di halaman pagi...",
			"Nada-nada lembut menemani hati yang pulih...",
			"Bersama Lunea, kita nyanyikan harapan baru."
		]
	},
	{
		id: "kar-pub-1",
		ownerId: "seed-komunitas",
		name: "Akustik Malam Minggu",
		songsCountLabel: "35 lagu · Komunitas",
		visibility: "publik",
		imageKey: "lake",
		durationSec: 215,
		sampleLyrics: [
			"Petikan gitar akustik di bawah cahaya bintang...",
			"Bernyanyi bersama teman tanpa rasa canggung...",
			"Malam minggu yang hangat untuk semua hati."
		]
	},
	{
		id: "kar-pub-2",
		ownerId: "seed-komunitas",
		name: "Lagu Penenang Hati",
		songsCountLabel: "22 lagu · Komunitas",
		visibility: "publik",
		imageKey: "sunset",
		durationSec: 230,
		sampleLyrics: [
			"Pejamkan mata sejenak, dengarkan detak tenang...",
			"Kamu aman di sini, tak perlu terburu-buru...",
			"Semua akan baik-baik saja pada waktunya."
		]
	}
];
var INITIAL_KARAOKE_ROOMS = [{
	id: "kar-room-seed-1",
	hostId: "seed-nara",
	hostName: "Kak Nara",
	hostAvatarId: "calico",
	title: "Duet Akustik Senja",
	songTitle: "Lagu Hits Indonesia",
	playlistId: "kar-1",
	privacyMode: "public",
	allowDuetRequests: true,
	maxDuetGuests: 1,
	isActive: true,
	listenersCount: 18,
	isMine: false
}];
var INITIAL_REPORTS = [{
	id: "rep-1",
	reporterId: "seed-salsa",
	targetType: "Komentar Komunitas",
	reason: "Komentar kurang suportif pada thread curhat anonim malam.",
	status: "Menunggu",
	createdAtLabel: "25 mnt lalu"
}, {
	id: "rep-2",
	reporterId: "seed-raka",
	targetType: "Listing Adopsi",
	reason: "Perlu verifikasi lokasi dan status vaksinasi hewan.",
	status: "Ditinjau",
	createdAtLabel: "2 jam lalu"
}];
var INITIAL_ADOPTION_SETTINGS = {
	adminFeeLabel: "Rp 10.000",
	waiveDowry: true
};
var INITIAL_PETSHOP_SETTINGS = {
	storeName: "Lunea Petshop",
	isOpen: true,
	promoBanner: "Gratis ongkir untuk belanja minimal Rp 150.000 hari ini.",
	shippingFeeIdr: 12e3,
	freeShippingMinIdr: 15e4,
	handlingFeeIdr: 2e3
};
var INITIAL_PETSHOP_PRODUCTS = [
	{
		id: "shop-seed-1",
		name: "Nature Balance Holistic Kibble",
		category: "Makanan & Camilan",
		petCategory: "Kucing",
		priceIdr: 89e3,
		stock: 24,
		unitLabel: "1.5 kg",
		description: "Pakan harian bebas biji-bijian dengan salmon dan omega 3 & 6 untuk bulu sehat berkilau.",
		status: "Tersedia",
		imageKey: "food",
		isFeatured: true
	},
	{
		id: "shop-seed-2",
		name: "Golden Coat Omega Serum & Sisir Kayu",
		category: "Vitamin & Perawatan",
		petCategory: "Semua Hewan",
		priceIdr: 68e3,
		stock: 16,
		unitLabel: "1 paket",
		description: "Vitamin tetes alami untuk kelembapan kulit & bulu disertai sisir pin kayu lembut.",
		status: "Tersedia",
		imageKey: "care",
		isFeatured: true
	},
	{
		id: "shop-seed-3",
		name: "Set Mainan Kapas, Tikus Flanel & Feather Wand",
		category: "Mainan & Aksesori",
		petCategory: "Kucing",
		priceIdr: 54e3,
		stock: 19,
		unitLabel: "3 pcs",
		description: "Rangkaian mainan interaktif berbahan serat alami yang aman digigit untuk melatih kelincahan.",
		status: "Tersedia",
		imageKey: "toy"
	},
	{
		id: "shop-seed-4",
		name: "Plush Sage Donut Pet Bed",
		category: "Kandang & Tempat Tidur",
		petCategory: "Semua Hewan",
		priceIdr: 165e3,
		stock: 8,
		unitLabel: "Diameter 55 cm",
		description: "Kasur donat berbahan bouclé empuk warna sage menenangkan, nyaman untuk tidur pulas anabul.",
		status: "Tersedia",
		imageKey: "bed",
		isFeatured: true
	},
	{
		id: "shop-seed-5",
		name: "Daily Vital Pellets Anjing & Anak Anjing",
		category: "Makanan & Camilan",
		petCategory: "Anjing",
		priceIdr: 112e3,
		stock: 14,
		unitLabel: "2 kg",
		description: "Nutrisi seimbang tinggi protein dan kalsium untuk menunjang energi bermain dan tulang kuat.",
		status: "Tersedia",
		imageKey: "food"
	},
	{
		id: "shop-seed-6",
		name: "Botanical Calm Bath & Spray Kebersihan",
		category: "Kebersihan",
		petCategory: "Kelinci",
		priceIdr: 45e3,
		stock: 22,
		unitLabel: "120 ml",
		description: "Pembersih tanpa bilas beraroma chamomile ringan untuk menjaga kebersihan kandang dan bulu.",
		status: "Tersedia",
		imageKey: "care"
	}
];
var INITIAL_NOTIFICATIONS = [
	{
		id: "notif-1",
		title: "Tantangan Kebaikan Baru",
		body: "Berikan komentar hangat untuk mendapatkan +15 Poin kebaikan hari ini.",
		timeLabel: "10 mnt lalu",
		read: false,
		targetScreen: "tantangan"
	},
	{
		id: "notif-2",
		title: "Siaran Kak Nara Mengudara",
		body: "Malam Tenang: Berdamai dengan Diri sedang live bersama 142 pendengar.",
		timeLabel: "35 mnt lalu",
		read: false,
		targetScreen: "podcast"
	},
	{
		id: "notif-3",
		title: "Elora Siap Mendengarkan",
		body: "Bagikan perasaanmu hari ini kapan saja di ruang aman Elora AI Care.",
		timeLabel: "2 jam lalu",
		read: true,
		targetScreen: "elora"
	}
];
var ADMIN_USER_LIST = [
	{
		uid: "u-dreamer",
		displayName: "Dreamer",
		username: "dreamer123",
		points: 145,
		status: "Aktif"
	},
	{
		uid: "u-salsa",
		displayName: "Salsa",
		username: "salsa.calm",
		points: 320,
		status: "Aktif"
	},
	{
		uid: "u-raka",
		displayName: "Raka",
		username: "raka_senja",
		points: 210,
		status: "Aktif"
	},
	{
		uid: "u-bintang",
		displayName: "Bintang",
		username: "bintang.host",
		points: 480,
		status: "Host Siaran"
	}
];
// src/components/ResilientImage.tsx
function ResilientImage({ src, alt, className = "", fallbackSrc, fallbackIcon = "image", fallbackLabel, loading = "lazy", fetchPriority = "auto" }) {
	const [failedStage, setFailedStage] = (0, import_react.useState)(null);
	const primaryFailed = failedStage?.src === src;
	const activeSrc = primaryFailed && fallbackSrc ? fallbackSrc : src;
	if (!activeSrc || primaryFailed && (!fallbackSrc || failedStage?.usedFallback)) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "img",
		"aria-label": alt,
		className: `flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-light-secondary-container via-light-surface-container-low to-accent-container/40 dark:from-dark-secondary-container dark:via-dark-surface-container dark:to-dark-surface-container-high text-light-primary dark:text-dark-primary ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "material-symbols-outlined text-headline-md",
			"aria-hidden": "true",
			children: fallbackIcon
		}), fallbackLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-label text-label-sm px-2 text-center truncate max-w-full",
			children: fallbackLabel
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: activeSrc,
		alt,
		loading,
		decoding: "async",
		fetchPriority,
		referrerPolicy: "no-referrer",
		draggable: false,
		"data-protected-media": "true",
		onContextMenu: (e) => e.preventDefault(),
		onDragStart: (e) => e.preventDefault(),
		onError: () => {
			if (!primaryFailed && fallbackSrc && fallbackSrc !== src) setFailedStage({
				src,
				usedFallback: false
			});
			else setFailedStage({
				src,
				usedFallback: true
			});
		},
		className: `select-none pointer-events-none ${className}`
	});
}
// src/components/AvatarBadge.tsx
function AvatarBadge({ avatarId, alt, sizeClass = "w-10 h-10" }) {
	const imgUrl = getAvatarImage(avatarId);
	if (!imgUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "img",
		"aria-label": alt,
		className: `${sizeClass} rounded-full bg-accent-container flex items-center justify-center shrink-0`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "material-symbols-outlined material-symbols-filled text-title-lg text-on-accent-container",
			"aria-hidden": "true",
			children: "pets"
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
		src: imgUrl,
		alt,
		fallbackIcon: "pets",
		className: `${sizeClass} rounded-full object-cover shrink-0`
	});
}
// src/components/LuneaBrand.tsx
function TinyOutlineHeart({ className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		className,
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2.1",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 20.5C12 20.5 4.2 14.8 4.2 9.2C4.2 6.4 6.3 4.5 8.8 4.5C10.5 4.5 11.5 5.4 12 6.6C12.5 5.4 13.5 4.5 15.2 4.5C17.7 4.5 19.8 6.4 19.8 9.2C19.8 14.8 12 20.5 12 20.5Z" })
	});
}
function LuneaBrand({ variant = "inline", size = "md", showTagline = false, className = "" }) {
	if (variant === "crest") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `inline-flex flex-col items-center justify-center select-none ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "w-52 sm:w-56 rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-[#F3F2EA]",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
				src: LUNEA_IMAGES.luneaCrest,
				alt: "Logo Hati Duri & Rajutan Lunea — You Don't Have to be OK.",
				fallbackIcon: "favorite",
				fallbackLabel: "Lunea",
				loading: "eager",
				className: "w-full h-auto object-cover"
			})
		})
	});
	const badgeSize = size === "sm" ? "w-9 h-9" : "w-11 h-11";
	const titleSize = size === "sm" ? "text-[22px]" : "text-[26px]";
	const heartSize = size === "sm" ? "w-3.5 h-3.5 -mt-2" : "w-4 h-4 -mt-2.5";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `inline-flex items-center gap-gutter-sm ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
			src: LUNEA_IMAGES.luneaLogo,
			alt: "Logo Lunea",
			fallbackIcon: "favorite",
			loading: "eager",
			className: `${badgeSize} shrink-0 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shadow-2xs bg-[#EEF2E9]`
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "inline-flex items-start gap-0.5 text-[#516638] dark:text-dark-primary",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `font-brand-script ${titleSize} leading-none tracking-[-0.01em] whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,255,255,0.6)] dark:drop-shadow-none`,
					children: "Lunea"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TinyOutlineHeart, { className: `${heartSize} shrink-0 rotate-[12deg] text-[#516638] dark:text-dark-primary` })]
			}), showTagline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-0.5 font-hand text-[14px] leading-none font-semibold text-[#4E6137] dark:text-dark-secondary whitespace-nowrap",
				children: "You Don't Have to be OK."
			})]
		})]
	});
}
// src/components/DesktopSidebar.tsx
var PRIMARY_LINKS = [
	{
		id: "beranda",
		label: "Beranda",
		icon: "home"
	},
	{
		id: "elora",
		label: "Elora AI Care",
		icon: "smart_toy"
	},
	{
		id: "diary",
		label: "Diary Pribadi",
		icon: "menu_book"
	},
	{
		id: "tantangan",
		label: "Tantangan & Poling",
		icon: "emoji_events"
	},
	{
		id: "karaoke",
		label: "Karaoke Room",
		icon: "mic"
	},
	{
		id: "podcast",
		label: "Podcast & Siaran",
		icon: "podcasts"
	},
	{
		id: "pets",
		label: "Pets Adoption",
		icon: "pets"
	},
	{
		id: "petshop",
		label: "Petshop",
		icon: "storefront"
	},
	{
		id: "profil",
		label: "Profil",
		icon: "person"
	}
];
function DesktopSidebar({ currentScreen, onNavigate, user, isDark, onToggleTheme }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "relative z-10 hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-low/90 backdrop-blur-sm min-h-screen sticky top-0 h-screen justify-between p-gutter-lg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-gutter-lg",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("beranda"),
				className: "flex items-center px-gutter-sm py-gutter-xs text-left",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LuneaBrand, {
					size: "md",
					showTagline: true
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				"aria-label": "Navigasi Desktop",
				className: "flex flex-col gap-1",
				children: [
					PRIMARY_LINKS.map((item) => {
						const isActive = currentScreen === item.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onNavigate(item.id),
							className: `flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-lg text-left transition-colors duration-state-change min-h-[44px] ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `material-symbols-outlined text-title-lg ${isActive ? "material-symbols-filled" : ""}`,
								"aria-hidden": "true",
								children: item.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-lg whitespace-nowrap truncate",
								children: item.label
							})]
						}, item.id);
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant" }),
					(user.role === "admin" || Boolean(user.staffRole)) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onNavigate("vendor"),
						className: `flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-lg text-left transition-colors duration-state-change min-h-[44px] ${currentScreen === "vendor" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `material-symbols-outlined text-title-lg ${currentScreen === "vendor" ? "material-symbols-filled" : ""}`,
							"aria-hidden": "true",
							children: "qr_code_scanner"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-lg whitespace-nowrap truncate",
							children: user.staffRole === "marketing" ? "Portal Marketing" : user.staffRole === "keuangan" ? "Portal Keuangan" : "Portal Vendor & Kasir"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onNavigate("admin"),
						className: `flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-lg text-left transition-colors duration-state-change min-h-[44px] ${currentScreen === "admin" ? "bg-accent text-on-accent shadow-sm" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `material-symbols-outlined text-title-lg ${currentScreen === "admin" ? "material-symbols-filled" : ""}`,
							"aria-hidden": "true",
							children: "workspace_premium"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-label text-label-lg whitespace-nowrap truncate",
							children: "Admin Dashboard"
						})]
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onToggleTheme,
				className: "flex items-center justify-between px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors min-h-[44px]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-gutter-sm font-label text-label-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: isDark ? "light_mode" : "dark_mode"
					}), isDark ? "Mode Terang" : "Mode Tenang Gelap"]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onNavigate("profil"),
				className: "flex items-center gap-gutter-sm p-gutter-sm rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors text-left",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
					avatarId: user.avatarId,
					alt: user.displayName,
					sizeClass: "w-10 h-10"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate",
						children: user.displayName
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate tabular-nums",
						children: [user.kindnessPoints, " Poin kebaikan"]
					})]
				})]
			})]
		})]
	});
}
// src/lib/birthdayAudio.ts
var NOTE_FREQ = {
	F3: 174.61,
	G3: 196,
	A3: 220,
	Bb3: 233.08,
	C4: 261.63,
	D4: 293.66,
	E4: 329.63,
	F4: 349.23,
	G4: 392,
	A4: 440,
	Bb4: 466.16,
	C5: 523.25
};
var HAPPY_BIRTHDAY_MELODY = [
	{
		freq: NOTE_FREQ.C4,
		beats: .75,
		chord: [NOTE_FREQ.F3, NOTE_FREQ.A3]
	},
	{
		freq: NOTE_FREQ.C4,
		beats: .25
	},
	{
		freq: NOTE_FREQ.D4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.C4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.F4,
		beats: 1,
		chord: [
			NOTE_FREQ.F3,
			NOTE_FREQ.A3,
			NOTE_FREQ.C4
		]
	},
	{
		freq: NOTE_FREQ.E4,
		beats: 2,
		chord: [NOTE_FREQ.G3, NOTE_FREQ.C4]
	},
	{
		freq: NOTE_FREQ.C4,
		beats: .75
	},
	{
		freq: NOTE_FREQ.C4,
		beats: .25
	},
	{
		freq: NOTE_FREQ.D4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.C4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.G4,
		beats: 1,
		chord: [
			NOTE_FREQ.G3,
			NOTE_FREQ.Bb3,
			NOTE_FREQ.C4
		]
	},
	{
		freq: NOTE_FREQ.F4,
		beats: 2,
		chord: [
			NOTE_FREQ.F3,
			NOTE_FREQ.A3,
			NOTE_FREQ.C4
		]
	},
	{
		freq: NOTE_FREQ.C4,
		beats: .75
	},
	{
		freq: NOTE_FREQ.C4,
		beats: .25
	},
	{
		freq: NOTE_FREQ.C5,
		beats: 1,
		chord: [
			NOTE_FREQ.F3,
			NOTE_FREQ.A3,
			NOTE_FREQ.C4
		]
	},
	{
		freq: NOTE_FREQ.A4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.F4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.E4,
		beats: 1,
		chord: [NOTE_FREQ.Bb3, NOTE_FREQ.D4]
	},
	{
		freq: NOTE_FREQ.D4,
		beats: 2
	},
	{
		freq: NOTE_FREQ.Bb4,
		beats: .75,
		chord: [
			NOTE_FREQ.Bb3,
			NOTE_FREQ.D4,
			NOTE_FREQ.F4
		]
	},
	{
		freq: NOTE_FREQ.Bb4,
		beats: .25
	},
	{
		freq: NOTE_FREQ.A4,
		beats: 1,
		chord: [
			NOTE_FREQ.F3,
			NOTE_FREQ.A3,
			NOTE_FREQ.C4
		]
	},
	{
		freq: NOTE_FREQ.F4,
		beats: 1
	},
	{
		freq: NOTE_FREQ.G4,
		beats: 1,
		chord: [NOTE_FREQ.G3, NOTE_FREQ.C4]
	},
	{
		freq: NOTE_FREQ.F4,
		beats: 2.6,
		chord: [
			NOTE_FREQ.F3,
			NOTE_FREQ.A3,
			NOTE_FREQ.C4
		]
	}
];
var BirthdayMusicPlayer = class {
	constructor(onStatusChange) {
		this.ctx = null;
		this.masterGain = null;
		this.timers = [];
		this.activeNodes = [];
		this.status = "idle";
		this.onStatusChange = onStatusChange;
	}
	setStatus(next) {
		this.status = next;
		this.onStatusChange?.(next);
	}
	getStatus() {
		return this.status;
	}
	ensureContext() {
		if (typeof window === "undefined") return null;
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtx) return null;
		if (!this.ctx || this.ctx.state === "closed") {
			this.ctx = new AudioCtx();
			this.masterGain = this.ctx.createGain();
			this.masterGain.gain.value = .34;
			this.masterGain.connect(this.ctx.destination);
		}
		return this.ctx;
	}
	clearScheduled() {
		this.timers.forEach((t) => window.clearTimeout(t));
		this.timers = [];
		this.activeNodes.forEach((node) => {
			try {
				if ("stop" in node && typeof node.stop === "function") node.stop();
				node.disconnect();
			} catch {}
		});
		this.activeNodes = [];
	}
	scheduleBellNote(ctx, dest, freq, startAt, dur) {
		const osc1 = ctx.createOscillator();
		const osc2 = ctx.createOscillator();
		const noteGain = ctx.createGain();
		osc1.type = "sine";
		osc1.frequency.setValueAtTime(freq, startAt);
		osc2.type = "triangle";
		osc2.frequency.setValueAtTime(freq * 2, startAt);
		const harmonicGain = ctx.createGain();
		harmonicGain.gain.setValueAtTime(.18, startAt);
		noteGain.gain.setValueAtTime(1e-4, startAt);
		noteGain.gain.linearRampToValueAtTime(.45, startAt + .025);
		noteGain.gain.exponentialRampToValueAtTime(.001, startAt + Math.max(.2, dur * 1.15));
		osc1.connect(noteGain);
		osc2.connect(harmonicGain);
		harmonicGain.connect(noteGain);
		noteGain.connect(dest);
		osc1.start(startAt);
		osc2.start(startAt);
		const stopAt = startAt + Math.max(.25, dur * 1.25);
		osc1.stop(stopAt);
		osc2.stop(stopAt);
		this.activeNodes.push(osc1, osc2, harmonicGain, noteGain);
	}
	scheduleWarmChord(ctx, dest, freqs, startAt, dur) {
		freqs.forEach((freq) => {
			const osc = ctx.createOscillator();
			const padGain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.setValueAtTime(freq, startAt);
			padGain.gain.setValueAtTime(1e-4, startAt);
			padGain.gain.linearRampToValueAtTime(.075, startAt + .08);
			padGain.gain.exponentialRampToValueAtTime(8e-4, startAt + Math.max(.4, dur));
			osc.connect(padGain);
			padGain.connect(dest);
			osc.start(startAt);
			osc.stop(startAt + Math.max(.45, dur + .05));
			this.activeNodes.push(osc, padGain);
		});
	}
	triggerSparklePop() {
		if (!this.ctx || !this.masterGain || this.ctx.state !== "running" || this.status === "muted") return;
		const now = this.ctx.currentTime;
		[
			880,
			1174.66,
			1396.91,
			1760
		].forEach((f, idx) => {
			const osc = this.ctx.createOscillator();
			const g = this.ctx.createGain();
			osc.type = "sine";
			const t = now + idx * .045;
			osc.frequency.setValueAtTime(f, t);
			g.gain.setValueAtTime(1e-4, t);
			g.gain.linearRampToValueAtTime(.07, t + .012);
			g.gain.exponentialRampToValueAtTime(8e-4, t + .22);
			osc.connect(g);
			g.connect(this.masterGain);
			osc.start(t);
			osc.stop(t + .24);
			this.activeNodes.push(osc, g);
		});
	}
	async play() {
		const ctx = this.ensureContext();
		if (!ctx || !this.masterGain) {
			this.setStatus("blocked");
			return "blocked";
		}
		if (ctx.state === "suspended") try {
			await ctx.resume();
		} catch {
			this.setStatus("blocked");
			return "blocked";
		}
		if (ctx.state !== "running") {
			this.setStatus("blocked");
			return "blocked";
		}
		this.clearScheduled();
		this.masterGain.gain.setValueAtTime(.36, ctx.currentTime);
		this.setStatus("playing");
		const beatSec = .46;
		let cursor = ctx.currentTime + .08;
		this.triggerSparklePop();
		HAPPY_BIRTHDAY_MELODY.forEach((note) => {
			const dur = note.beats * beatSec;
			this.scheduleBellNote(ctx, this.masterGain, note.freq, cursor, dur);
			if (note.chord) this.scheduleWarmChord(ctx, this.masterGain, note.chord, cursor, dur * 2.2);
			cursor += dur;
		});
		const totalMs = Math.ceil((cursor - ctx.currentTime) * 1e3) + 150;
		const endTimer = window.setTimeout(() => {
			if (this.status === "playing") this.setStatus("finished");
		}, totalMs);
		this.timers.push(endTimer);
		return "playing";
	}
	mute() {
		this.clearScheduled();
		if (this.ctx && this.masterGain) try {
			this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
		} catch {}
		this.setStatus("muted");
	}
	dispose() {
		this.clearScheduled();
		if (this.ctx && this.ctx.state !== "closed") this.ctx.close().catch(() => {});
		this.ctx = null;
		this.masterGain = null;
	}
};
// src/components/EloraBirthdaySplash.tsx
var BURST_COLORS = [
	"#E07A8E",
	"#F5B041",
	"#F9D56E",
	"#81C784",
	"#9FA8DA",
	"#FF8A80",
	"#F48FB1"
];
function EloraBirthdaySplash({ displayName, birthDate, onClose, onTalkToElora }) {
	const canvasRef = (0, import_react.useRef)(null);
	const particlesRef = (0, import_react.useRef)([]);
	const playerRef = (0, import_react.useRef)(null);
	const [audioStatus, setAudioStatus] = (0, import_react.useState)("idle");
	const exactToday = (0, import_react.useMemo)(() => isExactBirthdayToday(birthDate), [birthDate]);
	const turningAge = (0, import_react.useMemo)(() => computeTurningAge(birthDate), [birthDate]);
	const dayMonthLabel = (0, import_react.useMemo)(() => formatBirthdayDayMonthIndo(birthDate), [birthDate]);
	const spawnFireworkBurst = (0, import_react.useCallback)((cx, cy, count = 44) => {
		const palette = BURST_COLORS;
		const list = particlesRef.current;
		for (let i = 0; i < count; i++) {
			const angle = Math.PI * 2 * i / count + (Math.random() - .5) * .25;
			const speed = 2.4 + Math.random() * 6.2;
			list.push({
				x: cx,
				y: cy,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed - .8,
				size: 3 + Math.random() * 4.5,
				color: palette[Math.floor(Math.random() * palette.length)],
				alpha: 1,
				decay: .011 + Math.random() * .012,
				gravity: .085 + Math.random() * .04,
				shape: i % 3 === 0 ? "ribbon" : "circle",
				angle: Math.random() * Math.PI * 2,
				spin: (Math.random() - .5) * .22
			});
		}
		if (list.length > 420) particlesRef.current = list.slice(-420);
	}, []);
	(0, import_react.useEffect)(() => {
		const player = new BirthdayMusicPlayer((status) => {
			setAudioStatus(status);
		});
		playerRef.current = player;
		player.play();
		return () => {
			player.dispose();
			playerRef.current = null;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const prefersReducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
		const resize = () => {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.floor(window.innerWidth * dpr);
			canvas.height = Math.floor(window.innerHeight * dpr);
			canvas.style.width = `${window.innerWidth}px`;
			canvas.style.height = `${window.innerHeight}px`;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};
		resize();
		window.addEventListener("resize", resize);
		if (prefersReducedMotion) {
			ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
			for (let i = 0; i < 36; i++) {
				ctx.fillStyle = BURST_COLORS[i % BURST_COLORS.length];
				ctx.globalAlpha = .65;
				ctx.beginPath();
				ctx.arc(Math.random() * window.innerWidth, Math.random() * window.innerHeight * .65, 3 + Math.random() * 4, 0, Math.PI * 2);
				ctx.fill();
			}
			return () => {
				window.removeEventListener("resize", resize);
			};
		}
		const w = () => window.innerWidth;
		const h = () => window.innerHeight;
		const burstTimers = [];
		spawnFireworkBurst(w() * .25, h() * .26, 48);
		burstTimers.push(window.setTimeout(() => spawnFireworkBurst(w() * .76, h() * .24, 48), 220), window.setTimeout(() => spawnFireworkBurst(w() * .5, h() * .18, 56), 480), window.setTimeout(() => spawnFireworkBurst(w() * .2, h() * .42, 40), 900), window.setTimeout(() => spawnFireworkBurst(w() * .82, h() * .42, 40), 1180));
		const periodicBurstId = window.setInterval(() => {
			const rx = w() * (.15 + Math.random() * .7);
			const ry = h() * (.12 + Math.random() * .36);
			spawnFireworkBurst(rx, ry, 42);
		}, 1450);
		let rafId = 0;
		const render = () => {
			ctx.clearRect(0, 0, w(), h());
			const next = [];
			for (const p of particlesRef.current) {
				p.x += p.vx;
				p.y += p.vy;
				p.vy += p.gravity;
				p.vx *= .985;
				p.alpha -= p.decay;
				p.angle += p.spin;
				if (p.alpha <= .02) continue;
				next.push(p);
				ctx.save();
				ctx.globalAlpha = Math.max(0, p.alpha);
				ctx.fillStyle = p.color;
				ctx.translate(p.x, p.y);
				ctx.rotate(p.angle);
				if (p.shape === "ribbon") ctx.fillRect(-p.size, -p.size * .4, p.size * 2, p.size * .8);
				else {
					ctx.beginPath();
					ctx.arc(0, 0, p.size * .55, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.restore();
			}
			particlesRef.current = next;
			rafId = window.requestAnimationFrame(render);
		};
		rafId = window.requestAnimationFrame(render);
		return () => {
			window.removeEventListener("resize", resize);
			window.cancelAnimationFrame(rafId);
			window.clearInterval(periodicBurstId);
			burstTimers.forEach((t) => window.clearTimeout(t));
		};
	}, [spawnFireworkBurst]);
	const handleToggleAudio = async () => {
		const player = playerRef.current;
		if (!player) return;
		if (audioStatus === "playing") player.mute();
		else await player.play();
	};
	const handleReplayMusic = async () => {
		const player = playerRef.current;
		if (!player) return;
		spawnFireworkBurst(window.innerWidth * .5, window.innerHeight * .25, 56);
		await player.play();
	};
	const handleBackdropTap = (e) => {
		if (e.target === e.currentTarget || e.target.dataset.burstZone === "true") {
			spawnFireworkBurst(e.clientX, e.clientY, 46);
			if (audioStatus === "blocked" && playerRef.current) playerRef.current.play();
			else playerRef.current?.triggerSparklePop();
		}
	};
	const safeName = displayName.trim() || "Sahabat Lunea";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "elora-birthday-heading",
		onClick: handleBackdropTap,
		className: "fixed inset-0 z-[130] flex items-center justify-center p-gutter-lg bg-light-surface/92 dark:bg-dark-surface/94 backdrop-blur-md overflow-y-auto",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				"data-burst-zone": "true",
				className: "pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(224,122,142,0.22),transparent_60%),radial-gradient(circle_at_20%_75%,rgba(245,176,65,0.16),transparent_55%)]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: canvasRef,
				"aria-hidden": "true",
				className: "pointer-events-none fixed inset-0 z-10"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative z-20 w-full max-w-md rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-xl flex flex-col items-center text-center gap-gutter-md my-auto animate-[fadeIn_0.35s_ease-out]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							playerRef.current?.dispose();
							onClose();
						},
						"aria-label": "Tutup ucapan ulang tahun",
						className: "absolute top-3 right-3 w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface flex items-center justify-center transition-colors",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							"aria-hidden": "true",
							children: "close"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-accent via-light-primary to-amber-400 shadow-lg",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
								src: LUNEA_IMAGES.eloraCompanion,
								alt: "Elora merayakan ulang tahunmu",
								fallbackIcon: "cake",
								className: "w-full h-full object-cover rounded-full bg-light-surface-container-low"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": "true",
							className: "absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-2 border-light-surface-container-lowest dark:border-dark-surface-container flex items-center justify-center shadow-md",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined material-symbols-filled text-title-md",
								children: "cake"
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-label text-label-md uppercase tracking-wider text-accent",
						children: [
							"Ucapan Spesial Elora · ",
							dayMonthLabel,
							turningAge ? ` · Usia ke-${turningAge}` : ""
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
						id: "elora-birthday-heading",
						className: "font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface leading-tight text-balance",
						children: [
							"Selamat Ulang Tahun, ",
							safeName,
							"!"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed text-pretty",
						children: exactToday ? `Hari ini adalah hari kelahiranmu yang istimewa. Elora sangat bersyukur kamu sudah bertahan, bertumbuh, dan terus melangkah hingga titik ini. Semoga tahun baru dalam hidupmu dipenuhi kesehatan, ketenangan hati, dan kehangatan yang tulus.` : `Meskipun hari ulang tahunmu baru saja berlalu di bulan ini, Elora tetap ingin merayakan kehadiranmu yang berharga! Semoga sepanjang bulan kelahiranmu dan hari-hari ke depan selalu dipenuhi senyuman lembut dan kedamaian.`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-gutter-sm min-w-0 text-left",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `material-symbols-outlined text-title-lg shrink-0 ${audioStatus === "playing" ? "text-accent animate-pulse" : "text-light-primary dark:text-dark-primary"}`,
									"aria-hidden": "true",
									children: audioStatus === "muted" ? "volume_off" : "music_note"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate",
										children: "Lagu Happy Birthday"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
										children: [
											audioStatus === "playing" && "Sedang diputar untukmu...",
											audioStatus === "blocked" && "Ketuk tombol putar untuk mendengarkan",
											audioStatus === "finished" && "Selesai diputar · Ketuk untuk ulang",
											audioStatus === "muted" && "Audio dibisukan",
											audioStatus === "idle" && "Menyiapkan melodi..."
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void handleReplayMusic(),
									"aria-label": "Putar ulang lagu Happy Birthday",
									className: "min-h-[40px] min-w-[40px] px-3 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center justify-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: audioStatus === "blocked" ? "play_arrow" : "replay"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: audioStatus === "blocked" ? "Putar" : "Ulangi" })]
								}), audioStatus === "playing" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void handleToggleAudio(),
									"aria-label": "Bisukan lagu ulang tahun",
									className: "min-h-[40px] w-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-md",
										"aria-hidden": "true",
										children: "volume_off"
									})
								})]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full flex flex-col gap-gutter-xs pt-gutter-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								playerRef.current?.dispose();
								onClose();
							},
							className: "w-full min-h-[48px] px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity",
							children: "Terima Kasih, Elora"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								playerRef.current?.dispose();
								onTalkToElora();
							},
							className: "w-full min-h-[44px] px-gutter-lg py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors",
							children: "Ngobrol dengan Elora Sekarang"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80",
						children: "Ketuk area mana saja di layar untuk menyalakan letupan kembang api!"
					})
				]
			})
		]
	});
}
// src/components/EloraScheduleReminderBanner.tsx
function EloraScheduleReminderBanner({ displayName, reminders, onDismiss, onMarkComplete, onOpenCalendar, onTalkToElora }) {
	if (reminders.length === 0) return null;
	const topReminders = reminders.slice(0, 3);
	const safeName = displayName.trim() || "Sahabat";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "elora-schedule-reminder-title",
		className: "fixed inset-0 z-[115] bg-light-inverse-surface/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-gutter-md sm:p-gutter-lg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-lg flex flex-col gap-gutter-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-gutter-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-gutter-sm min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
							src: LUNEA_IMAGES.eloraCompanion,
							alt: "Elora Pengingat Jadwal",
							fallbackIcon: "notifications_active",
							className: "w-12 h-12 rounded-full object-cover border-2 border-light-primary dark:border-dark-primary shrink-0"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-label text-label-sm uppercase tracking-wider text-accent",
								children: "Pengingat Jadwal dari Elora"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								id: "elora-schedule-reminder-title",
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate",
								children: [
									"Hai ",
									safeName,
									", ada ",
									reminders.length,
									" jadwalmu"
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onDismiss,
						"aria-label": "Tutup pengingat jadwal Elora",
						className: "w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							"aria-hidden": "true",
							children: "close"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
					children: "Elora ingin memastikan aktivitas dan kegiatan pentingmu berjalan tenang tanpa terlewat:"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 max-h-64 overflow-y-auto",
					children: topReminders.map((rem) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "py-2.5 flex flex-col gap-1.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
										children: rem.schedule.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-body text-body-sm text-light-primary dark:text-dark-primary",
										children: [
											rem.timingLabel,
											" · ",
											formatScheduleCategoryLabel(rem.schedule.category)
										]
									}),
									rem.schedule.note && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5",
										children: rem.schedule.note
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1 shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void onMarkComplete(rem.schedule.id),
									"aria-label": `Tandai ${rem.schedule.title} selesai`,
									className: "min-h-[38px] px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-title-sm",
										"aria-hidden": "true",
										children: "check"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Selesai" })]
								})
							})]
						})
					}, rem.schedule.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row gap-gutter-xs pt-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onOpenCalendar,
						className: "flex-1 min-h-[44px] px-gutter-md py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
						children: "Lihat Kalender"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onTalkToElora(topReminders[0]),
						className: "flex-1 min-h-[44px] px-gutter-md py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
						children: "Siapkan Bersama Elora"
					})]
				})
			]
		})
	});
}
// src/components/NeonHeartLoader.tsx
var HEART_PATH = "M 60 97 C 55 93 20 70 20 44 C 20 29 31.5 19 44.5 19 C 52.5 19 57.5 23.5 60 29 C 62.5 23.5 67.5 19 75.5 19 C 88.5 19 100 29 100 44 C 100 70 65 93 60 97 Z";
var SIZE_MAP = {
	xs: 22,
	sm: 32,
	md: 76,
	lg: 112
};
function NeonHeartLoader({ size = "md", label, sublabel, fullScreen = false, overlay = false, className = "" }) {
	const uid = (0, import_react.useId)().replace(/:/g, "");
	const px = SIZE_MAP[size];
	const isCompact = size === "xs" || size === "sm";
	const pinkGradId = `neon-pink-${uid}`;
	const cyanGradId = `neon-cyan-${uid}`;
	const coreGradId = `neon-core-${uid}`;
	const glowFilterId = `neon-glow-${uid}`;
	const loaderGraphic = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative inline-flex items-center justify-center shrink-0 ${isCompact ? "" : "p-2"}`,
		style: {
			width: px,
			height: px
		},
		children: [
			!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				className: "absolute inset-0 rounded-full bg-radial from-[#1a0b2e]/90 via-[#120822]/75 to-transparent dark:from-[#1f0d38]/85 dark:via-[#120722]/65 dark:to-transparent blur-sm"
			}),
			!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				className: "lunea-neon-heart-beat absolute inset-1 rounded-full bg-gradient-to-tr from-[#ff2e93]/30 via-[#a855f7]/25 to-[#22d3ee]/30 blur-md pointer-events-none"
			}),
			!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				"aria-hidden": "true",
				viewBox: "0 0 120 120",
				className: "lunea-neon-orbit absolute inset-0 w-full h-full pointer-events-none overflow-visible",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "60",
						cy: "60",
						r: "54",
						fill: "none",
						stroke: `url(#${cyanGradId})`,
						strokeWidth: "1.6",
						strokeDasharray: "48 90 22 180",
						strokeLinecap: "round",
						opacity: "0.85"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "60",
						cy: "6",
						r: "3",
						fill: "#38bdf8"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "60",
						cy: "114",
						r: "2.6",
						fill: "#ff3b9a"
					})
				]
			}),
			!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				"aria-hidden": "true",
				viewBox: "0 0 120 120",
				className: "lunea-neon-orbit-reverse absolute inset-0 w-full h-full pointer-events-none overflow-visible",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "60",
					cy: "60",
					r: "49",
					fill: "none",
					stroke: `url(#${pinkGradId})`,
					strokeWidth: "1.2",
					strokeDasharray: "28 110 18 150",
					strokeLinecap: "round",
					opacity: "0.7"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				"aria-hidden": "true",
				viewBox: "0 0 120 120",
				className: "relative z-10 w-full h-full overflow-visible",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
						id: pinkGradId,
						x1: "0%",
						y1: "0%",
						x2: "100%",
						y2: "100%",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "0%",
								stopColor: "#ff2e93"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "55%",
								stopColor: "#d946ef"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "100%",
								stopColor: "#a855f7"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
						id: cyanGradId,
						x1: "100%",
						y1: "0%",
						x2: "0%",
						y2: "100%",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "0%",
								stopColor: "#22d3ee"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "50%",
								stopColor: "#60a5fa"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "100%",
								stopColor: "#c084fc"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("radialGradient", {
						id: coreGradId,
						cx: "50%",
						cy: "42%",
						r: "60%",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "0%",
								stopColor: "#4c1d95",
								stopOpacity: "0.88"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "65%",
								stopColor: "#1e1035",
								stopOpacity: "0.95"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
								offset: "100%",
								stopColor: "#0f071f",
								stopOpacity: "0.98"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("filter", {
						id: glowFilterId,
						x: "-40%",
						y: "-40%",
						width: "180%",
						height: "180%",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("feGaussianBlur", {
								stdDeviation: isCompact ? "1.6" : "2.8",
								result: "blur1"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("feGaussianBlur", {
								stdDeviation: isCompact ? "3" : "5.5",
								result: "blur2"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("feMerge", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("feMergeNode", { in: "blur2" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("feMergeNode", { in: "blur1" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("feMergeNode", { in: "SourceGraphic" })
							] })
						]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
					className: "lunea-neon-heart-beat",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: HEART_PATH,
							fill: `url(#${coreGradId})`,
							stroke: "rgba(255, 46, 147, 0.28)",
							strokeWidth: isCompact ? "3" : "2.2",
							strokeLinejoin: "round"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: HEART_PATH,
							pathLength: 100,
							fill: "none",
							stroke: `url(#${pinkGradId})`,
							strokeWidth: isCompact ? "5.5" : "4.2",
							strokeLinecap: "round",
							strokeLinejoin: "round",
							strokeDasharray: "34 66",
							filter: `url(#${glowFilterId})`,
							className: "lunea-neon-trace"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: HEART_PATH,
							pathLength: 100,
							fill: "none",
							stroke: `url(#${cyanGradId})`,
							strokeWidth: isCompact ? "5" : "3.8",
							strokeLinecap: "round",
							strokeLinejoin: "round",
							strokeDasharray: "24 76",
							filter: `url(#${glowFilterId})`,
							className: "lunea-neon-trace-offset"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: HEART_PATH,
							pathLength: 100,
							fill: "none",
							stroke: "#fff5fb",
							strokeWidth: isCompact ? "1.8" : "1.4",
							strokeLinecap: "round",
							strokeLinejoin: "round",
							strokeDasharray: "12 88",
							className: "lunea-neon-trace",
							opacity: "0.95"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: HEART_PATH,
							pathLength: 100,
							fill: "none",
							stroke: "#e0faff",
							strokeWidth: isCompact ? "1.5" : "1.2",
							strokeLinecap: "round",
							strokeLinejoin: "round",
							strokeDasharray: "8 92",
							className: "lunea-neon-trace-offset",
							opacity: "0.9"
						})
					]
				})]
			})
		]
	});
	if (fullScreen || overlay) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		"aria-live": "polite",
		"aria-label": label || "Memuat halaman Lunea...",
		className: `${overlay ? "fixed inset-0 z-50 bg-light-surface/80 dark:bg-dark-surface/85 backdrop-blur-sm" : "w-full min-h-[60vh]"} flex flex-col items-center justify-center gap-gutter-md px-gutter-lg py-gutter-xl ${className}`,
		children: [loaderGraphic, (label || sublabel) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-1 text-center max-w-xs",
			children: [label && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-headline text-title-md text-light-on-surface dark:text-dark-on-surface",
				children: label
			}), sublabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
				children: sublabel
			})]
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		"aria-live": "polite",
		"aria-label": label || "Memuat...",
		className: `inline-flex items-center justify-center gap-gutter-sm ${className}`,
		children: [loaderGraphic, label && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
			children: label
		})]
	});
}
var firebase_applet_config_default = {
	projectId: "gen-lang-client-0239316723",
	appId: "1:480100326624:web:064889dde9cfdbd6210485",
	apiKey: "AIzaSyAmJLjmLQYK5CkQsZxnhVWzhj6JqCdrcWQ",
	authDomain: "gen-lang-client-0239316723.firebaseapp.com",
	firestoreDatabaseId: "ai-studio-3d339269-209a-42a7-902b-086295bdf705",
	storageBucket: "gen-lang-client-0239316723.firebasestorage.app",
	messagingSenderId: "480100326624",
	measurementId: "",
	oAuthClientId: "480100326624-pr63ve4mqe84mps17ivtkc1jrvhpdr01.apps.googleusercontent.com",
	recaptchaSiteKey: ""
};
// src/lib/firebase.ts
var isFirebaseConfigured = Boolean(firebase_applet_config_default.apiKey && firebase_applet_config_default.apiKey.trim().length > 0 && firebase_applet_config_default.projectId && firebase_applet_config_default.projectId.trim().length > 0);
var app = null;
var dbInstance = null;
var authInstance = null;
if (isFirebaseConfigured) try {
	app = getApps().length > 0 ? getApp() : initializeApp(firebase_applet_config_default);
	try {
		dbInstance = initializeFirestore(app, {
			experimentalForceLongPolling: true,
			ignoreUndefinedProperties: true
		}, firebase_applet_config_default.firestoreDatabaseId);
	} catch {
		dbInstance = getFirestore(app, firebase_applet_config_default.firestoreDatabaseId);
	}
	authInstance = getAuth(app);
} catch (err) {
	console.warn("Firebase initialization skipped:", err);
	app = null;
	dbInstance = null;
	authInstance = null;
}
var db = dbInstance;
var auth = authInstance;
var googleProvider = new GoogleAuthProvider();
async function testConnection() {
	if (!db) return;
	if (typeof navigator !== "undefined" && navigator.onLine === false) return;
	const firestore = db;
	const checkOnce = () => getDocFromServer(doc(firestore, "test", "connection"));
	try {
		await checkOnce();
	} catch (error) {
		if (error instanceof Error && error.message.includes("the client is offline")) {
			await new Promise((resolve) => setTimeout(resolve, 1500));
			try {
				await checkOnce();
			} catch (retryError) {
				if (retryError instanceof Error && retryError.message.includes("the client is offline") && (typeof navigator === "undefined" || navigator.onLine !== false)) console.error("Please check your Firebase configuration.");
			}
		}
	}
}
var OperationType = /* @__PURE__ */ function(OperationType) {
	OperationType["CREATE"] = "create";
	OperationType["UPDATE"] = "update";
	OperationType["DELETE"] = "delete";
	OperationType["LIST"] = "list";
	OperationType["GET"] = "get";
	OperationType["WRITE"] = "write";
	return OperationType;
}({});
function handleFirestoreError(error, operationType, path) {
	const errInfo = {
		error: error instanceof Error ? error.message : String(error),
		authInfo: {
			userId: auth?.currentUser?.uid,
			email: auth?.currentUser?.email,
			emailVerified: auth?.currentUser?.emailVerified,
			isAnonymous: auth?.currentUser?.isAnonymous,
			tenantId: auth?.currentUser?.tenantId,
			providerInfo: auth?.currentUser?.providerData?.map((provider) => ({
				providerId: provider.providerId,
				email: provider.email
			})) || []
		},
		operationType,
		path
	};
	console.error("Firestore Error: ", JSON.stringify(errInfo));
	throw new Error(JSON.stringify(errInfo));
}
async function signInWithGoogle() {
	if (!auth) throw new Error("Login Google belum aktif karena konfigurasi Firebase belum tersedia. Kamu tetap bisa daftar dan masuk menggunakan Username.");
	return (await signInWithPopup(auth, googleProvider)).user;
}
async function signOutFirebase() {
	if (!auth) return;
	await signOut(auth);
}
// src/data/moodOptions.ts
var MOOD_OPTIONS = [
	{
		id: "tenang",
		emoji: "🌿",
		label: "Tenang"
	},
	{
		id: "bahagia",
		emoji: "☀️",
		label: "Bahagia"
	},
	{
		id: "syukur",
		emoji: "💛",
		label: "Bersyukur"
	},
	{
		id: "lelah",
		emoji: "🌧️",
		label: "Lelah"
	},
	{
		id: "cemas",
		emoji: "🌊",
		label: "Cemas"
	},
	{
		id: "harapan",
		emoji: "🌱",
		label: "Penuh Harapan"
	}
];
function isValidMoodId(value) {
	return value === "tenang" || value === "bahagia" || value === "syukur" || value === "lelah" || value === "cemas" || value === "harapan";
}
function inferMoodFromText(text) {
	const lower = text.toLowerCase();
	if (/(lelah|capek|penat|ekspektasi|berat|letih)/.test(lower)) return "lelah";
	if (/(gagal|cemas|takut|khawatir|panik|bingung|overthinking)/.test(lower)) return "cemas";
	if (/(terima kasih|syukur|bersyukur|berarti|menghargai)/.test(lower)) return "syukur";
	if (/(senang|bahagia|ceria|tertawa|bangga|sukses)/.test(lower)) return "bahagia";
	if (/(semoga|harapan|kemajuan|mulai|esok|masa depan|bangkit)/.test(lower)) return "harapan";
	return "tenang";
}
function getMoodOption(mood, fallbackText = "") {
	const id = isValidMoodId(mood) ? mood : inferMoodFromText(fallbackText);
	return MOOD_OPTIONS.find((m) => m.id === id) || MOOD_OPTIONS[0];
}
// src/lib/firestoreService.ts
var SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
var USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;
function sanitizeUsername(raw) {
	const cleaned = raw.trim().replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 40);
	if (cleaned.length >= 2 && USERNAME_REGEX.test(cleaned)) return cleaned;
	return "dreamer_lunea";
}
function isValidDocId(id) {
	return id.length >= 1 && id.length <= 128 && SAFE_ID_REGEX.test(id);
}
function isLocalSeedId(id) {
	return id.startsWith("diary-seed") || id.startsWith("post-seed") || id.startsWith("pet-seed") || id.startsWith("pod-seed") || id.startsWith("pod-sched") || id.startsWith("pod-mine") || id.startsWith("kar-1") || id.startsWith("kar-2") || id.startsWith("kar-3") || id.startsWith("kar-4") || id.startsWith("kar-pub") || id.startsWith("kar-room-") || id.startsWith("kdr-") || id.startsWith("shop-seed") || id.startsWith("order-local-") || id.startsWith("rep-1") || id.startsWith("rep-2") || id.includes("-local-");
}
var BIRTH_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
function sanitizeBirthDate(raw) {
	const trimmed = (raw || "").trim();
	if (!trimmed) return "";
	return BIRTH_DATE_REGEX.test(trimmed) ? trimmed : "";
}
function sanitizeEmail(raw) {
	return (raw || "").trim().slice(0, 160);
}
async function ensureUserProfileInFirestore(uid, email, overrides) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) throw new Error("User belum terautentikasi.");
	const userPath = `users/${uid}`;
	const ref = doc(db, "users", uid);
	const privateRef = doc(db, "users", uid, "private", "info");
	const isBootstrappedAdmin = Boolean(email && email.toLowerCase() === "gupistar.qris@gmail.com".toLowerCase() && auth.currentUser.emailVerified);
	try {
		const [snap, privSnap] = await Promise.all([getDoc(ref), getDoc(privateRef).catch(() => null)]);
		let notifDaily = true;
		let notifCommunity = true;
		let storedEmail = sanitizeEmail(email);
		let storedBirthDate = "";
		if (privSnap && privSnap.exists()) {
			const priv = privSnap.data();
			notifDaily = priv.notificationsEnabled !== false;
			notifCommunity = priv.communityNotificationsEnabled !== false;
			if (typeof priv.email === "string" && priv.email.trim()) storedEmail = sanitizeEmail(priv.email);
			if (typeof priv.birthDate === "string") storedBirthDate = sanitizeBirthDate(priv.birthDate);
		}
		const hasOverrideEmail = overrides?.email !== void 0;
		const hasOverrideBirthDate = overrides?.birthDate !== void 0;
		const nextEmail = hasOverrideEmail ? sanitizeEmail(overrides?.email) : storedEmail;
		const nextBirthDate = hasOverrideBirthDate ? sanitizeBirthDate(overrides?.birthDate) : storedBirthDate;
		if (snap.exists()) {
			if (hasOverrideEmail || hasOverrideBirthDate || !privSnap?.exists()) await setDoc(privateRef, {
				uid,
				email: nextEmail,
				birthDate: nextBirthDate,
				notificationsEnabled: notifDaily,
				communityNotificationsEnabled: notifCommunity,
				updatedAt: serverTimestamp()
			}, { merge: true });
			const data = snap.data();
			if (overrides && (overrides.username || overrides.displayName || overrides.bio !== void 0 || overrides.avatarId)) {
				const nextUsername = sanitizeUsername(overrides.username || String(data.username || "dreamer"));
				const nextDisplayName = (overrides.displayName || String(data.displayName || "Dreamer")).trim().slice(0, 60) || "Dreamer";
				const nextBio = (overrides.bio !== void 0 ? overrides.bio : String(data.bio || "Terus melangkah...")).trim().slice(0, 200);
				const nextAvatar = overrides.avatarId || data.avatarId || "cat";
				await updateDoc(ref, {
					username: nextUsername,
					displayName: nextDisplayName,
					bio: nextBio,
					avatarId: nextAvatar,
					updatedAt: serverTimestamp()
				});
				return {
					uid,
					username: nextUsername,
					displayName: nextDisplayName,
					bio: nextBio,
					avatarId: nextAvatar,
					kindnessPoints: Number(data.kindnessPoints ?? 0),
					postsCount: Number(data.postsCount ?? 0),
					followersCount: Number(data.followersCount ?? 428),
					followingCount: Number(data.followingCount ?? 392),
					role: isBootstrappedAdmin || data.role === "admin" ? "admin" : "user",
					email: nextEmail || email,
					birthDate: nextBirthDate,
					isCloudSynced: true,
					notifDaily,
					notifCommunity,
					podcastAlias: typeof data.podcastAlias === "string" ? data.podcastAlias : "",
					karaokeAlias: typeof data.karaokeAlias === "string" ? data.karaokeAlias : "",
					postAlias: typeof data.postAlias === "string" ? data.postAlias : ""
				};
			}
			return {
				uid,
				username: String(data.username || "dreamer"),
				displayName: String(data.displayName || "Dreamer"),
				bio: String(data.bio || "Terus melangkah..."),
				avatarId: data.avatarId || "cat",
				kindnessPoints: Number(data.kindnessPoints ?? 0),
				postsCount: Number(data.postsCount ?? 0),
				followersCount: Number(data.followersCount ?? 428),
				followingCount: Number(data.followingCount ?? 392),
				role: isBootstrappedAdmin || data.role === "admin" ? "admin" : "user",
				email: nextEmail || email,
				birthDate: nextBirthDate,
				isCloudSynced: true,
				notifDaily,
				notifCommunity,
				podcastAlias: typeof data.podcastAlias === "string" ? data.podcastAlias : "",
				karaokeAlias: typeof data.karaokeAlias === "string" ? data.karaokeAlias : "",
				postAlias: typeof data.postAlias === "string" ? data.postAlias : ""
			};
		}
		const username = sanitizeUsername(overrides?.username || (email ? email.split("@")[0] : "dreamer"));
		const displayName = (overrides?.displayName || "Dreamer").trim().slice(0, 60) || "Dreamer";
		const bio = (overrides?.bio || "Terus melangkah...").trim().slice(0, 200);
		const avatarId = overrides?.avatarId || "cat";
		await setDoc(ref, {
			uid,
			username,
			displayName,
			bio,
			avatarId,
			kindnessPoints: 15,
			postsCount: 0,
			followersCount: 428,
			followingCount: 392,
			role: "user",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		await setDoc(privateRef, {
			uid,
			email: nextEmail,
			birthDate: nextBirthDate,
			notificationsEnabled: true,
			communityNotificationsEnabled: true,
			updatedAt: serverTimestamp()
		});
		return {
			uid,
			username,
			displayName,
			bio,
			avatarId,
			kindnessPoints: 15,
			postsCount: 0,
			followersCount: 428,
			followingCount: 392,
			role: isBootstrappedAdmin ? "admin" : "user",
			email: nextEmail || email,
			birthDate: nextBirthDate,
			isCloudSynced: true,
			notifDaily: true,
			notifCommunity: true
		};
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, userPath);
	}
}
async function updateUserProfileInFirestore(uid, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
	const path = `users/${uid}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (updates.username !== void 0) payload.username = sanitizeUsername(updates.username);
		if (updates.displayName !== void 0) payload.displayName = updates.displayName.trim().slice(0, 60) || "Dreamer";
		if (updates.bio !== void 0) payload.bio = updates.bio.trim().slice(0, 200);
		if (updates.avatarId !== void 0) payload.avatarId = updates.avatarId;
		if (updates.kindnessPoints !== void 0) payload.kindnessPoints = Math.max(0, Math.min(1e6, updates.kindnessPoints));
		if (updates.postsCount !== void 0) payload.postsCount = Math.max(0, updates.postsCount);
		if (updates.podcastAlias !== void 0) payload.podcastAlias = updates.podcastAlias.trim().slice(0, 40);
		if (updates.karaokeAlias !== void 0) payload.karaokeAlias = updates.karaokeAlias.trim().slice(0, 40);
		if (updates.postAlias !== void 0) payload.postAlias = updates.postAlias.trim().slice(0, 40);
		await updateDoc(doc(db, "users", uid), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function updateUserPrivateInfoInFirestore(uid, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
	const path = `users/${uid}/private/info`;
	const privateRef = doc(db, "users", uid, "private", "info");
	try {
		const existingSnap = await getDoc(privateRef).catch(() => null);
		if (existingSnap && existingSnap.exists()) {
			const payload = { updatedAt: serverTimestamp() };
			if (updates.email !== void 0) payload.email = sanitizeEmail(updates.email);
			if (updates.birthDate !== void 0) payload.birthDate = sanitizeBirthDate(updates.birthDate);
			await updateDoc(privateRef, payload);
			return;
		}
		await setDoc(privateRef, {
			uid,
			email: sanitizeEmail(updates.email ?? auth.currentUser.email),
			birthDate: sanitizeBirthDate(updates.birthDate),
			notificationsEnabled: true,
			communityNotificationsEnabled: true,
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
async function updateUserPresenceInFirestore(uid, isOnline, currentScreen) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
	try {
		await updateDoc(doc(db, "users", uid), {
			isOnline: Boolean(isOnline),
			currentScreen: currentScreen.slice(0, 32),
			lastSeenAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
	} catch {}
}
async function updateUserNotificationPrefsInFirestore(uid, notificationsEnabled, communityNotificationsEnabled) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
	const path = `users/${uid}/private/info`;
	const privateRef = doc(db, "users", uid, "private", "info");
	try {
		const existingSnap = await getDoc(privateRef).catch(() => null);
		if (existingSnap && existingSnap.exists()) {
			await updateDoc(privateRef, {
				notificationsEnabled: Boolean(notificationsEnabled),
				communityNotificationsEnabled: Boolean(communityNotificationsEnabled),
				updatedAt: serverTimestamp()
			});
			return;
		}
		await setDoc(privateRef, {
			uid,
			email: sanitizeEmail(auth.currentUser.email),
			notificationsEnabled: Boolean(notificationsEnabled),
			communityNotificationsEnabled: Boolean(communityNotificationsEnabled),
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
async function loadAdminUsersFromFirestore() {
	if (!db || !auth?.currentUser) return [];
	const path = "users";
	try {
		const snap = await getDocs(query(collection(db, "users"), limit(30)));
		const now = Date.now();
		return snap.docs.map((d) => {
			const data = d.data();
			const lastSeenMs = data.lastSeenAt?.toMillis?.() || data.updatedAt?.toMillis?.() || 0;
			const recentlySeen = lastSeenMs > 0 && now - lastSeenMs <= 12e4;
			const isOnline = Boolean(data.isOnline) && recentlySeen;
			return {
				uid: d.id,
				displayName: String(data.displayName || "Dreamer"),
				username: String(data.username || "dreamer"),
				points: Number(data.kindnessPoints ?? 0),
				status: data.role === "admin" ? "Admin" : "Aktif",
				isOnline,
				currentScreen: typeof data.currentScreen === "string" ? data.currentScreen : void 0,
				lastSeenLabel: lastSeenMs ? isOnline ? "Online sekarang" : new Date(lastSeenMs).toLocaleTimeString("id-ID", {
					hour: "2-digit",
					minute: "2-digit"
				}) : "Tersimpan",
				podcastAlias: typeof data.podcastAlias === "string" ? data.podcastAlias : void 0,
				karaokeAlias: typeof data.karaokeAlias === "string" ? data.karaokeAlias : void 0,
				postAlias: typeof data.postAlias === "string" ? data.postAlias : void 0
			};
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, path);
	}
}
async function loadEloraMessagesFromFirestore(uid) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return [];
	const path = `users/${uid}/eloraMessages`;
	try {
		return (await getDocs(query(collection(db, "users", uid, "eloraMessages"), orderBy("createdAt", "asc"), limit(40)))).docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				role: data.role === "user" ? "user" : "model",
				text: String(data.text || ""),
				timeLabel: String(data.timeLabel || "Tersimpan")
			};
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, path);
	}
}
async function saveEloraMessageInFirestore(uid, role, text, timeLabel) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return `elora-local-${Date.now()}`;
	const path = `users/${uid}/eloraMessages`;
	try {
		return (await addDoc(collection(db, "users", uid, "eloraMessages"), {
			uid,
			role,
			text: text.trim().slice(0, 3e3) || "...",
			timeLabel: timeLabel.trim().slice(0, 24) || "Sekarang",
			createdAt: serverTimestamp()
		})).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
var SCHEDULE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var SCHEDULE_TIME_RE = /^\d{2}:\d{2}$/;
var VALID_SCHEDULE_CATEGORIES = /* @__PURE__ */ new Set([
	"aktivitas",
	"kegiatan",
	"hari_penting",
	"kesehatan"
]);
function normalizeScheduleCategory(raw) {
	if (typeof raw === "string" && VALID_SCHEDULE_CATEGORIES.has(raw)) return raw;
	return "aktivitas";
}
function normalizeRemindDaysBefore(raw) {
	const num = Number(raw);
	if (num === 0 || num === 1 || num === 3) return num;
	return 1;
}
async function loadPersonalSchedulesFromFirestore(uid) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return [];
	const path = `users/${uid}/schedules`;
	try {
		return (await getDocs(query(collection(db, "users", uid, "schedules"), orderBy("date", "asc"), limit(80)))).docs.map((d) => {
			const data = d.data();
			const rawDate = typeof data.date === "string" && SCHEDULE_DATE_RE.test(data.date) ? data.date : "2026-01-01";
			const rawTime = typeof data.time === "string" && SCHEDULE_TIME_RE.test(data.time) ? data.time : "";
			return {
				id: d.id,
				uid: String(data.uid || uid),
				title: String(data.title || "Jadwal Pribadi"),
				date: rawDate,
				time: rawTime || void 0,
				category: normalizeScheduleCategory(data.category),
				note: typeof data.note === "string" && data.note ? data.note : void 0,
				eloraRemind: data.eloraRemind !== false,
				remindDaysBefore: normalizeRemindDaysBefore(data.remindDaysBefore),
				isCompleted: Boolean(data.isCompleted),
				createdAtMs: data.createdAt?.toMillis?.() || Date.now()
			};
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, path);
	}
}
async function createPersonalScheduleInFirestore(uid, input) {
	if (!db || !auth?.currentUser || !isValidDocId(uid)) return `sched-local-${Date.now()}`;
	const path = `users/${uid}/schedules`;
	const cleanTitle = input.title.trim().slice(0, 120) || "Jadwal Pribadi";
	const cleanDate = SCHEDULE_DATE_RE.test(input.date) ? input.date : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const cleanTime = input.time && SCHEDULE_TIME_RE.test(input.time.trim()) ? input.time.trim() : "";
	const cleanNote = (input.note || "").trim().slice(0, 300);
	try {
		return (await addDoc(collection(db, "users", uid, "schedules"), {
			uid,
			title: cleanTitle,
			date: cleanDate,
			time: cleanTime,
			category: normalizeScheduleCategory(input.category),
			note: cleanNote,
			eloraRemind: Boolean(input.eloraRemind),
			remindDaysBefore: normalizeRemindDaysBefore(input.remindDaysBefore),
			isCompleted: Boolean(input.isCompleted),
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		})).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updatePersonalScheduleInFirestore(uid, scheduleId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(uid) || !isValidDocId(scheduleId) || scheduleId.startsWith("sched-local-")) return;
	const path = `users/${uid}/schedules/${scheduleId}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (updates.title !== void 0) payload.title = updates.title.trim().slice(0, 120) || "Jadwal Pribadi";
		if (updates.date !== void 0 && SCHEDULE_DATE_RE.test(updates.date)) payload.date = updates.date;
		if (updates.time !== void 0) {
			const t = updates.time.trim();
			payload.time = SCHEDULE_TIME_RE.test(t) ? t : "";
		}
		if (updates.category !== void 0) payload.category = normalizeScheduleCategory(updates.category);
		if (updates.note !== void 0) payload.note = updates.note.trim().slice(0, 300);
		if (updates.eloraRemind !== void 0) payload.eloraRemind = Boolean(updates.eloraRemind);
		if (updates.remindDaysBefore !== void 0) payload.remindDaysBefore = normalizeRemindDaysBefore(updates.remindDaysBefore);
		if (updates.isCompleted !== void 0) payload.isCompleted = Boolean(updates.isCompleted);
		await updateDoc(doc(db, "users", uid, "schedules", scheduleId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deletePersonalScheduleInFirestore(uid, scheduleId) {
	if (!db || !auth?.currentUser || !isValidDocId(uid) || !isValidDocId(scheduleId) || scheduleId.startsWith("sched-local-")) return;
	const path = `users/${uid}/schedules/${scheduleId}`;
	try {
		await deleteDoc(doc(db, "users", uid, "schedules", scheduleId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function loadUserAndPublicDiariesFromFirestore(uid) {
	if (!db || !auth?.currentUser) return [];
	const path = "diaries";
	try {
		const [mineSnap, pubSnap] = await Promise.all([getDocs(query(collection(db, "diaries"), where("authorId", "==", uid), limit(30))), getDocs(query(collection(db, "diaries"), where("visibility", "==", "publik"), limit(20)))]);
		const mapDoc = (d) => {
			const data = d.data();
			return {
				id: d.id,
				authorId: String(data.authorId),
				authorName: String(data.authorName || "Dreamer"),
				title: String(data.title || ""),
				content: String(data.content || ""),
				visibility: data.visibility === "publik" ? "publik" : "pribadi",
				isFavorite: Boolean(data.isFavorite),
				mood: isValidMoodId(data.mood) ? data.mood : void 0,
				imageKey: data.imageKey || "none",
				imageDataUrl: typeof data.imageDataUrl === "string" && data.imageDataUrl ? data.imageDataUrl : void 0,
				allowRandomSpotlight: data.allowRandomSpotlight !== false,
				randomSpotlightStatus: data.randomSpotlightStatus === "accepted" || data.randomSpotlightStatus === "rejected" ? data.randomSpotlightStatus : "pending",
				spotlightTarget: data.spotlightTarget === "tantangan" || data.spotlightTarget === "polling" ? data.spotlightTarget : void 0,
				dateLabel: String(data.dateLabel || "Hari ini"),
				createdAtMs: data.createdAt?.toMillis?.() || Date.now()
			};
		};
		const byId = /* @__PURE__ */ new Map();
		mineSnap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));
		pubSnap.docs.forEach((d) => {
			if (!byId.has(d.id)) byId.set(d.id, mapDoc(d));
		});
		return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, path);
	}
}
async function createDiaryInFirestore(entry) {
	if (!db || !auth?.currentUser) return `diary-local-${Date.now()}`;
	const path = "diaries";
	try {
		const payload = {
			authorId: entry.authorId,
			authorName: entry.authorName.trim().slice(0, 60) || "Dreamer",
			title: entry.title.trim().slice(0, 200) || "Catatan Baru",
			content: entry.content.trim().slice(0, 2e3),
			visibility: entry.visibility,
			isFavorite: Boolean(entry.isFavorite),
			imageKey: entry.imageKey,
			allowRandomSpotlight: entry.allowRandomSpotlight !== false,
			randomSpotlightStatus: entry.randomSpotlightStatus || "pending",
			dateLabel: entry.dateLabel.slice(0, 32),
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (isValidMoodId(entry.mood)) payload.mood = entry.mood;
		if (entry.imageDataUrl && entry.imageDataUrl.length <= 3e5) payload.imageDataUrl = entry.imageDataUrl;
		if (entry.spotlightTarget) payload.spotlightTarget = entry.spotlightTarget;
		return (await addDoc(collection(db, "diaries"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updateDiaryInFirestore(diaryId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
	const path = `diaries/${diaryId}`;
	try {
		const payload = {
			title: updates.title.trim().slice(0, 200) || "Catatan",
			content: updates.content.trim().slice(0, 2e3) || "...",
			visibility: updates.visibility,
			updatedAt: serverTimestamp()
		};
		if (isValidMoodId(updates.mood)) payload.mood = updates.mood;
		if (updates.imageDataUrl !== void 0) payload.imageDataUrl = updates.imageDataUrl.slice(0, 3e5);
		if (updates.allowRandomSpotlight !== void 0) payload.allowRandomSpotlight = updates.allowRandomSpotlight;
		if (updates.randomSpotlightStatus !== void 0) payload.randomSpotlightStatus = updates.randomSpotlightStatus;
		await updateDoc(doc(db, "diaries", diaryId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function updateDiarySpotlightInFirestore(diaryId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
	const path = `diaries/${diaryId}`;
	try {
		const payload = {
			allowRandomSpotlight: updates.allowRandomSpotlight,
			randomSpotlightStatus: updates.randomSpotlightStatus,
			updatedAt: serverTimestamp()
		};
		if (updates.spotlightTarget) payload.spotlightTarget = updates.spotlightTarget;
		await updateDoc(doc(db, "diaries", diaryId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function toggleDiaryFavoriteInFirestore(diaryId, isFavorite) {
	if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
	const path = `diaries/${diaryId}`;
	try {
		await updateDoc(doc(db, "diaries", diaryId), {
			isFavorite,
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deleteDiaryInFirestore(diaryId) {
	if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
	const path = `diaries/${diaryId}`;
	try {
		await deleteDoc(doc(db, "diaries", diaryId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function loadCommunityDataFromFirestore(uid, isAdmin) {
	if (!db || !auth?.currentUser) return {
		posts: [],
		poll: null,
		pets: [],
		adoptionRequests: [],
		podcasts: [],
		playlists: [],
		reports: [],
		settings: null,
		christmasSettings: null,
		petshopProducts: [],
		petshopSettings: null,
		petshopOrders: [],
		adminUsers: []
	};
	try {
		const [postsSnap, poll, petsSnap, podcastsSnap, playlists, settingsSnap, christmasSnap, shopSnap, shopSettingsSnap, ordersSnap, adminData] = await Promise.all([
			getDocs(query(collection(db, "communityPosts"), orderBy("createdAt", "desc"), limit(20))),
			loadCommunityPollFromFirestore(uid).catch(() => null),
			getDocs(query(collection(db, "pets"), where("status", "in", [
				"Tersedia",
				"Proses",
				"Diadopsi"
			]), limit(30))),
			getDocs(query(collection(db, "podcasts"), orderBy("createdAt", "desc"), limit(20))),
			loadKaraokePlaylistsFromFirestore(uid).catch(() => []),
			getDoc(doc(db, "appSettings", "adoption")).catch(() => null),
			getDoc(doc(db, "appSettings", "christmas")).catch(() => null),
			getDocs(query(collection(db, "petshopProducts"), where("status", "in", ["Tersedia", "Habis"]), limit(40))).catch(() => null),
			getDoc(doc(db, "appSettings", "petshop")).catch(() => null),
			getDocs(isAdmin ? query(collection(db, "petshopOrders"), orderBy("createdAt", "desc"), limit(30)) : query(collection(db, "petshopOrders"), where("buyerId", "==", uid), limit(20))).catch(() => null),
			isAdmin ? Promise.all([getDocs(query(collection(db, "reports"), limit(30))).catch(() => null), loadAdminUsersFromFirestore().catch(() => [])]) : Promise.resolve([null, []])
		]);
		const pets = petsSnap.docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				ownerId: String(data.ownerId),
				name: String(data.name),
				category: typeof data.category === "string" ? data.category : void 0,
				gender: data.gender === "female" ? "female" : "male",
				meta: String(data.meta),
				location: String(data.location),
				feeLabel: String(data.feeLabel),
				description: String(data.description),
				status: data.status || "Tersedia",
				imageKey: data.imageKey || "cat",
				imageDataUrl: typeof data.imageDataUrl === "string" && data.imageDataUrl ? data.imageDataUrl : void 0,
				isMine: data.ownerId === uid
			};
		});
		const featuredPostDoc = postsSnap.docs.find((d) => Boolean(d.data().isChallengeFeatured)) || postsSnap.docs[0];
		const [adoptionRequests, featuredComments] = await Promise.all([loadAdoptionRequestsForPets(pets, uid, isAdmin), featuredPostDoc ? loadPostCommentsFromFirestore(featuredPostDoc.id).catch(() => []) : Promise.resolve([])]);
		const posts = postsSnap.docs.map((d) => {
			const data = d.data();
			const comments = featuredPostDoc && d.id === featuredPostDoc.id ? featuredComments : [];
			return {
				id: d.id,
				authorId: String(data.authorId),
				authorLabel: String(data.authorLabel || "Anonim"),
				timeLabel: "Tersimpan",
				content: String(data.content || ""),
				mood: isValidMoodId(data.mood) ? data.mood : void 0,
				imageKey: data.imageKey || "none",
				imageDataUrl: typeof data.imageDataUrl === "string" && data.imageDataUrl ? data.imageDataUrl : void 0,
				likesCount: Number(data.likesCount ?? 0),
				commentsCount: Number(data.commentsCount ?? comments.length),
				isChallengeFeatured: Boolean(data.isChallengeFeatured),
				pointsReward: Number(data.pointsReward ?? 10),
				allowRandomSpotlight: data.allowRandomSpotlight !== false,
				randomSpotlightStatus: data.randomSpotlightStatus === "accepted" || data.randomSpotlightStatus === "rejected" ? data.randomSpotlightStatus : "pending",
				spotlightTarget: data.spotlightTarget === "tantangan" || data.spotlightTarget === "polling" ? data.spotlightTarget : void 0,
				sourceDiaryId: typeof data.sourceDiaryId === "string" ? data.sourceDiaryId : void 0,
				comments
			};
		});
		const podcasts = podcastsSnap.docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				hostId: String(data.hostId),
				hostName: String(data.hostName),
				title: String(data.title),
				theme: typeof data.theme === "string" ? data.theme : void 0,
				category: String(data.category),
				durationLabel: String(data.durationLabel),
				scheduleLabel: String(data.scheduleLabel),
				listenersCount: Number(data.listenersCount ?? 0),
				isLive: Boolean(data.isLive),
				isMine: data.hostId === uid,
				maxGuests: typeof data.maxGuests === "number" ? Math.max(0, Math.min(5, data.maxGuests)) : 3,
				allowGuestRequests: data.allowGuestRequests !== false,
				invitedGuests: Array.isArray(data.invitedGuests) ? data.invitedGuests.map((g) => String(g)) : [],
				linkedPlaylistId: typeof data.linkedPlaylistId === "string" ? data.linkedPlaylistId : void 0,
				imageKey: data.imageKey || "studio"
			};
		});
		const [repSnap, adminUsers] = adminData;
		const reports = repSnap ? repSnap.docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				reporterId: String(data.reporterId),
				targetType: String(data.targetType),
				reason: String(data.reason),
				status: data.status || "Menunggu",
				createdAtLabel: "Tersimpan"
			};
		}) : [];
		let settings = null;
		if (settingsSnap && settingsSnap.exists()) {
			const s = settingsSnap.data();
			settings = {
				adminFeeLabel: String(s.adminFeeLabel || "Rp 10.000"),
				waiveDowry: Boolean(s.waiveDowry),
				adminQrisImageDataUrl: typeof s.adminQrisImageDataUrl === "string" && s.adminQrisImageDataUrl ? s.adminQrisImageDataUrl : void 0
			};
		}
		let christmasSettings = null;
		if (christmasSnap && christmasSnap.exists()) {
			const cs = christmasSnap.data();
			const rawStyle = String(cs.effectStyle || "festive_complete");
			const effectStyle = rawStyle === "snowfall" || rawStyle === "twinkle_lights" || rawStyle === "festive_complete" ? rawStyle : "festive_complete";
			const rawIntensity = String(cs.intensity || "moderate");
			const intensity = rawIntensity === "subtle" || rawIntensity === "moderate" || rawIntensity === "merry" ? rawIntensity : "moderate";
			christmasSettings = {
				enabled: cs.enabled !== false,
				effectStyle,
				intensity,
				showFestiveBanner: cs.showFestiveBanner !== false,
				headlineText: String(cs.headlineText || "Damai & Hangatnya Natal Bersama Lunea"),
				subtextText: String(cs.subtextText || "Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu."),
				showPineGarland: cs.showPineGarland !== false,
				showSantaSleigh: cs.showSantaSleigh !== false,
				startDate: typeof cs.startDate === "string" ? cs.startDate : "",
				endDate: typeof cs.endDate === "string" ? cs.endDate : ""
			};
		}
		const petshopProducts = shopSnap ? shopSnap.docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				name: String(data.name || "Produk Petshop"),
				category: data.category || "Makanan & Camilan",
				petCategory: data.petCategory || "Semua Hewan",
				priceIdr: Number(data.priceIdr ?? 0),
				stock: Number(data.stock ?? 0),
				unitLabel: String(data.unitLabel || "1 pcs"),
				description: String(data.description || ""),
				status: data.status === "Habis" ? "Habis" : "Tersedia",
				imageKey: data.imageKey || "food",
				imageDataUrl: typeof data.imageDataUrl === "string" && data.imageDataUrl ? data.imageDataUrl : void 0,
				isFeatured: Boolean(data.isFeatured)
			};
		}) : [];
		let petshopSettings = null;
		if (shopSettingsSnap && shopSettingsSnap.exists()) {
			const ps = shopSettingsSnap.data();
			petshopSettings = {
				storeName: String(ps.storeName || "Lunea Petshop"),
				isOpen: ps.isOpen !== false,
				promoBanner: String(ps.promoBanner || ""),
				shippingFeeIdr: Number(ps.shippingFeeIdr ?? 12e3),
				freeShippingMinIdr: Number(ps.freeShippingMinIdr ?? 15e4),
				handlingFeeIdr: Number(ps.handlingFeeIdr ?? 2e3),
				adminQrisImageDataUrl: typeof ps.adminQrisImageDataUrl === "string" && ps.adminQrisImageDataUrl ? ps.adminQrisImageDataUrl : void 0,
				vendorQrisImageDataUrl: typeof ps.vendorQrisImageDataUrl === "string" && ps.vendorQrisImageDataUrl ? ps.vendorQrisImageDataUrl : void 0
			};
		}
		const petshopOrders = ordersSnap ? ordersSnap.docs.map((d) => {
			const data = d.data();
			const createdMs = data.createdAt?.toMillis?.() || Date.now();
			return {
				id: d.id,
				buyerId: String(data.buyerId || ""),
				buyerName: String(data.buyerName || "Dreamer"),
				contact: String(data.contact || ""),
				shippingAddress: String(data.shippingAddress || ""),
				note: typeof data.note === "string" && data.note ? data.note : void 0,
				itemsSummary: String(data.itemsSummary || ""),
				totalItemsCount: Number(data.totalItemsCount ?? 1),
				subtotalIdr: Number(data.subtotalIdr ?? 0),
				shippingFeeIdr: Number(data.shippingFeeIdr ?? 0),
				handlingFeeIdr: Number(data.handlingFeeIdr ?? 0),
				totalIdr: Number(data.totalIdr ?? 0),
				status: data.status || "Menunggu",
				paymentMethod: data.paymentMethod === "QRIS Admin" || data.paymentMethod === "QRIS Vendor" || data.paymentMethod === "COD" ? data.paymentMethod : void 0,
				qrisProofDataUrl: typeof data.qrisProofDataUrl === "string" && data.qrisProofDataUrl ? data.qrisProofDataUrl : void 0,
				paymentStatus: data.paymentStatus === "Menunggu Verifikasi" || data.paymentStatus === "Terverifikasi" || data.paymentStatus === "COD" ? data.paymentStatus : void 0,
				sourceChannel: data.sourceChannel === "Scan Kasir Vendor" ? "Scan Kasir Vendor" : "Katalog",
				createdAtLabel: new Date(createdMs).toLocaleDateString("id-ID", {
					day: "numeric",
					month: "short",
					year: "numeric"
				})
			};
		}) : [];
		return {
			posts,
			poll,
			pets,
			adoptionRequests,
			podcasts,
			playlists,
			reports,
			settings,
			christmasSettings,
			petshopProducts,
			petshopSettings,
			petshopOrders,
			adminUsers
		};
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, "community");
	}
}
async function createCommunityPostInFirestore(authorId, authorLabel, content, options) {
	if (!db || !auth?.currentUser) return `post-local-${Date.now()}`;
	const path = "communityPosts";
	try {
		const payload = {
			authorId,
			authorLabel: authorLabel.trim().slice(0, 40) || "Anonim",
			content: content.trim().slice(0, 1e3),
			imageKey: options?.imageKey || "none",
			likesCount: 0,
			commentsCount: 0,
			isChallengeFeatured: Boolean(options?.isChallengeFeatured),
			pointsReward: options?.pointsReward ?? (options?.isChallengeFeatured ? 15 : 10),
			allowRandomSpotlight: options?.allowRandomSpotlight !== false,
			randomSpotlightStatus: options?.randomSpotlightStatus || "pending",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (isValidMoodId(options?.mood)) payload.mood = options.mood;
		if (options?.imageDataUrl && options.imageDataUrl.length <= 3e5) payload.imageDataUrl = options.imageDataUrl;
		if (options?.spotlightTarget) payload.spotlightTarget = options.spotlightTarget;
		if (options?.sourceDiaryId && isValidDocId(options.sourceDiaryId)) payload.sourceDiaryId = options.sourceDiaryId;
		return (await addDoc(collection(db, "communityPosts"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updateCommunityPostSpotlightInFirestore(postId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
	const path = `communityPosts/${postId}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (updates.allowRandomSpotlight !== void 0) payload.allowRandomSpotlight = updates.allowRandomSpotlight;
		if (updates.randomSpotlightStatus !== void 0) payload.randomSpotlightStatus = updates.randomSpotlightStatus;
		if (updates.spotlightTarget !== void 0) payload.spotlightTarget = updates.spotlightTarget;
		if (updates.isChallengeFeatured !== void 0) payload.isChallengeFeatured = updates.isChallengeFeatured;
		await updateDoc(doc(db, "communityPosts", postId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function togglePostLikeInFirestore(postId, delta) {
	if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
	const path = `communityPosts/${postId}`;
	try {
		await updateDoc(doc(db, "communityPosts", postId), {
			likesCount: increment(delta),
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function loadPostCommentsFromFirestore(postId) {
	if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return [];
	const path = `communityPosts/${postId}/comments`;
	try {
		return (await getDocs(query(collection(db, "communityPosts", postId, "comments"), orderBy("createdAt", "asc"), limit(30)))).docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				postId,
				authorId: String(data.authorId),
				authorLabel: String(data.authorLabel || "Dreamer"),
				content: String(data.content || ""),
				createdAtLabel: "Tersimpan"
			};
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, path);
	}
}
async function addPostCommentInFirestore(postId, authorId, authorLabel, content) {
	if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return `c-local-${Date.now()}`;
	const path = `communityPosts/${postId}/comments`;
	try {
		const batch = writeBatch(db);
		const commentRef = doc(collection(db, "communityPosts", postId, "comments"));
		batch.set(commentRef, {
			postId,
			authorId,
			authorLabel: authorLabel.trim().slice(0, 40) || "Dreamer",
			content: content.trim().slice(0, 600),
			createdAt: serverTimestamp()
		});
		batch.update(doc(db, "communityPosts", postId), {
			commentsCount: increment(1),
			updatedAt: serverTimestamp()
		});
		await batch.commit();
		return commentRef.id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function deleteCommunityPostInFirestore(postId) {
	if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
	const path = `communityPosts/${postId}`;
	try {
		await deleteDoc(doc(db, "communityPosts", postId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function loadCommunityPollFromFirestore(uid) {
	if (!db || !auth?.currentUser) return null;
	const path = "communityPolls";
	try {
		const pollDoc = (await getDocs(query(collection(db, "communityPolls"), orderBy("updatedAt", "desc"), limit(1)))).docs[0];
		if (!pollDoc) return null;
		const pollId = pollDoc.id;
		const data = pollDoc.data();
		let votedOptionId = null;
		try {
			const voteSnap = await getDoc(doc(db, "communityPolls", pollId, "votes", uid));
			if (voteSnap.exists()) {
				const opt = voteSnap.data().optionId;
				if (opt === "a" || opt === "b" || opt === "c") votedOptionId = opt;
			}
		} catch {
			votedOptionId = null;
		}
		return {
			id: pollId,
			authorId: typeof data.authorId === "string" ? data.authorId : void 0,
			sourceLabel: typeof data.sourceLabel === "string" ? data.sourceLabel : void 0,
			imageDataUrl: typeof data.imageDataUrl === "string" && data.imageDataUrl ? data.imageDataUrl : void 0,
			question: String(data.question),
			options: [
				{
					id: "a",
					label: String(data.labelA),
					votes: Number(data.votesA ?? 0)
				},
				{
					id: "b",
					label: String(data.labelB),
					votes: Number(data.votesB ?? 0)
				},
				{
					id: "c",
					label: String(data.labelC),
					votes: Number(data.votesC ?? 0)
				}
			],
			votedOptionId
		};
	} catch (err) {
		handleFirestoreError(err, OperationType.GET, path);
	}
}
async function createCommunityPollInFirestore(params) {
	if (!db || !auth?.currentUser) return `poll-local-${Date.now()}`;
	const path = "communityPolls";
	try {
		const payload = {
			authorId: params.authorId,
			sourceLabel: params.sourceLabel.trim().slice(0, 80) || "Jejak Pendapat Komunitas",
			question: params.question.trim().slice(0, 240),
			labelA: params.labelA.trim().slice(0, 120),
			labelB: params.labelB.trim().slice(0, 120),
			labelC: params.labelC.trim().slice(0, 120),
			votesA: 0,
			votesB: 0,
			votesC: 0,
			updatedAt: serverTimestamp()
		};
		if (params.imageDataUrl && params.imageDataUrl.length <= 3e5) payload.imageDataUrl = params.imageDataUrl;
		return (await addDoc(collection(db, "communityPolls"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function deleteCommunityPollInFirestore(pollId) {
	if (!db || !auth?.currentUser || !isValidDocId(pollId) || pollId === "poll-daily-1" || isLocalSeedId(pollId)) return;
	const path = `communityPolls/${pollId}`;
	try {
		await deleteDoc(doc(db, "communityPolls", pollId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function voteCommunityPollInFirestore(pollId, uid, optionId) {
	if (!db || !auth?.currentUser || !isValidDocId(pollId) || !isValidDocId(uid)) return;
	const path = `communityPolls/${pollId}`;
	try {
		if (!(await getDoc(doc(db, "communityPolls", pollId))).exists()) return;
		const batch = writeBatch(db);
		const voteRef = doc(db, "communityPolls", pollId, "votes", uid);
		batch.set(voteRef, {
			pollId,
			voterId: uid,
			optionId,
			createdAt: serverTimestamp()
		});
		const fieldName = optionId === "a" ? "votesA" : optionId === "b" ? "votesB" : "votesC";
		batch.update(doc(db, "communityPolls", pollId), {
			[fieldName]: increment(1),
			updatedAt: serverTimestamp()
		});
		await batch.commit();
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
async function createPetInFirestore(pet) {
	if (!db || !auth?.currentUser) return `pet-local-${Date.now()}`;
	const path = "pets";
	try {
		const payload = {
			ownerId: pet.ownerId,
			name: pet.name.trim().slice(0, 60) || "Milo",
			gender: pet.gender,
			meta: pet.meta.trim().slice(0, 120) || "Kucing · Sehat",
			location: pet.location.trim().slice(0, 80) || "Jakarta",
			feeLabel: pet.feeLabel.trim().slice(0, 40) || "Rp200.000",
			description: pet.description.trim().slice(0, 600) || "Siap diadopsi.",
			status: "Tersedia",
			imageKey: pet.imageKey,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (pet.category) payload.category = pet.category;
		if (pet.imageDataUrl && pet.imageDataUrl.length <= 3e5) payload.imageDataUrl = pet.imageDataUrl;
		return (await addDoc(collection(db, "pets"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updatePetInFirestore(petId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return;
	const path = `pets/${petId}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (updates.name !== void 0) payload.name = updates.name.trim().slice(0, 60);
		if (updates.category !== void 0) payload.category = updates.category;
		if (updates.gender !== void 0) payload.gender = updates.gender === "female" ? "female" : "male";
		if (updates.meta !== void 0) payload.meta = updates.meta.trim().slice(0, 120);
		if (updates.location !== void 0) payload.location = updates.location.trim().slice(0, 80);
		if (updates.feeLabel !== void 0) payload.feeLabel = updates.feeLabel.trim().slice(0, 40);
		if (updates.description !== void 0) payload.description = updates.description.trim().slice(0, 600);
		if (updates.status !== void 0) payload.status = updates.status;
		if (updates.imageKey !== void 0) payload.imageKey = updates.imageKey;
		if (updates.imageDataUrl !== void 0) payload.imageDataUrl = updates.imageDataUrl ? updates.imageDataUrl.slice(0, 3e5) : deleteField();
		await updateDoc(doc(db, "pets", petId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deletePetInFirestore(petId) {
	if (!db || !auth?.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return;
	const path = `pets/${petId}`;
	try {
		await deleteDoc(doc(db, "pets", petId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function submitAdoptionRequestInFirestore(petId, petName, applicantId, applicantName, contact, qrisProofDataUrl) {
	if (!db || !auth?.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return `req-local-${Date.now()}`;
	const path = `pets/${petId}/adoptionRequests`;
	try {
		const safeContact = contact.trim().slice(0, 40);
		const payload = {
			petId,
			petName: petName.trim().slice(0, 60) || "Hewan",
			applicantId,
			applicantName: applicantName.trim().slice(0, 80) || "Dreamer",
			contact: safeContact.length >= 4 ? safeContact : "08120000",
			status: "Menunggu",
			paymentStatus: qrisProofDataUrl ? "Menunggu Verifikasi" : "Belum Bayar",
			createdAt: serverTimestamp()
		};
		if (qrisProofDataUrl && qrisProofDataUrl.length <= 3e5) payload.qrisProofDataUrl = qrisProofDataUrl;
		return (await addDoc(collection(db, "pets", petId, "adoptionRequests"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function loadAdoptionRequestsForPets(pets, uid, isAdmin) {
	const firestore = db;
	if (!firestore || !auth?.currentUser) return [];
	const targetPets = (isAdmin ? pets.slice(0, 15) : pets.filter((p) => p.ownerId === uid).slice(0, 10)).filter((p) => !isLocalSeedId(p.id));
	if (targetPets.length === 0) return [];
	return (await Promise.all(targetPets.map(async (pet) => {
		try {
			return (await getDocs(query(collection(firestore, "pets", pet.id, "adoptionRequests"), limit(20)))).docs.map((d) => {
				const data = d.data();
				return {
					id: d.id,
					petId: String(data.petId),
					petName: String(data.petName || pet.name),
					applicantId: String(data.applicantId),
					applicantName: String(data.applicantName || "Dreamer"),
					contact: String(data.contact || ""),
					status: data.status || "Menunggu",
					qrisProofDataUrl: typeof data.qrisProofDataUrl === "string" && data.qrisProofDataUrl ? data.qrisProofDataUrl : void 0,
					paymentStatus: data.paymentStatus === "Terverifikasi" || data.paymentStatus === "Menunggu Verifikasi" || data.paymentStatus === "Belum Bayar" ? data.paymentStatus : void 0,
					createdAtLabel: "Baru saja"
				};
			});
		} catch {
			return [];
		}
	}))).flat();
}
async function updateAdoptionRequestStatusInFirestore(petId, requestId, status, paymentStatus) {
	if (!db || !auth?.currentUser || !isValidDocId(petId) || !isValidDocId(requestId) || isLocalSeedId(petId)) return;
	const path = `pets/${petId}/adoptionRequests/${requestId}`;
	try {
		const payload = { status };
		if (paymentStatus) payload.paymentStatus = paymentStatus;
		else if (status === "Disetujui") payload.paymentStatus = "Terverifikasi";
		await updateDoc(doc(db, "pets", petId, "adoptionRequests", requestId), payload);
		if (status === "Disetujui") await updateDoc(doc(db, "pets", petId), {
			status: "Diadopsi",
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function createPodcastInFirestore(pod) {
	if (!db || !auth?.currentUser) return `pod-local-${Date.now()}`;
	const path = "podcasts";
	try {
		const payload = {
			hostId: pod.hostId,
			hostName: pod.hostName.trim().slice(0, 60) || "Dreamer",
			title: pod.title.trim().slice(0, 140),
			category: pod.category.trim().slice(0, 40),
			durationLabel: pod.durationLabel.trim().slice(0, 30),
			scheduleLabel: pod.scheduleLabel.trim().slice(0, 60),
			listenersCount: pod.listenersCount,
			isLive: pod.isLive,
			imageKey: pod.imageKey,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (pod.theme && pod.theme.trim()) payload.theme = pod.theme.trim().slice(0, 60);
		if (typeof pod.maxGuests === "number") payload.maxGuests = Math.max(0, Math.min(5, Math.round(pod.maxGuests)));
		if (typeof pod.allowGuestRequests === "boolean") payload.allowGuestRequests = pod.allowGuestRequests;
		if (Array.isArray(pod.invitedGuests) && pod.invitedGuests.length > 0) payload.invitedGuests = pod.invitedGuests.map((g) => g.trim().slice(0, 40)).filter(Boolean).slice(0, 8);
		if (pod.linkedPlaylistId && isValidDocId(pod.linkedPlaylistId)) payload.linkedPlaylistId = pod.linkedPlaylistId;
		return (await addDoc(collection(db, "podcasts"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function togglePodcastLiveInFirestore(podcastId, isLive) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
	const path = `podcasts/${podcastId}`;
	try {
		await updateDoc(doc(db, "podcasts", podcastId), {
			isLive,
			scheduleLabel: isLive ? "Sedang Mengudara" : "Rekaman Komunitas",
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function updatePodcastSettingsInFirestore(podcastId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
	const path = `podcasts/${podcastId}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (typeof updates.title === "string" && updates.title.trim()) payload.title = updates.title.trim().slice(0, 140);
		if (typeof updates.theme === "string" && updates.theme.trim()) payload.theme = updates.theme.trim().slice(0, 60);
		if (typeof updates.maxGuests === "number") payload.maxGuests = Math.max(0, Math.min(5, Math.round(updates.maxGuests)));
		if (typeof updates.allowGuestRequests === "boolean") payload.allowGuestRequests = updates.allowGuestRequests;
		if (Array.isArray(updates.invitedGuests)) payload.invitedGuests = updates.invitedGuests.map((g) => g.trim().slice(0, 40)).filter(Boolean).slice(0, 8);
		if (updates.linkedPlaylistId && isValidDocId(updates.linkedPlaylistId)) payload.linkedPlaylistId = updates.linkedPlaylistId;
		await updateDoc(doc(db, "podcasts", podcastId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deletePodcastInFirestore(podcastId) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
	const path = `podcasts/${podcastId}`;
	try {
		await deleteDoc(doc(db, "podcasts", podcastId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
function subscribeToPodcasts(uid, onPodcasts) {
	if (!db || !auth?.currentUser) return () => {};
	const path = "podcasts";
	const q = query(collection(db, "podcasts"), orderBy("createdAt", "desc"), limit(30));
	return onSnapshot(q, (snap) => {
		onPodcasts(snap.docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				hostId: String(data.hostId),
				hostName: String(data.hostName || "Dreamer"),
				title: String(data.title || "Siaran Lunea"),
				theme: typeof data.theme === "string" ? data.theme : void 0,
				category: String(data.category || "Komunitas"),
				durationLabel: String(data.durationLabel || "30 mnt"),
				scheduleLabel: String(data.scheduleLabel || "Terjadwal"),
				listenersCount: Number(data.listenersCount ?? 0),
				isLive: Boolean(data.isLive),
				isMine: data.hostId === uid,
				maxGuests: typeof data.maxGuests === "number" ? Math.max(0, Math.min(5, data.maxGuests)) : 3,
				allowGuestRequests: data.allowGuestRequests !== false,
				invitedGuests: Array.isArray(data.invitedGuests) ? data.invitedGuests.map((g) => String(g)) : [],
				linkedPlaylistId: typeof data.linkedPlaylistId === "string" ? data.linkedPlaylistId : void 0,
				imageKey: data.imageKey || "studio"
			};
		}));
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
}
function subscribeToPodcastMessages(podcastId, onMessages) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return () => {};
	const path = `podcasts/${podcastId}/messages`;
	const q = query(collection(db, "podcasts", podcastId, "messages"), orderBy("createdAt", "asc"), limit(50));
	return onSnapshot(q, (snap) => {
		onMessages(snap.docs.map((d) => {
			const data = d.data();
			return {
				id: d.id,
				podcastId: String(data.podcastId),
				authorId: String(data.authorId),
				authorName: String(data.authorName || "Dreamer"),
				avatarId: data.avatarId || "cat",
				text: String(data.text || ""),
				isHeart: Boolean(data.isHeart)
			};
		}));
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
}
async function sendPodcastMessageInFirestore(msg) {
	if (!db || !auth?.currentUser || !isValidDocId(msg.podcastId) || isLocalSeedId(msg.podcastId)) return;
	const path = `podcasts/${msg.podcastId}/messages`;
	try {
		await addDoc(collection(db, "podcasts", msg.podcastId, "messages"), {
			podcastId: msg.podcastId,
			authorId: msg.authorId,
			authorName: msg.authorName.trim().slice(0, 60) || "Dreamer",
			avatarId: msg.avatarId,
			text: msg.text.trim().slice(0, 300),
			isHeart: msg.isHeart,
			createdAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
function subscribeToPodcastJoinRequests(podcastId, uid, isHostOrAdmin, onRequests, hostIdForRoom) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return () => {};
	const path = `podcasts/${podcastId}/joinRequests`;
	const colRef = collection(db, "podcasts", podcastId, "joinRequests");
	const mapDoc = (d) => {
		const data = d.data();
		const createdAtMs = data.createdAt?.toMillis?.() || Date.now();
		return {
			id: d.id,
			podcastId: String(data.podcastId || podcastId),
			hostId: String(data.hostId || ""),
			requesterId: String(data.requesterId || ""),
			requesterName: String(data.requesterName || "Pendengar"),
			avatarId: data.avatarId || "cat",
			note: typeof data.note === "string" ? data.note : void 0,
			status: data.status || "Menunggu",
			createdAtLabel: new Date(createdAtMs).toLocaleTimeString("id-ID", {
				hour: "2-digit",
				minute: "2-digit"
			})
		};
	};
	const isTrueHost = !hostIdForRoom || hostIdForRoom === uid;
	if (isHostOrAdmin) {
		const q = isTrueHost ? query(colRef, where("hostId", "==", uid), limit(30)) : query(colRef, limit(30));
		return onSnapshot(q, (snap) => {
			onRequests(snap.docs.map((d) => mapDoc(d)));
		}, (err) => {
			handleFirestoreError(err, OperationType.LIST, path);
		});
	}
	let mineItems = [];
	let approvedItems = [];
	const emitMerged = () => {
		const byId = /* @__PURE__ */ new Map();
		mineItems.forEach((item) => byId.set(item.id, item));
		approvedItems.forEach((item) => byId.set(item.id, item));
		onRequests(Array.from(byId.values()));
	};
	const unsubMine = onSnapshot(query(colRef, where("requesterId", "==", uid), limit(5)), (snap) => {
		mineItems = snap.docs.map((d) => mapDoc(d));
		emitMerged();
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
	const unsubApproved = onSnapshot(query(colRef, where("status", "==", "Disetujui"), limit(15)), (snap) => {
		approvedItems = snap.docs.map((d) => mapDoc(d));
		emitMerged();
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
	return () => {
		unsubMine();
		unsubApproved();
	};
}
async function submitPodcastJoinRequestInFirestore(params) {
	if (!db || !auth?.currentUser || !isValidDocId(params.podcastId) || isLocalSeedId(params.podcastId)) return `pjr-local-${Date.now()}`;
	const path = `podcasts/${params.podcastId}/joinRequests`;
	try {
		const payload = {
			podcastId: params.podcastId,
			hostId: params.hostId,
			requesterId: params.requesterId,
			requesterName: params.requesterName.trim().slice(0, 60) || "Pendengar",
			avatarId: params.avatarId,
			status: "Menunggu",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (params.note && params.note.trim()) payload.note = params.note.trim().slice(0, 160);
		return (await addDoc(collection(db, "podcasts", params.podcastId, "joinRequests"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updatePodcastJoinRequestStatusInFirestore(podcastId, requestId, status) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || !isValidDocId(requestId) || isLocalSeedId(podcastId) || requestId.startsWith("pjr-")) return;
	const path = `podcasts/${podcastId}/joinRequests/${requestId}`;
	try {
		await updateDoc(doc(db, "podcasts", podcastId, "joinRequests", requestId), {
			status,
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function cancelPodcastJoinRequestInFirestore(podcastId, requestId) {
	if (!db || !auth?.currentUser || !isValidDocId(podcastId) || !isValidDocId(requestId) || isLocalSeedId(podcastId) || requestId.startsWith("pjr-")) return;
	const path = `podcasts/${podcastId}/joinRequests/${requestId}`;
	try {
		await deleteDoc(doc(db, "podcasts", podcastId, "joinRequests", requestId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function loadKaraokePlaylistsFromFirestore(uid) {
	if (!db || !auth?.currentUser) return [];
	const path = "karaokePlaylists";
	try {
		const [mineSnap, pubSnap] = await Promise.all([getDocs(query(collection(db, "karaokePlaylists"), where("ownerId", "==", uid), limit(20))), getDocs(query(collection(db, "karaokePlaylists"), where("visibility", "==", "publik"), limit(20)))]);
		const mapDoc = (d) => {
			const data = d.data();
			const youtubeUrl = typeof data.youtubeUrl === "string" ? data.youtubeUrl : void 0;
			const youtubeVideoId = typeof data.youtubeVideoId === "string" ? data.youtubeVideoId : void 0;
			return {
				id: d.id,
				ownerId: String(data.ownerId),
				ownerLabel: typeof data.ownerLabel === "string" ? data.ownerLabel : void 0,
				name: String(data.name),
				songsCountLabel: String(data.songsCountLabel),
				visibility: data.visibility === "publik" ? "publik" : "saya",
				imageKey: data.imageKey || "stage",
				youtubeUrl,
				youtubeVideoId,
				durationSec: 210,
				sampleLyrics: youtubeVideoId ? [
					`Memutar lagu YouTube untuk ${String(data.name)}...`,
					"Nyanyikan dengan mikrofonmu sesuai irama video...",
					"Rekam suaramu kapan saja di Lunea Karaoke Room."
				] : [
					"Bernyanyi pelan untuk menenangkan hati...",
					"Biarkan melodi membawa ketenangan baru...",
					"Kamu aman di ruang hangat Lunea."
				]
			};
		};
		const byId = /* @__PURE__ */ new Map();
		mineSnap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));
		pubSnap.docs.forEach((d) => {
			if (!byId.has(d.id)) byId.set(d.id, mapDoc(d));
		});
		return Array.from(byId.values());
	} catch (err) {
		handleFirestoreError(err, OperationType.LIST, path);
	}
}
async function createKaraokePlaylistInFirestore(pl) {
	if (!db || !auth?.currentUser) return `kar-local-${Date.now()}`;
	const path = "karaokePlaylists";
	try {
		const docPayload = {
			ownerId: pl.ownerId,
			name: pl.name.trim().slice(0, 100),
			songsCountLabel: pl.songsCountLabel.trim().slice(0, 40),
			visibility: pl.visibility,
			imageKey: pl.imageKey,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (pl.ownerLabel) docPayload.ownerLabel = pl.ownerLabel.trim().slice(0, 40);
		if (pl.youtubeUrl && pl.youtubeVideoId) {
			docPayload.youtubeUrl = pl.youtubeUrl.trim().slice(0, 300);
			docPayload.youtubeVideoId = pl.youtubeVideoId.trim().slice(0, 64);
		}
		return (await addDoc(collection(db, "karaokePlaylists"), docPayload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function toggleKaraokePlaylistVisibilityInFirestore(playlistId, visibility) {
	if (!db || !auth?.currentUser || !isValidDocId(playlistId) || isLocalSeedId(playlistId)) return;
	const path = `karaokePlaylists/${playlistId}`;
	try {
		await updateDoc(doc(db, "karaokePlaylists", playlistId), {
			visibility,
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deleteKaraokePlaylistInFirestore(playlistId) {
	if (!db || !auth?.currentUser || !isValidDocId(playlistId) || isLocalSeedId(playlistId)) return;
	const path = `karaokePlaylists/${playlistId}`;
	try {
		await deleteDoc(doc(db, "karaokePlaylists", playlistId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function createKaraokeRoomInFirestore(room) {
	if (!db || !auth?.currentUser) return `kar-room-local-${Date.now()}`;
	const path = "karaokeRooms";
	try {
		const payload = {
			hostId: room.hostId,
			hostName: room.hostName.trim().slice(0, 60) || "Dreamer",
			hostAvatarId: room.hostAvatarId,
			title: room.title.trim().slice(0, 120) || "Room Karaoke Lunea",
			songTitle: room.songTitle.trim().slice(0, 120) || "Lagu Pilihan",
			privacyMode: room.privacyMode === "private" ? "private" : "public",
			allowDuetRequests: room.allowDuetRequests !== false,
			maxDuetGuests: 1,
			isActive: room.isActive !== false,
			listenersCount: Math.max(0, Math.round(room.listenersCount || 1)),
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (room.playlistId && isValidDocId(room.playlistId)) payload.playlistId = room.playlistId;
		if (room.invitedPartnerName && room.invitedPartnerName.trim()) payload.invitedPartnerName = room.invitedPartnerName.trim().slice(0, 40);
		return (await addDoc(collection(db, "karaokeRooms"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updateKaraokeRoomSettingsInFirestore(roomId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(roomId) || isLocalSeedId(roomId)) return;
	const path = `karaokeRooms/${roomId}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (typeof updates.title === "string" && updates.title.trim()) payload.title = updates.title.trim().slice(0, 120);
		if (typeof updates.songTitle === "string" && updates.songTitle.trim()) payload.songTitle = updates.songTitle.trim().slice(0, 120);
		if (updates.playlistId && isValidDocId(updates.playlistId)) payload.playlistId = updates.playlistId;
		if (updates.privacyMode === "public" || updates.privacyMode === "private") payload.privacyMode = updates.privacyMode;
		if (typeof updates.allowDuetRequests === "boolean") payload.allowDuetRequests = updates.allowDuetRequests;
		if (updates.invitedPartnerName !== void 0) payload.invitedPartnerName = updates.invitedPartnerName.trim().slice(0, 40);
		if (typeof updates.isActive === "boolean") payload.isActive = updates.isActive;
		if (typeof updates.listenersCount === "number") payload.listenersCount = Math.max(0, Math.round(updates.listenersCount));
		if (updates.activePartnerId !== void 0) payload.activePartnerId = isValidDocId(updates.activePartnerId) ? updates.activePartnerId : "";
		if (updates.activePartnerName !== void 0) payload.activePartnerName = updates.activePartnerName.trim().slice(0, 60);
		await updateDoc(doc(db, "karaokeRooms", roomId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deleteKaraokeRoomInFirestore(roomId) {
	if (!db || !auth?.currentUser || !isValidDocId(roomId) || isLocalSeedId(roomId)) return;
	const path = `karaokeRooms/${roomId}`;
	try {
		await deleteDoc(doc(db, "karaokeRooms", roomId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
function subscribeToKaraokeRooms(uid, onRooms) {
	if (!db || !auth?.currentUser) return () => {};
	const path = "karaokeRooms";
	const mapDoc = (d) => {
		const data = d.data();
		return {
			id: d.id,
			hostId: String(data.hostId || ""),
			hostName: String(data.hostName || "Dreamer"),
			hostAvatarId: data.hostAvatarId || "cat",
			title: String(data.title || "Room Karaoke Lunea"),
			songTitle: String(data.songTitle || "Lagu Pilihan"),
			playlistId: typeof data.playlistId === "string" ? data.playlistId : void 0,
			privacyMode: data.privacyMode === "private" ? "private" : "public",
			allowDuetRequests: data.allowDuetRequests !== false,
			invitedPartnerName: typeof data.invitedPartnerName === "string" && data.invitedPartnerName ? data.invitedPartnerName : void 0,
			maxDuetGuests: 1,
			isActive: data.isActive !== false,
			listenersCount: Number(data.listenersCount ?? 1),
			activePartnerId: typeof data.activePartnerId === "string" && data.activePartnerId ? data.activePartnerId : void 0,
			activePartnerName: typeof data.activePartnerName === "string" && data.activePartnerName ? data.activePartnerName : void 0,
			isMine: data.hostId === uid
		};
	};
	let publicItems = [];
	let mineItems = [];
	const emitMerged = () => {
		const byId = /* @__PURE__ */ new Map();
		mineItems.forEach((r) => byId.set(r.id, r));
		publicItems.forEach((r) => {
			if (!byId.has(r.id)) byId.set(r.id, r);
		});
		onRooms(Array.from(byId.values()));
	};
	const unsubPub = onSnapshot(query(collection(db, "karaokeRooms"), where("privacyMode", "==", "public"), limit(25)), (snap) => {
		publicItems = snap.docs.map((d) => mapDoc(d));
		emitMerged();
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
	const unsubMine = onSnapshot(query(collection(db, "karaokeRooms"), where("hostId", "==", uid), limit(15)), (snap) => {
		mineItems = snap.docs.map((d) => mapDoc(d));
		emitMerged();
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
	return () => {
		unsubPub();
		unsubMine();
	};
}
function subscribeToKaraokeDuetRequests(roomId, uid, isHostOrAdmin, onRequests, hostIdForRoom) {
	if (!db || !auth?.currentUser || !isValidDocId(roomId) || isLocalSeedId(roomId)) return () => {};
	const path = `karaokeRooms/${roomId}/duetRequests`;
	const colRef = collection(db, "karaokeRooms", roomId, "duetRequests");
	const mapDoc = (d) => {
		const data = d.data();
		const createdAtMs = data.createdAt?.toMillis?.() || Date.now();
		return {
			id: d.id,
			roomId: String(data.roomId || roomId),
			hostId: String(data.hostId || ""),
			requesterId: String(data.requesterId || ""),
			requesterName: String(data.requesterName || "Pendengar"),
			avatarId: data.avatarId || "cat",
			note: typeof data.note === "string" ? data.note : void 0,
			status: data.status || "Menunggu",
			createdAtLabel: new Date(createdAtMs).toLocaleTimeString("id-ID", {
				hour: "2-digit",
				minute: "2-digit"
			})
		};
	};
	const isTrueHost = !hostIdForRoom || hostIdForRoom === uid;
	if (isHostOrAdmin) {
		const q = isTrueHost ? query(colRef, where("hostId", "==", uid), limit(25)) : query(colRef, limit(25));
		return onSnapshot(q, (snap) => {
			onRequests(snap.docs.map((d) => mapDoc(d)));
		}, (err) => {
			handleFirestoreError(err, OperationType.LIST, path);
		});
	}
	let mineItems = [];
	let approvedItems = [];
	const emitMerged = () => {
		const byId = /* @__PURE__ */ new Map();
		mineItems.forEach((item) => byId.set(item.id, item));
		approvedItems.forEach((item) => byId.set(item.id, item));
		onRequests(Array.from(byId.values()));
	};
	const unsubMine = onSnapshot(query(colRef, where("requesterId", "==", uid), limit(5)), (snap) => {
		mineItems = snap.docs.map((d) => mapDoc(d));
		emitMerged();
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
	const unsubApproved = onSnapshot(query(colRef, where("status", "==", "Disetujui"), limit(5)), (snap) => {
		approvedItems = snap.docs.map((d) => mapDoc(d));
		emitMerged();
	}, (err) => {
		handleFirestoreError(err, OperationType.LIST, path);
	});
	return () => {
		unsubMine();
		unsubApproved();
	};
}
async function submitKaraokeDuetRequestInFirestore(params) {
	if (!db || !auth?.currentUser || !isValidDocId(params.roomId) || isLocalSeedId(params.roomId)) return `kdr-${Date.now()}`;
	const path = `karaokeRooms/${params.roomId}/duetRequests`;
	try {
		const payload = {
			roomId: params.roomId,
			hostId: params.hostId,
			requesterId: params.requesterId,
			requesterName: params.requesterName.trim().slice(0, 60) || "Pendengar",
			avatarId: params.avatarId,
			status: "Menunggu",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (params.note && params.note.trim()) payload.note = params.note.trim().slice(0, 160);
		return (await addDoc(collection(db, "karaokeRooms", params.roomId, "duetRequests"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updateKaraokeDuetRequestStatusInFirestore(roomId, requestId, status) {
	if (!db || !auth?.currentUser || !isValidDocId(roomId) || !isValidDocId(requestId) || isLocalSeedId(roomId) || requestId.startsWith("kdr-")) return;
	const path = `karaokeRooms/${roomId}/duetRequests/${requestId}`;
	try {
		await updateDoc(doc(db, "karaokeRooms", roomId, "duetRequests", requestId), {
			status,
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function cancelKaraokeDuetRequestInFirestore(roomId, requestId) {
	if (!db || !auth?.currentUser || !isValidDocId(roomId) || !isValidDocId(requestId) || isLocalSeedId(roomId) || requestId.startsWith("kdr-")) return;
	const path = `karaokeRooms/${roomId}/duetRequests/${requestId}`;
	try {
		await deleteDoc(doc(db, "karaokeRooms", roomId, "duetRequests", requestId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function createReportInFirestore(reporterId, targetType, reason) {
	if (!db || !auth?.currentUser) return `rep-local-${Date.now()}`;
	const path = "reports";
	try {
		return (await addDoc(collection(db, "reports"), {
			reporterId,
			targetType: targetType.trim().slice(0, 40) || "Konten Komunitas",
			reason: reason.trim().slice(0, 400) || "Perlu peninjauan moderator.",
			status: "Menunggu",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		})).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updateReportStatusInFirestore(reportId, status) {
	if (!db || !auth?.currentUser || !isValidDocId(reportId) || isLocalSeedId(reportId)) return;
	const path = `reports/${reportId}`;
	try {
		await updateDoc(doc(db, "reports", reportId), {
			status,
			updatedAt: serverTimestamp()
		});
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function saveAdoptionSettingsInFirestore(settings) {
	if (!db || !auth?.currentUser) return;
	const path = "appSettings/adoption";
	try {
		const payload = {
			adminFeeLabel: settings.adminFeeLabel.trim().slice(0, 40),
			waiveDowry: Boolean(settings.waiveDowry),
			updatedAt: serverTimestamp()
		};
		if (settings.adminQrisImageDataUrl && settings.adminQrisImageDataUrl.length <= 3e5) payload.adminQrisImageDataUrl = settings.adminQrisImageDataUrl;
		await setDoc(doc(db, "appSettings", "adoption"), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
var CHRISTMAS_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
async function saveChristmasSettingsInFirestore(settings) {
	if (!db || !auth?.currentUser) return;
	const path = "appSettings/christmas";
	try {
		const cleanStart = settings.startDate && CHRISTMAS_DATE_RE.test(settings.startDate.trim()) ? settings.startDate.trim() : "";
		const cleanEnd = settings.endDate && CHRISTMAS_DATE_RE.test(settings.endDate.trim()) ? settings.endDate.trim() : "";
		const effectStyle = settings.effectStyle === "snowfall" || settings.effectStyle === "twinkle_lights" || settings.effectStyle === "festive_complete" ? settings.effectStyle : "festive_complete";
		const intensity = settings.intensity === "subtle" || settings.intensity === "moderate" || settings.intensity === "merry" ? settings.intensity : "moderate";
		const payload = {
			enabled: Boolean(settings.enabled),
			effectStyle,
			intensity,
			showFestiveBanner: Boolean(settings.showFestiveBanner),
			headlineText: settings.headlineText.trim().slice(0, 100) || "Damai & Hangatnya Natal Bersama Lunea",
			subtextText: settings.subtextText.trim().slice(0, 220) || "Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.",
			showPineGarland: Boolean(settings.showPineGarland),
			showSantaSleigh: Boolean(settings.showSantaSleigh),
			startDate: cleanStart,
			endDate: cleanEnd,
			updatedAt: serverTimestamp()
		};
		await setDoc(doc(db, "appSettings", "christmas"), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
async function createPetshopProductInFirestore(product) {
	if (!db || !auth?.currentUser) return `shop-local-${Date.now()}`;
	const path = "petshopProducts";
	try {
		const payload = {
			name: product.name.trim().slice(0, 100) || "Produk Petshop",
			category: product.category,
			petCategory: product.petCategory,
			priceIdr: Math.max(0, Math.min(1e8, Math.round(product.priceIdr))),
			stock: Math.max(0, Math.min(1e5, Math.round(product.stock))),
			unitLabel: product.unitLabel.trim().slice(0, 40) || "1 pcs",
			description: product.description.trim().slice(0, 600) || "Kebutuhan hewan peliharaan.",
			status: product.status === "Habis" || product.stock <= 0 ? "Habis" : "Tersedia",
			imageKey: product.imageKey,
			isFeatured: Boolean(product.isFeatured),
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (product.imageDataUrl && product.imageDataUrl.length <= 3e5) payload.imageDataUrl = product.imageDataUrl;
		return (await addDoc(collection(db, "petshopProducts"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updatePetshopProductInFirestore(productId, updates) {
	if (!db || !auth?.currentUser || !isValidDocId(productId) || isLocalSeedId(productId)) return;
	const path = `petshopProducts/${productId}`;
	try {
		const payload = { updatedAt: serverTimestamp() };
		if (updates.name !== void 0) payload.name = updates.name.trim().slice(0, 100);
		if (updates.category !== void 0) payload.category = updates.category;
		if (updates.petCategory !== void 0) payload.petCategory = updates.petCategory;
		if (updates.priceIdr !== void 0) payload.priceIdr = Math.max(0, Math.min(1e8, Math.round(updates.priceIdr)));
		if (updates.stock !== void 0) payload.stock = Math.max(0, Math.min(1e5, Math.round(updates.stock)));
		if (updates.unitLabel !== void 0) payload.unitLabel = updates.unitLabel.trim().slice(0, 40);
		if (updates.description !== void 0) payload.description = updates.description.trim().slice(0, 600);
		if (updates.status !== void 0) payload.status = updates.status;
		if (updates.imageKey !== void 0) payload.imageKey = updates.imageKey;
		if (updates.isFeatured !== void 0) payload.isFeatured = Boolean(updates.isFeatured);
		if (updates.imageDataUrl !== void 0) payload.imageDataUrl = updates.imageDataUrl.slice(0, 3e5);
		await updateDoc(doc(db, "petshopProducts", productId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function deletePetshopProductInFirestore(productId) {
	if (!db || !auth?.currentUser || !isValidDocId(productId) || isLocalSeedId(productId)) return;
	const path = `petshopProducts/${productId}`;
	try {
		await deleteDoc(doc(db, "petshopProducts", productId));
	} catch (err) {
		handleFirestoreError(err, OperationType.DELETE, path);
	}
}
async function savePetshopSettingsInFirestore(settings) {
	if (!db || !auth?.currentUser) return;
	const path = "appSettings/petshop";
	try {
		const payload = {
			storeName: settings.storeName.trim().slice(0, 60) || "Lunea Petshop",
			isOpen: Boolean(settings.isOpen),
			promoBanner: settings.promoBanner.trim().slice(0, 200) || "Belanja nyaman untuk sahabat berbulu.",
			shippingFeeIdr: Math.max(0, Math.min(1e6, Math.round(settings.shippingFeeIdr))),
			freeShippingMinIdr: Math.max(0, Math.min(1e8, Math.round(settings.freeShippingMinIdr))),
			handlingFeeIdr: Math.max(0, Math.min(1e6, Math.round(settings.handlingFeeIdr))),
			updatedAt: serverTimestamp()
		};
		if (settings.adminQrisImageDataUrl && settings.adminQrisImageDataUrl.length <= 3e5) payload.adminQrisImageDataUrl = settings.adminQrisImageDataUrl;
		if (settings.vendorQrisImageDataUrl && settings.vendorQrisImageDataUrl.length <= 3e5) payload.vendorQrisImageDataUrl = settings.vendorQrisImageDataUrl;
		await setDoc(doc(db, "appSettings", "petshop"), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
async function createPetshopOrderInFirestore(order) {
	if (!db || !auth?.currentUser) return `order-local-${Date.now()}`;
	const path = "petshopOrders";
	try {
		const payload = {
			buyerId: order.buyerId,
			buyerName: order.buyerName.trim().slice(0, 80) || "Dreamer",
			contact: order.contact.trim().slice(0, 40),
			shippingAddress: order.shippingAddress.trim().slice(0, 300),
			itemsSummary: order.itemsSummary.trim().slice(0, 600),
			totalItemsCount: Math.max(1, Math.min(1e3, Math.round(order.totalItemsCount))),
			subtotalIdr: Math.max(0, Math.min(1e8, Math.round(order.subtotalIdr))),
			shippingFeeIdr: Math.max(0, Math.min(1e6, Math.round(order.shippingFeeIdr))),
			handlingFeeIdr: Math.max(0, Math.min(1e6, Math.round(order.handlingFeeIdr))),
			totalIdr: Math.max(0, Math.min(1e8, Math.round(order.totalIdr))),
			status: "Menunggu",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		if (order.note && order.note.trim()) payload.note = order.note.trim().slice(0, 200);
		if (order.paymentMethod) payload.paymentMethod = order.paymentMethod;
		if (order.qrisProofDataUrl && order.qrisProofDataUrl.length <= 3e5) payload.qrisProofDataUrl = order.qrisProofDataUrl;
		if (order.paymentStatus) payload.paymentStatus = order.paymentStatus;
		if (order.sourceChannel) payload.sourceChannel = order.sourceChannel;
		return (await addDoc(collection(db, "petshopOrders"), payload)).id;
	} catch (err) {
		handleFirestoreError(err, OperationType.CREATE, path);
	}
}
async function updatePetshopOrderStatusInFirestore(orderId, status, paymentStatus) {
	if (!db || !auth?.currentUser || !isValidDocId(orderId) || isLocalSeedId(orderId)) return;
	const path = `petshopOrders/${orderId}`;
	try {
		const payload = {
			status,
			updatedAt: serverTimestamp()
		};
		if (paymentStatus) payload.paymentStatus = paymentStatus;
		await updateDoc(doc(db, "petshopOrders", orderId), payload);
	} catch (err) {
		handleFirestoreError(err, OperationType.UPDATE, path);
	}
}
async function seedStarterDatabaseInFirestore(adminUid, adminName) {
	if (!db || !auth?.currentUser || !isValidDocId(adminUid)) throw new Error("Silakan masuk sebagai Admin dengan Google terlebih dahulu.");
	const path = "seedBatch";
	try {
		const batch = writeBatch(db);
		batch.set(doc(db, "appSettings", "adoption"), {
			adminFeeLabel: "Rp 10.000",
			waiveDowry: true,
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "communityPolls", "poll-daily-1"), {
			question: "Hal kecil apa yang paling membantumu merasa lebih tenang minggu ini?",
			labelA: "Menulis diary sebelum tidur",
			labelB: "Mendengarkan podcast atau musik lembut",
			labelC: "Berjalan sebentar dan menghirup udara pagi",
			votesA: 148,
			votesB: 112,
			votesC: 94,
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "communityPosts", "post-curhat-1"), {
			authorId: adminUid,
			authorLabel: "Anonim",
			content: "Kadang aku merasa lelah menghadapi ekspektasi orang lain...",
			imageKey: "none",
			likesCount: 0,
			commentsCount: 0,
			isChallengeFeatured: false,
			pointsReward: 10,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "communityPosts", "post-challenge-1"), {
			authorId: adminUid,
			authorLabel: "Anonim",
			content: "Aku merasa gagal... Apa yang harus aku lakukan?",
			imageKey: "lake",
			likesCount: 0,
			commentsCount: 0,
			isChallengeFeatured: true,
			pointsReward: 15,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "pets", "pet-milo-1"), {
			ownerId: adminUid,
			name: "Milo",
			gender: "male",
			meta: "Kucing · 2 bulan · Sehat",
			location: "Depok",
			feeLabel: "Rp250.000",
			description: "Anak kucing lucu, aktif dan penuh kasih, siap menjadi teman hidupmu.",
			status: "Tersedia",
			imageKey: "milo",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "pets", "pet-luna-1"), {
			ownerId: adminUid,
			name: "Luna",
			gender: "female",
			meta: "Kucing · 5 bulan · Vaksin",
			location: "Bandung",
			feeLabel: "Rp200.000",
			description: "Kucing lembut yang suka duduk di dekat jendela dan menemani waktu membaca.",
			status: "Tersedia",
			imageKey: "cat",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "podcasts", "pod-malam-tenang"), {
			hostId: adminUid,
			hostName: "Kak Nara",
			title: "Malam Tenang: Berdamai dengan Diri",
			category: "Self-Care",
			durationLabel: "24 mnt",
			scheduleLabel: "Sedang Mengudara",
			listenersCount: 142,
			isLive: true,
			imageKey: "studio",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "podcasts", "pod-jadwal-napas"), {
			hostId: adminUid,
			hostName: "Kak Nara & Elora",
			title: "Sesi Curhat & Napas Sadar",
			category: "Jadwal",
			durationLabel: "45 mnt",
			scheduleLabel: "Hari Ini · 20:00 WIB",
			listenersCount: 0,
			isLive: false,
			imageKey: "elora",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "karaokePlaylists", "kar-hits-lunea"), {
			ownerId: adminUid,
			name: "Lagu Penenang Lunea",
			songsCountLabel: "35 lagu · Komunitas",
			visibility: "publik",
			imageKey: "stage",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		batch.set(doc(db, "reports", "rep-initial-1"), {
			reporterId: adminUid,
			targetType: "Komentar Komunitas",
			reason: `Laporan contoh oleh ${adminName.slice(0, 30)} untuk verifikasi moderasi.`,
			status: "Menunggu",
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		});
		await batch.commit();
	} catch (err) {
		handleFirestoreError(err, OperationType.WRITE, path);
	}
}
// src/lib/localAccounts.ts
var LOCAL_ACCOUNTS_KEY = "lunea_local_accounts_v1";
async function sha256Hex(text) {
	const encoded = new TextEncoder().encode(`lunea-salt-v1:${text}`);
	const digest = await crypto.subtle.digest("SHA-256", encoded);
	return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function readLocalAccounts() {
	try {
		const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
		if (!raw) return {};
		return JSON.parse(raw);
	} catch {
		return {};
	}
}
function writeLocalAccounts(map) {
	try {
		localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map));
	} catch {}
}
async function saveLocalAccountPassword(username, password) {
	const key = username.trim().toLowerCase();
	if (!key || !password) return;
	const hash = await sha256Hex(password);
	const map = readLocalAccounts();
	map[key] = {
		...map[key],
		username: key,
		passwordHash: hash,
		updatedAt: Date.now()
	};
	writeLocalAccounts(map);
}
function saveLocalAccountProfileMeta(username, meta) {
	const key = username.trim().toLowerCase();
	if (!key) return;
	const map = readLocalAccounts();
	const prev = map[key];
	map[key] = {
		username: key,
		passwordHash: prev?.passwordHash || "",
		displayName: meta.displayName !== void 0 ? meta.displayName : prev?.displayName,
		email: meta.email !== void 0 ? meta.email || "" : prev?.email,
		birthDate: meta.birthDate !== void 0 ? meta.birthDate : prev?.birthDate,
		schedules: prev?.schedules,
		updatedAt: Date.now()
	};
	writeLocalAccounts(map);
}
function getLocalAccountProfileMeta(username) {
	const key = username.trim().toLowerCase();
	if (!key) return null;
	const rec = readLocalAccounts()[key];
	if (!rec) return null;
	return {
		displayName: rec.displayName,
		email: rec.email,
		birthDate: rec.birthDate
	};
}
function saveLocalAccountSchedules(username, schedules) {
	const key = username.trim().toLowerCase();
	if (!key) return;
	const map = readLocalAccounts();
	const prev = map[key];
	map[key] = {
		username: key,
		passwordHash: prev?.passwordHash || "",
		displayName: prev?.displayName,
		email: prev?.email,
		birthDate: prev?.birthDate,
		schedules: schedules.slice(0, 120),
		updatedAt: Date.now()
	};
	writeLocalAccounts(map);
}
function getLocalAccountSchedules(username) {
	const key = username.trim().toLowerCase();
	if (!key) return null;
	const rec = readLocalAccounts()[key];
	if (!rec || !Array.isArray(rec.schedules)) return null;
	return rec.schedules;
}
async function verifyLocalAccountPassword(username, password) {
	const key = username.trim().toLowerCase();
	const record = readLocalAccounts()[key];
	if (!record || !record.passwordHash) return true;
	if (!password) return false;
	return await sha256Hex(password) === record.passwordHash;
}
function hasLocalPasswordRegistered(username) {
	const key = username.trim().toLowerCase();
	const map = readLocalAccounts();
	return Boolean(map[key]?.passwordHash);
}
async function updateAccountPassword(params) {
	const { username, currentPassword, newPassword } = params;
	if (newPassword.length < 6) return {
		ok: false,
		message: "Password baru minimal 6 karakter."
	};
	const firebaseUser = auth?.currentUser ?? null;
	if (firebaseUser) {
		const hasPasswordProvider = firebaseUser.providerData.some((p) => p.providerId === "password");
		try {
			if (hasPasswordProvider && firebaseUser.email) {
				if (!currentPassword) return {
					ok: false,
					message: "Masukkan password saat ini terlebih dahulu."
				};
				const cred = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
				await reauthenticateWithCredential(firebaseUser, cred);
				await updatePassword(firebaseUser, newPassword);
				await saveLocalAccountPassword(username, newPassword);
				return {
					ok: true,
					message: "Password akun cloud berhasil diperbarui."
				};
			}
			if (firebaseUser.email) {
				const cred = EmailAuthProvider.credential(firebaseUser.email, newPassword);
				await linkWithCredential(firebaseUser, cred);
				await saveLocalAccountPassword(username, newPassword);
				return {
					ok: true,
					message: "Password baru berhasil ditautkan dan disimpan ke akunmu."
				};
			}
		} catch (err) {
			const code = err?.code || "";
			if (code === "auth/wrong-password" || code === "auth/invalid-credential") return {
				ok: false,
				message: "Password saat ini tidak sesuai."
			};
			if (code === "auth/requires-recent-login") return {
				ok: false,
				message: "Demi keamanan, silakan keluar lalu masuk kembali dengan Google sebelum mengganti password cloud."
			};
			if (code === "auth/operation-not-allowed") {
				await saveLocalAccountPassword(username, newPassword);
				return {
					ok: true,
					message: "Password akses username berhasil diperbarui di perangkat ini. Untuk login email+password lintas perangkat, aktifkan provider Email/Password di Firebase Console > Authentication > Sign-in method."
				};
			}
			return {
				ok: false,
				message: err instanceof Error ? err.message : "Gagal memperbarui password."
			};
		}
	}
	if (hasLocalPasswordRegistered(username)) {
		if (!await verifyLocalAccountPassword(username, currentPassword)) return {
			ok: false,
			message: "Password lama tidak sesuai."
		};
	}
	await saveLocalAccountPassword(username, newPassword);
	return {
		ok: true,
		message: "Password baru berhasil disimpan. Gunakan password ini saat masuk kembali."
	};
}
// src/lib/eloraModeration.ts
var ANIMAL_SAFE_CONTEXT_REGEX = /\b(adopsi|pelihara|peliharaan|ras|kucing|hewan|binatang|vaksin|steril|makanan|vitamin|mainan|kandang|bulu|jantan|betina|ekor|lucu|menggemaskan|penyayang|pecinta|kategori|golden|poodle|husky|pom|chihuahua|bulldog|shih\s*tzu|beagle|pug|maltese|dokter\s*hewan|vet|petshop)\b/i;
var ABUSIVE_MODIFIER_FOR_ANIMAL_REGEX = /\b(dasar|lu|lo|elu|bangsat|goblok|tolol|bego|bajingan|setan|tai|cuk|cok|jancok)\b|\b(anjing\s+(lu|lo|elu|banget|bgt)|((lu|lo|kamu|kau)\s+anjing))\b/i;
var PROFANITY_RULES = [
	{
		pattern: /(?<![a-z0-9])(anjg|anjng|njing|anjingg+|babi|bangsat|bgst|bajingan|brengsek|kampret|kontol|kntl|memek|mmk|pepek|perek|lonte|pelacur|ngentot|entot|ngewe|coli|colmek|jembut|peler|pantek|puki|pukimak|jancok|jancuk|dancok|dancuk|cok|cuk|asu|taek|tai|keparat|bedebah|biadab|fuck|fck|fuckin|fucking|motherfucker|shit|bitch|asshole|whore|slut|cunt|dickhead|cocksucker|stfu|gtfo)(?![a-z0-9])/gi,
		category: "kata_kasar",
		label: "kata kasar / kotor"
	},
	{
		pattern: /(?<![a-z0-9])(goblok|gblk|tolol|tll|bego|idiot|dungu|bloon|otak\s*udang|otak\s*kosong|pecundang|sampah\s*masyarakat|beban\s*keluarga|ga\s*guna|gak\s*guna|nggak\s*guna|tidak\s*berguna|muka\s*jelek|jelek\s*banget|gembrot|burik|cebol|anak\s*haram|anak\s*pungut|mulut\s*sampah|bacot|bct|congor|cocot|retard|moron|dumbass|loser\s*banget)(?![a-z0-9])/gi,
		category: "cacian_makian",
		label: "cacian, penghinaan, atau makian"
	},
	{
		pattern: /(?<![a-z0-9])(dasar\s*bodoh|dasar\s*tolol|dasar\s*goblok|dasar\s*bego|dasar\s*anjing|dasar\s*babi|dasar\s*sampah|lo\s*anjing|lu\s*anjing|kamu\s*anjing|anjing\s*lo|anjing\s*lu|babi\s*lo|babi\s*lu|mati\s*aja|mati\s*sana|mampus\s*lo|mampus\s*lu|modar|bunuh\s*diri\s*aja|kill\s*yourself|kys)(?![a-z0-9])/gi,
		category: "perundungan",
		label: "perundungan atau dorongan menyakiti diri"
	},
	{
		pattern: /(?<![a-z0-9])(kafir\s*lu|kafir\s*lo|dasar\s*kafir|haram\s*jadah|cina\s*bangsat|pribumi\s*bodoh|dasar\s*cacat|dasar\s*autis|nigger|nigga|faggot|tranny)(?![a-z0-9])/gi,
		category: "ujaran_kebencian",
		label: "ujaran kebencian atau diskriminasi"
	},
	{
		pattern: /(?<![a-z0-9])(kubunuh|aku\s*bunuh|mau\s*bunuh|bacok\s*lu|bacok\s*lo|gebukin|perkosa|rape\s*you|bunuh\s*kau)(?![a-z0-9])/gi,
		category: "ancaman",
		label: "ancaman kekerasan"
	}
];
var COLLAPSED_OBFUSCATED_PATTERNS = [{
	pattern: /(?<![a-z0-9])(anjing|bangsat|bajingan|kontol|memek|ngentot|jancok|jancuk|pukimak|goblok|tolol|bego|fuck|bitch|asshole|motherfucker)(?![a-z0-9])/gi,
	category: "kata_kasar"
}];
function stripDiacritics(input) {
	return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function normalizeLeetToken(token) {
	return token.replace(/4/g, "a").replace(/@/g, "a").replace(/3/g, "e").replace(/1/g, "i").replace(/!/g, "i").replace(/0/g, "o").replace(/5/g, "s").replace(/\$/g, "s").replace(/7/g, "t").replace(/([a-z])\1{2,}/g, "$1");
}
function buildNormalizedTextForMatch(raw) {
	return stripDiacritics(raw.toLowerCase()).replace(/\b([a-z0-9])(?:[.\-_*\/\s]){1,2}([a-z0-9])(?:[.\-_*\/\s]){1,2}([a-z0-9])(?:(?:[.\-_*\/\s]){1,2}([a-z0-9])){0,8}\b/g, (m) => m.replace(/[.\-_*\/\s]/g, "")).split(/(\s+)/).map((segment) => /^\s+$/.test(segment) ? segment : normalizeLeetToken(segment)).join("");
}
function maskMatches(text) {
	let out = text;
	for (const rule of PROFANITY_RULES) out = out.replace(rule.pattern, (matched) => "*".repeat(Math.max(3, Math.min(8, matched.length))));
	out = out.replace(/(?<![a-z0-9])anjing(?![a-z0-9])/gi, "***");
	return out;
}
function isAnimalNameLiteral(text, context) {
	if (!/(?<![a-z0-9])anjing(?![a-z0-9])/i.test(text)) return false;
	if (ABUSIVE_MODIFIER_FOR_ANIMAL_REGEX.test(text)) return false;
	if (context === "pet" || ANIMAL_SAFE_CONTEXT_REGEX.test(text)) return true;
	if (/\b(punya|melihat|lihat|merawat|rawat|kasih\s*makan|beri\s*makan|gonggongan|menggonggong|mengadopsi|diadopsi)\b/i.test(text)) return true;
	return false;
}
function moderateEloraText(text, context = "public_post") {
	const trimmed = (text || "").trim();
	if (!trimmed) return {
		allowed: true,
		categories: [],
		matchedTerms: [],
		sanitizedText: ""
	};
	const normalized = buildNormalizedTextForMatch(trimmed);
	const categories = /* @__PURE__ */ new Set();
	const matchedTerms = /* @__PURE__ */ new Set();
	for (const sourceText of [trimmed.toLowerCase(), normalized]) {
		for (const rule of PROFANITY_RULES) {
			const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
			let m;
			while ((m = regex.exec(sourceText)) !== null) {
				categories.add(rule.category);
				matchedTerms.add(m[0].trim());
			}
		}
		for (const obf of COLLAPSED_OBFUSCATED_PATTERNS) {
			const regex = new RegExp(obf.pattern.source, obf.pattern.flags);
			let m;
			while ((m = regex.exec(sourceText)) !== null) {
				const term = m[0].trim().toLowerCase();
				if (term === "anjing" && isAnimalNameLiteral(trimmed, context)) continue;
				categories.add(obf.category);
				matchedTerms.add(term);
			}
		}
	}
	if (/(?<![a-z0-9])anjing(?![a-z0-9])/i.test(normalized) && !isAnimalNameLiteral(trimmed, context)) {
		categories.add("kata_kasar");
		matchedTerms.add("anjing");
	}
	const starMasks = normalized.match(/\b[a-z0-9*]{3,16}\b/g) || [];
	for (const tok of starMasks) {
		if (!tok.includes("*")) continue;
		if (/^(f\*+ck|sh\*+t|b\*+tch|anj\*+ng|b\*+ngsat|g\*+blok|t\*+lol|k\*+ntol|m\*+mek|ng\*+ntot)$/i.test(tok)) {
			categories.add("kata_kasar");
			matchedTerms.add(tok);
		}
	}
	if (categories.size === 0) return {
		allowed: true,
		categories: [],
		matchedTerms: [],
		sanitizedText: trimmed
	};
	return {
		allowed: false,
		categories: Array.from(categories),
		matchedTerms: Array.from(matchedTerms).slice(0, 5),
		reason: "Penjaga Ruang Aman Elora mendeteksi kata kasar, kotor, cacian/makian, perundungan, atau ujaran kebencian. Mari jaga Lunea tetap lembut dan saling menguatkan.",
		sanitizedText: maskMatches(trimmed)
	};
}
async function moderateTextViaServer(text, context = "public_post") {
	const localResult = moderateEloraText(text, context);
	if (!localResult.allowed) return localResult;
	try {
		const res = await fetch("/api/elora/moderate", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				text,
				context
			})
		});
		if (!res.ok) return localResult;
		const payload = await res.json();
		if (payload.allowed === false) return {
			allowed: false,
			categories: Array.isArray(payload.categories) ? payload.categories : ["ujaran_kebencian"],
			matchedTerms: Array.isArray(payload.matchedTerms) ? payload.matchedTerms : [],
			reason: payload.reason || "Elora memfilter konten ini karena berpotensi mengandung ujaran kebencian, perundungan, cacian, atau kata kasar.",
			sanitizedText: payload.sanitizedText || localResult.sanitizedText
		};
	} catch {}
	return localResult;
}
// src/lib/spotlightGenerator.ts
var spotlightGenerator_exports = /* @__PURE__ */ __exportAll({ buildPollFromText: () => buildPollFromText });
function buildPollFromText(content) {
	const lower = content.toLowerCase();
	if (lower.includes("lelah") || lower.includes("capek") || lower.includes("istirahat") || lower.includes("burnout")) return {
		question: "Saat merasa lelah menghadapi hari yang berat seperti curhatan sahabat Lunea ini, apa yang paling membantumu pulih?",
		options: [
			"Memberi diri izin istirahat tanpa rasa bersalah",
			"Menulis atau bercerita pelan ke teman terpercaya",
			"Minum hangat dan menjauh sejenak dari layar"
		]
	};
	if (lower.includes("gagal") || lower.includes("takut") || lower.includes("ragu") || lower.includes("khawatir") || lower.includes("overthinking")) return {
		question: "Ketika pikiran penuh keraguan atau takut gagal, langkah kecil mana yang paling sering menenangkanmu?",
		options: [
			"Mengakui perasaan tanpa menghakimi diri sendiri",
			"Membagi masalah jadi satu langkah kecil hari ini",
			"Mendengarkan kata-kata penguat atau musik lembut"
		]
	};
	if (lower.includes("ekspektasi") || lower.includes("orang") || lower.includes("kerja") || lower.includes("teman") || lower.includes("keluarga")) return {
		question: "Bagaimana caramu menjaga ketenangan diri saat tekanan dan ekspektasi sekitar terasa terlalu berat?",
		options: [
			"Menetapkan batasan sehat dengan lembut",
			"Mengingat bahwa progres kecil tetap berharga",
			"Mengambil napas sadar dan menyendiri sejenak"
		]
	};
	return {
		question: `Terinspirasi curhatan komunitas: "${content.trim().replace(/\s+/g, " ").slice(0, 88)}${content.trim().length > 88 ? "..." : ""}" — dukungan atau langkah apa yang paling relevan untuk situasi ini?`,
		options: [
			"Validasi perasaanmu dulu, kamu tidak sendirian",
			"Ambil jeda sebentar dan fokus ke satu hal tenang",
			"Bagikan ceritamu agar beban terasa lebih ringan"
		]
	};
}
function pickRandomSpotlightOffer(params) {
	const { diaries, posts, userUid, preferredSource, excludeKey } = params;
	const isOwnedByUser = (authorId) => authorId === userUid || authorId === "me" || authorId === "local-dreamer";
	const diaryCandidates = diaries.filter((d) => isOwnedByUser(d.authorId) && d.allowRandomSpotlight !== false && d.randomSpotlightStatus !== "rejected" && d.randomSpotlightStatus !== "accepted" && d.content.trim().length >= 8).map((d) => ({
		sourceType: "diary",
		sourceId: d.id,
		title: d.title,
		content: d.content,
		imageDataUrl: d.imageDataUrl,
		imageKey: d.imageKey,
		existingTarget: d.spotlightTarget
	}));
	const postCandidates = posts.filter((p) => isOwnedByUser(p.authorId) && !p.isChallengeFeatured && p.allowRandomSpotlight !== false && p.randomSpotlightStatus !== "rejected" && p.randomSpotlightStatus !== "accepted" && p.content.trim().length >= 8).map((p) => ({
		sourceType: "post",
		sourceId: p.id,
		title: p.content.slice(0, 72),
		content: p.content,
		imageDataUrl: p.imageDataUrl,
		imageKey: p.imageKey,
		existingTarget: p.spotlightTarget
	}));
	let pool = preferredSource === "diary" && diaryCandidates.length > 0 ? diaryCandidates : preferredSource === "post" && postCandidates.length > 0 ? postCandidates : [...diaryCandidates, ...postCandidates];
	if (pool.length === 0) return null;
	if (excludeKey && pool.length > 1) {
		const filtered = pool.filter((c) => `${c.sourceType}:${c.sourceId}` !== excludeKey);
		if (filtered.length > 0) pool = filtered;
	}
	const chosen = pool[Math.floor(Math.random() * pool.length)];
	const target = chosen.existingTarget || (Math.random() < .5 ? "tantangan" : "polling");
	const pollDraft = buildPollFromText(chosen.content);
	return {
		sourceType: chosen.sourceType,
		sourceId: chosen.sourceId,
		title: chosen.title,
		content: chosen.content,
		imageDataUrl: chosen.imageDataUrl,
		imageKey: chosen.imageKey,
		target,
		proposedPollQuestion: pollDraft.question,
		proposedPollOptions: pollDraft.options
	};
}
// src/components/DeviceInstallModal.tsx
function statusText(status) {
	switch (status) {
		case "granted": return {
			label: "Diizinkan",
			toneClass: "text-success bg-success-container/70"
		};
		case "denied": return {
			label: "Ditolak",
			toneClass: "text-danger bg-danger-container/80"
		};
		case "unsupported": return {
			label: "Tidak didukung browser",
			toneClass: "text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container dark:bg-dark-surface-container-high"
		};
		default: return {
			label: "Menunggu izin",
			toneClass: "text-warning bg-warning-container/70"
		};
	}
}
function DeviceInstallModal({ initialTarget, canPromptInstall, isInstalledStandalone, permissions, onRequestAllPermissions, onRequestNotification, onRequestCameraMic, onRequestGeolocation, onRequestStorage, onTriggerPwaInstall, onClose }) {
	const [targetTab, setTargetTab] = (0, import_react.useState)(initialTarget);
	const [requestingAll, setRequestingAll] = (0, import_react.useState)(false);
	const [installNotice, setInstallNotice] = (0, import_react.useState)(null);
	const [nativeInfo, setNativeInfo] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		fetch("/api/native/info").then((r) => r.ok ? r.json() : null).then((d) => {
			if (d) setNativeInfo(d);
		}).catch(() => {});
	}, []);
	const handleRequestAll = async () => {
		setRequestingAll(true);
		setInstallNotice(null);
		try {
			await onRequestAllPermissions();
			setInstallNotice("Permintaan izin sistem selesai diproses. Lanjutkan instalasi aplikasi ke perangkatmu di bawah.");
		} finally {
			setRequestingAll(false);
		}
	};
	const handleInstallAction = async () => {
		setRequestingAll(true);
		await onRequestAllPermissions();
		const res = await onTriggerPwaInstall();
		setRequestingAll(false);
		if (res === "installed") {
			setInstallNotice("Lunea berhasil diinstal ke perangkatmu sebagai aplikasi mandiri!");
			return;
		}
		if (targetTab === "ios") setInstallNotice("Untuk perangkat iPhone/iPad: ketuk tombol Bagikan (ikon kotak + panah atas) di Safari, lalu pilih \"Tambah ke Layar Utama\" (Add to Home Screen). Build native .app/.ipa tersedia via GitHub Actions macOS.");
		else setInstallNotice("Untuk Android: ketuk menu browser (⋮) lalu pilih \"Instal Aplikasi\" / \"Tambahkan ke Layar Utama\", atau bangun file .apk langsung dari proyek native Android di repositori GitHub.");
	};
	const permissionItems = [
		{
			id: "notifications",
			icon: "notifications_active",
			title: "Notifikasi Sistem",
			desc: "Pengingat afirmasi harian, tantangan, dan info adopsi.",
			status: permissions.notifications,
			onAllow: () => void onRequestNotification()
		},
		{
			id: "camera",
			icon: "photo_camera",
			title: "Kamera Perangkat",
			desc: "Scan QR Code produk Petshop, upload bukti QRIS, dan foto.",
			status: permissions.camera,
			onAllow: () => void onRequestCameraMic()
		},
		{
			id: "microphone",
			icon: "mic",
			title: "Mikrofon & Audio DSP",
			desc: "Karaoke Room, siaran Podcast, suara Elora, dan filter suara.",
			status: permissions.microphone,
			onAllow: () => void onRequestCameraMic()
		},
		{
			id: "geolocation",
			icon: "location_on",
			title: "GPS & Lokasi Perangkat",
			desc: "Mencari shelter adopsi hewan terdekat dan kurir Petshop.",
			status: permissions.geolocation,
			onAllow: () => void onRequestGeolocation()
		},
		{
			id: "storage",
			icon: "save",
			title: "Penyimpanan Offline & Cache",
			desc: "Menyimpan preferensi ruang aman dan aset aplikasi di perangkat.",
			status: permissions.storage,
			onAllow: () => void onRequestStorage()
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-md",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-3xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-title text-title-lg text-light-on-surface dark:text-dark-on-surface",
						children: "Instal Aplikasi Lunea ke Perangkat"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
						children: "Izinkan akses fitur perangkat agar seluruh layanan Lunea berjalan optimal."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "w-11 h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center shrink-0",
						"aria-label": "Tutup",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							children: "close"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-gutter-lg pt-gutter-md flex gap-gutter-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setTargetTab("android"),
						className: `flex-1 min-h-[44px] rounded-xl font-label text-label-md flex items-center justify-center gap-gutter-xs border transition-colors ${targetTab === "android" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "android"
						}), "Android APK & App"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setTargetTab("ios"),
						className: `flex-1 min-h-[44px] rounded-xl font-label text-label-md flex items-center justify-center gap-gutter-xs border transition-colors ${targetTab === "ios" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent" : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-md",
							children: "phone_iphone"
						}), "iOS App (.app / .ipa)"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-gutter-lg space-y-gutter-md overflow-y-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-gutter-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-gutter-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface",
								children: "1. Izin Sistem Perangkat"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: requestingAll,
								onClick: handleRequestAll,
								className: "px-gutter-md py-1.5 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm min-h-[36px] whitespace-nowrap",
								children: requestingAll ? "Meminta Izin..." : "Izinkan Semua"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-high/40",
							children: permissionItems.map((item) => {
								const st = statusText(item.status);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-sm min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-light-primary dark:text-dark-primary shrink-0",
											"aria-hidden": "true",
											children: item.icon
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate",
												children: item.title
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: item.desc
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: item.onAllow,
										className: `px-2.5 py-1 rounded-lg font-label text-label-sm shrink-0 whitespace-nowrap ${st.toneClass}`,
										children: st.label
									})]
								}, item.id);
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/60 p-gutter-md space-y-gutter-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-title text-title-sm text-light-on-surface dark:text-dark-on-surface",
								children: targetTab === "android" ? "2. Instalasi Android (.APK & Aplikasi Perangkat)" : "2. Instalasi iOS (.APP / .IPA & Layar Utama iPhone)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: targetTab === "android" ? "Proyek native Android Capacitor siap dibuild menjadi file APK melalui GitHub Actions. Kamu juga dapat langsung menginstal Lunea ke perangkat Android sekarang dengan izin sistem lengkap." : "Proyek native iOS Capacitor (Info.plist dengan izin Kamera, Mic, GPS, Notifikasi) siap dibuild menjadi file .app / .ipa melalui GitHub Actions macOS. Kamu juga dapat memasang Lunea langsung ke Layar Utama iPhone/iPad."
							}),
							nativeInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: [
									"Android Native: ",
									nativeInfo.androidProjectReady ? "Siap" : "Menunggu sync",
									" · iOS Native:",
									" ",
									nativeInfo.iosProjectReady ? "Siap" : "Menunggu sync",
									" · CI: ",
									nativeInfo.githubWorkflowPath
								]
							}),
							isInstalledStandalone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl bg-success-container text-on-success-container px-gutter-md py-gutter-sm font-label text-label-md",
								children: "Aplikasi Lunea sudah terpasang dalam mode mandiri di perangkat ini."
							}),
							installNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container px-gutter-md py-gutter-sm font-body text-body-sm",
								children: installNotice
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: requestingAll,
								onClick: handleInstallAction,
								className: "w-full min-h-[48px] rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg flex items-center justify-center gap-gutter-xs shadow-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined",
									children: targetTab === "android" ? "download_for_offline" : "install_mobile"
								}), canPromptInstall ? `Izinkan & Instal ${targetTab === "android" ? "Android" : "Aplikasi"} Sekarang` : targetTab === "android" ? "Minta Izin & Mulai Instalasi Android" : "Minta Izin & Panduan Instal iOS"]
							})
						]
					})]
				})
			]
		})
	});
}
// src/lib/usePwaAndPermissions.ts
function detectPlatform() {
	if (typeof navigator === "undefined") return "desktop";
	const ua = navigator.userAgent || "";
	if (/android/i.test(ua)) return "android";
	if (/iPad|iPhone|iPod/.test(ua) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return "ios";
	return "desktop";
}
function usePwaAndPermissions() {
	const [platform] = (0, import_react.useState)(detectPlatform);
	const [deferredPrompt, setDeferredPrompt] = (0, import_react.useState)(null);
	const [isInstalledStandalone, setIsInstalledStandalone] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return false;
		return window.matchMedia?.("(display-mode: standalone)")?.matches || Boolean(navigator.standalone);
	});
	const [permissions, setPermissions] = (0, import_react.useState)({
		notifications: "unknown",
		camera: "unknown",
		microphone: "unknown",
		geolocation: "unknown",
		storage: "unknown"
	});
	const refreshPermissions = (0, import_react.useCallback)(async () => {
		const next = {
			notifications: typeof Notification === "undefined" ? "unsupported" : Notification.permission === "granted" ? "granted" : Notification.permission === "denied" ? "denied" : "prompt",
			camera: navigator.mediaDevices ? "prompt" : "unsupported",
			microphone: navigator.mediaDevices ? "prompt" : "unsupported",
			geolocation: "geolocation" in navigator ? "prompt" : "unsupported",
			storage: "storage" in navigator ? "prompt" : "unsupported"
		};
		if (navigator.permissions?.query) {
			const checkName = async (name) => {
				try {
					const status = await navigator.permissions.query({ name });
					if (status.state === "granted") return "granted";
					if (status.state === "denied") return "denied";
					return "prompt";
				} catch {
					return null;
				}
			};
			const [cam, mic, geo, notif] = await Promise.all([
				checkName("camera"),
				checkName("microphone"),
				checkName("geolocation"),
				checkName("notifications")
			]);
			if (cam) next.camera = cam;
			if (mic) next.microphone = mic;
			if (geo) next.geolocation = geo;
			if (notif) next.notifications = notif;
		}
		if (navigator.storage?.persisted) try {
			next.storage = await navigator.storage.persisted() ? "granted" : "prompt";
		} catch {}
		setPermissions(next);
	}, []);
	(0, import_react.useEffect)(() => {
		refreshPermissions();
		const handleBeforeInstallPrompt = (e) => {
			e.preventDefault();
			setDeferredPrompt(e);
		};
		const handleAppInstalled = () => {
			setIsInstalledStandalone(true);
			setDeferredPrompt(null);
		};
		window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
		window.addEventListener("appinstalled", handleAppInstalled);
		return () => {
			window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
			window.removeEventListener("appinstalled", handleAppInstalled);
		};
	}, [refreshPermissions]);
	const requestNotificationPermission = (0, import_react.useCallback)(async () => {
		if (typeof Notification === "undefined") {
			setPermissions((p) => ({
				...p,
				notifications: "unsupported"
			}));
			return "unsupported";
		}
		try {
			const res = await Notification.requestPermission();
			const mapped = res === "granted" ? "granted" : res === "denied" ? "denied" : "prompt";
			setPermissions((p) => ({
				...p,
				notifications: mapped
			}));
			return mapped;
		} catch {
			return "denied";
		}
	}, []);
	const requestCameraAndMicPermissions = (0, import_react.useCallback)(async () => {
		if (!navigator.mediaDevices?.getUserMedia) {
			setPermissions((p) => ({
				...p,
				camera: "unsupported",
				microphone: "unsupported"
			}));
			return {
				camera: "unsupported",
				microphone: "unsupported"
			};
		}
		let camStatus = "denied";
		let micStatus = "denied";
		try {
			(await navigator.mediaDevices.getUserMedia({
				video: true,
				audio: true
			})).getTracks().forEach((t) => t.stop());
			camStatus = "granted";
			micStatus = "granted";
		} catch {
			try {
				(await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop());
				camStatus = "granted";
			} catch {
				camStatus = "denied";
			}
			try {
				(await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop());
				micStatus = "granted";
			} catch {
				micStatus = "denied";
			}
		}
		setPermissions((p) => ({
			...p,
			camera: camStatus,
			microphone: micStatus
		}));
		return {
			camera: camStatus,
			microphone: micStatus
		};
	}, []);
	const requestGeolocationPermission = (0, import_react.useCallback)(async () => {
		if (!("geolocation" in navigator)) {
			setPermissions((p) => ({
				...p,
				geolocation: "unsupported"
			}));
			return "unsupported";
		}
		return new Promise((resolve) => {
			navigator.geolocation.getCurrentPosition(() => {
				setPermissions((p) => ({
					...p,
					geolocation: "granted"
				}));
				resolve("granted");
			}, (err) => {
				const status = err.code === err.PERMISSION_DENIED ? "denied" : "prompt";
				setPermissions((p) => ({
					...p,
					geolocation: status
				}));
				resolve(status);
			}, {
				enableHighAccuracy: false,
				timeout: 6e3,
				maximumAge: 6e4
			});
		});
	}, []);
	const requestStoragePermission = (0, import_react.useCallback)(async () => {
		if (!navigator.storage?.persist) {
			setPermissions((p) => ({
				...p,
				storage: "granted"
			}));
			return "granted";
		}
		try {
			const status = await navigator.storage.persist() ? "granted" : "prompt";
			setPermissions((p) => ({
				...p,
				storage: status
			}));
			return status;
		} catch {
			return "prompt";
		}
	}, []);
	const requestAllDevicePermissions = (0, import_react.useCallback)(async () => {
		await requestNotificationPermission();
		await requestCameraAndMicPermissions();
		await requestGeolocationPermission();
		await requestStoragePermission();
	}, [
		requestNotificationPermission,
		requestCameraAndMicPermissions,
		requestGeolocationPermission,
		requestStoragePermission
	]);
	const triggerPwaInstall = (0, import_react.useCallback)(async () => {
		if (!deferredPrompt) return "unavailable";
		await deferredPrompt.prompt();
		if ((await deferredPrompt.userChoice).outcome === "accepted") {
			setDeferredPrompt(null);
			return "installed";
		}
		return "dismissed";
	}, [deferredPrompt]);
	return {
		platform,
		canPromptInstall: Boolean(deferredPrompt),
		isInstalledStandalone,
		permissions,
		refreshPermissions,
		requestNotificationPermission,
		requestCameraAndMicPermissions,
		requestGeolocationPermission,
		requestStoragePermission,
		requestAllDevicePermissions,
		triggerPwaInstall
	};
}
// src/screens/WelcomeScreen.tsx
function WelcomeScreen({ onNavigate, onGoogleLogin, onUsernameLogin, authLoading, authError }) {
	const [showLoginModal, setShowLoginModal] = (0, import_react.useState)(false);
	const [loginMode, setLoginMode] = (0, import_react.useState)("user");
	const [username, setUsername] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [localError, setLocalError] = (0, import_react.useState)(null);
	const [installModalTarget, setInstallModalTarget] = (0, import_react.useState)(null);
	const pwa = usePwaAndPermissions();
	const handleUsernameSubmit = async (e) => {
		e.preventDefault();
		if (!username.trim()) {
			setLocalError("Silakan masukkan username.");
			return;
		}
		setLocalError(null);
		const result = await onUsernameLogin(username.trim(), password, loginMode);
		if (result && !result.ok) {
			setLocalError(result.message || "Username atau password tidak sesuai.");
			return;
		}
		setShowLoginModal(false);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full min-h-screen bg-light-surface dark:bg-dark-surface flex flex-col justify-between md:grid md:grid-cols-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => {
					setLoginMode("staff");
					setLocalError(null);
					setShowLoginModal(true);
				},
				"aria-label": "Login Mitra, Vendor, Marketing, dan Keuangan",
				title: "Login Mitra · Vendor · Marketing · Keuangan",
				className: "fixed md:absolute top-4 left-4 z-20 w-11 h-11 rounded-full inline-flex items-center justify-center bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-sm text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined text-headline-sm",
					"aria-hidden": "true",
					children: "explore"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col md:col-span-7 lg:col-span-7 md:min-h-screen",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "sr-only font-display text-display-lg-mobile",
					children: "Lunea — You Don't Have to be OK."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
					src: LUNEA_IMAGES.welcomeHero,
					fallbackSrc: LUNEA_IMAGES.welcomeHeroFallback,
					alt: "Lunea — You Don't Have to be OK. Ilustrasi logo hati, langit kotak-kotak pastel berawan, dan kucing persia krem di atas selimut rajut",
					fallbackIcon: "favorite",
					fallbackLabel: "Lunea — You Don't Have to be OK.",
					loading: "eager",
					fetchPriority: "high",
					className: "w-full flex-1 min-h-[380px] md:h-full object-cover object-center"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "-mt-6 md:mt-0 relative z-10 md:col-span-5 lg:col-span-5 bg-light-surface dark:bg-dark-surface rounded-t-xl md:rounded-none border-t md:border-t-0 md:border-l border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg md:px-gutter-xl pt-gutter-lg pb-gutter-xl flex flex-col justify-center gap-gutter-md shadow-sm md:shadow-none",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm mx-auto flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden md:flex justify-center mb-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LuneaBrand, { variant: "crest" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-center md:text-left text-pretty max-w-xs md:max-w-none mx-auto md:mx-0",
							children: "Selamat datang di Lunea. Tempat aman untuk bercerita, berbagi, dan menemukan ketenangan bersama."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onNavigate("register"),
							className: "w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change ease-state-change",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-lg whitespace-nowrap",
								children: "Daftar dengan Username"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setLoginMode("user");
								setLocalError(null);
								setShowLoginModal(true);
							},
							className: "w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-lg whitespace-nowrap",
								children: "Login"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-gutter-xs border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 space-y-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center",
								children: "Instal Aplikasi Perangkat & Atur Izin Sistem"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-gutter-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setInstallModalTarget("android"),
									className: "min-h-[48px] px-gutter-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-gutter-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-light-primary dark:text-dark-primary text-title-lg",
										"aria-hidden": "true",
										children: "android"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-left leading-tight",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Download"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-title text-label-md whitespace-nowrap",
											children: "APK Android"
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setInstallModalTarget("ios"),
									className: "min-h-[48px] px-gutter-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-gutter-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined text-light-primary dark:text-dark-primary text-title-lg",
										"aria-hidden": "true",
										children: "phone_iphone"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-left leading-tight",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Download"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-title text-label-md whitespace-nowrap",
											children: "App iOS"
										})]
									})]
								})]
							})]
						}),
						authError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm text-light-error dark:text-dark-error text-center",
							children: authError
						})
					]
				})
			}),
			showLoginModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "login-modal-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								id: "login-modal-title",
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: loginMode === "staff" ? "Login Mitra & Staf Lunea" : "Masuk ke Lunea"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setShowLoginModal(false),
								className: "w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setLoginMode("user");
									setLocalError(null);
								},
								className: `min-h-[38px] rounded-lg font-label text-label-sm transition-colors ${loginMode === "user" ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
								children: "Pengguna"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setLoginMode("staff");
									setLocalError(null);
								},
								className: `min-h-[38px] rounded-lg font-label text-label-sm transition-colors ${loginMode === "staff" ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
								children: "Mitra / Staf"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleUsernameSubmit,
							className: "flex flex-col gap-gutter-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
										children: loginMode === "staff" ? "Username Mitra / Staf" : "Username"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg",
											"aria-hidden": "true",
											children: "person"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: username,
											onChange: (e) => setUsername(e.target.value),
											placeholder: loginMode === "staff" ? "Contoh: vendor_milo" : "Contoh: dreamer123",
											className: "w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex flex-col gap-gutter-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
										children: "Password"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm",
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
								(localError || authError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error dark:text-dark-error",
									children: localError || authError
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-light-primary-container transition-colors",
									children: loginMode === "staff" ? "Masuk ke Portal Mitra / Staf" : "Masuk"
								})
							]
						}),
						loginMode === "user" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-gutter-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
									children: "atau"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: authLoading,
							onClick: () => {
								onGoogleLogin().then(() => setShowLoginModal(false));
							},
							className: "w-full min-h-[44px] py-gutter-sm px-gutter-lg rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md inline-flex items-center justify-center gap-gutter-sm hover:bg-light-secondary-container transition-colors",
							children: [authLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, { size: "xs" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-md",
								"aria-hidden": "true",
								children: "account_circle"
							}), authLoading ? "Menghubungkan..." : "Masuk dengan Google (Sinkron Cloud)"]
						})] })
					]
				})
			}),
			installModalTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeviceInstallModal, {
				initialTarget: installModalTarget,
				platform: pwa.platform,
				canPromptInstall: pwa.canPromptInstall,
				isInstalledStandalone: pwa.isInstalledStandalone,
				permissions: pwa.permissions,
				onRequestAllPermissions: pwa.requestAllDevicePermissions,
				onRequestNotification: pwa.requestNotificationPermission,
				onRequestCameraMic: pwa.requestCameraAndMicPermissions,
				onRequestGeolocation: pwa.requestGeolocationPermission,
				onRequestStorage: pwa.requestStoragePermission,
				onTriggerPwaInstall: pwa.triggerPwaInstall,
				onClose: () => setInstallModalTarget(null)
			})
		]
	});
}
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// src/App.tsx
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
var AdminScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./AdminScreen-Bj5AICFE.js").then((m) => ({ default: m.AdminScreen })), __vite__mapDeps([0,1,2,3,4])));
var BerandaScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./BerandaScreen-BzmRMME6.js").then((m) => ({ default: m.BerandaScreen })), __vite__mapDeps([5,1,2,6,7,4])));
var DiaryScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./DiaryScreen-IS0L9lXF.js").then((m) => ({ default: m.DiaryScreen })), __vite__mapDeps([8,1,2,7,4,9])));
var EloraScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./EloraScreen-Cb7aFSzN.js").then((m) => ({ default: m.EloraScreen })), __vite__mapDeps([10,1,2,9,6])));
var KaraokeScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./KaraokeScreen-BkDerQO1.js").then((m) => ({ default: m.KaraokeScreen })), __vite__mapDeps([11,1,2,12,13,6])));
var PetsScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./PetsScreen-C2YbrMYT.js").then((m) => ({ default: m.PetsScreen })), __vite__mapDeps([14,1,2,4])));
var PetshopScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./PetshopScreen-B14SZmiy.js").then((m) => ({ default: m.PetshopScreen })), __vite__mapDeps([15,1,2,16,3,4])));
var PodcastScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./PodcastScreen-B392RAjV.js").then((m) => ({ default: m.PodcastScreen })), __vite__mapDeps([17,1,2,12,13,6])));
var ProfilScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./ProfilScreen-DeeJXn2X.js").then((m) => ({ default: m.ProfilScreen })), __vite__mapDeps([18,1,2,13])));
var RegisterScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./RegisterScreen-CsiZBMbI.js").then((m) => ({ default: m.RegisterScreen })), __vite__mapDeps([19,1,2])));
var TantanganScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./TantanganScreen-gOIZSWsF.js").then((m) => ({ default: m.TantanganScreen })), __vite__mapDeps([20,1,2,7])));
var VendorPetshopScreen = (0, import_react.lazy)(() => __vitePreload(() => import("./VendorPetshopScreen-C9jSgoie.js").then((m) => ({ default: m.VendorPetshopScreen })), __vite__mapDeps([21,1,2,16,3,4])));
var STORAGE_KEY = "lunea_app_state_v1";
var THEME_STORAGE_KEY = "lunea_dark_mode_v1";
var DEFAULT_USER = {
	uid: "local-dreamer",
	username: "dreamer123",
	displayName: "Dreamer",
	bio: "Terus melangkah...",
	avatarId: "cat",
	kindnessPoints: 145,
	postsCount: 24,
	followersCount: 428,
	followingCount: 392,
	role: "user",
	email: null,
	isCloudSynced: false,
	notifDaily: true,
	notifCommunity: true
};
var INITIAL_ELORA_GREETING = {
	id: "elora-welcome-1",
	role: "model",
	text: "Hai! Aku Elora. Bagaimana perasaanmu hari ini? Ceritakan apa saja yang sedang ada di pikiranmu, aku di sini untuk mendengarkan tanpa menghakimi.",
	timeLabel: "Sekarang"
};
function mergeById(primary, fallback) {
	const seen = new Set(primary.map((item) => item.id));
	return [...primary, ...fallback.filter((item) => !seen.has(item.id))];
}
function nowTimeLabel() {
	return (/* @__PURE__ */ new Date()).toLocaleTimeString("id-ID", {
		hour: "2-digit",
		minute: "2-digit"
	});
}
function getOrCreateVisitorId() {
	try {
		const existing = sessionStorage.getItem("lunea_visitor_id_v1");
		if (existing) return existing;
		const generated = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		sessionStorage.setItem("lunea_visitor_id_v1", generated);
		return generated;
	} catch {
		return `vis-${Date.now()}`;
	}
}
function loadLocalSnapshot() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		return JSON.parse(raw);
	} catch {
		return {};
	}
}
function App() {
	const initialSnapshot = (0, import_react.useMemo)(() => loadLocalSnapshot(), []);
	const [isDark, setIsDark] = (0, import_react.useState)(() => {
		try {
			return localStorage.getItem(THEME_STORAGE_KEY) === "true";
		} catch {
			return false;
		}
	});
	const [deepLinkProductId, setDeepLinkProductId] = (0, import_react.useState)(() => {
		try {
			return new URLSearchParams(window.location.search).get("product");
		} catch {
			return null;
		}
	});
	const [currentScreen, setCurrentScreen] = (0, import_react.useState)(() => {
		try {
			if (new URLSearchParams(window.location.search).get("product")) return "petshop";
		} catch {}
		return initialSnapshot.isSignedInLocally && initialSnapshot.currentScreen ? initialSnapshot.currentScreen : "welcome";
	});
	const [tantanganTab, setTantanganTab] = (0, import_react.useState)("tantangan");
	const [isSignedInLocally, setIsSignedInLocally] = (0, import_react.useState)(Boolean(initialSnapshot.isSignedInLocally));
	const [authLoading, setAuthLoading] = (0, import_react.useState)(false);
	const [cloudHydrating, setCloudHydrating] = (0, import_react.useState)(false);
	const [authError, setAuthError] = (0, import_react.useState)(null);
	const [eloraGuardianNotice, setEloraGuardianNotice] = (0, import_react.useState)(null);
	const guardianTimerRef = (0, import_react.useRef)(null);
	const showEloraGuardianNotice = (0, import_react.useCallback)((reason) => {
		setEloraGuardianNotice(reason || "Elora memfilter konten ini karena mengandung kata kasar, kotor, cacian, perundungan, atau ujaran kebencian.");
		if (guardianTimerRef.current) window.clearTimeout(guardianTimerRef.current);
		guardianTimerRef.current = window.setTimeout(() => {
			setEloraGuardianNotice(null);
		}, 6500);
	}, []);
	const ensureSafePublicContent = (0, import_react.useCallback)(async (text, context) => {
		const check = await moderateTextViaServer(text, context);
		if (!check.allowed) {
			showEloraGuardianNotice(check.reason);
			return false;
		}
		return true;
	}, [showEloraGuardianNotice]);
	const [user, setUser] = (0, import_react.useState)(() => initialSnapshot.user || DEFAULT_USER);
	const [diaries, setDiaries] = (0, import_react.useState)(() => initialSnapshot.diaries || INITIAL_DIARIES);
	const [posts, setPosts] = (0, import_react.useState)(() => initialSnapshot.posts || INITIAL_POSTS);
	const [poll, setPoll] = (0, import_react.useState)(() => initialSnapshot.poll || INITIAL_POLL);
	const [pets, setPets] = (0, import_react.useState)(() => initialSnapshot.pets || INITIAL_PETS);
	const [adoptionRequests, setAdoptionRequests] = (0, import_react.useState)(() => initialSnapshot.adoptionRequests || []);
	const [podcasts, setPodcasts] = (0, import_react.useState)(() => initialSnapshot.podcasts || INITIAL_PODCASTS);
	const [activePodcastId, setActivePodcastId] = (0, import_react.useState)(() => (initialSnapshot.podcasts || INITIAL_PODCASTS)[0]?.id || "pod-seed-1");
	const [podcastMessages, setPodcastMessages] = (0, import_react.useState)(() => initialSnapshot.podcastMessages || INITIAL_PODCAST_MESSAGES);
	const [wsJoinRequests, setWsJoinRequests] = (0, import_react.useState)([]);
	const [cloudJoinRequests, setCloudJoinRequests] = (0, import_react.useState)([]);
	const podcastJoinRequests = (0, import_react.useMemo)(() => {
		const byId = /* @__PURE__ */ new Map();
		cloudJoinRequests.forEach((r) => byId.set(r.id, r));
		wsJoinRequests.forEach((r) => {
			if (!byId.has(r.id)) byId.set(r.id, r);
		});
		return Array.from(byId.values());
	}, [cloudJoinRequests, wsJoinRequests]);
	const [playlists, setPlaylists] = (0, import_react.useState)(() => initialSnapshot.playlists || INITIAL_KARAOKE_PLAYLISTS);
	const [activeKaraokePlaylistId, setActiveKaraokePlaylistId] = (0, import_react.useState)(null);
	const [karaokeRooms, setKaraokeRooms] = (0, import_react.useState)(INITIAL_KARAOKE_ROOMS);
	const [activeKaraokeRoomId, setActiveKaraokeRoomId] = (0, import_react.useState)(null);
	const [wsKaraokeDuetRequests, setWsKaraokeDuetRequests] = (0, import_react.useState)([]);
	const [cloudKaraokeDuetRequests, setCloudKaraokeDuetRequests] = (0, import_react.useState)([]);
	const karaokeDuetRequests = (0, import_react.useMemo)(() => {
		const byId = /* @__PURE__ */ new Map();
		cloudKaraokeDuetRequests.forEach((r) => byId.set(r.id, r));
		wsKaraokeDuetRequests.forEach((r) => {
			if (!byId.has(r.id)) byId.set(r.id, r);
		});
		return Array.from(byId.values());
	}, [cloudKaraokeDuetRequests, wsKaraokeDuetRequests]);
	const [reports, setReports] = (0, import_react.useState)(() => initialSnapshot.reports || INITIAL_REPORTS);
	const [adminUsers, setAdminUsers] = (0, import_react.useState)(ADMIN_USER_LIST);
	const [adoptionSettings, setAdoptionSettings] = (0, import_react.useState)(() => initialSnapshot.adoptionSettings || INITIAL_ADOPTION_SETTINGS);
	const [petshopProducts, setPetshopProducts] = (0, import_react.useState)(() => initialSnapshot.petshopProducts || INITIAL_PETSHOP_PRODUCTS);
	const [petshopSettings, setPetshopSettings] = (0, import_react.useState)(() => initialSnapshot.petshopSettings || INITIAL_PETSHOP_SETTINGS);
	const [petshopOrders, setPetshopOrders] = (0, import_react.useState)(() => initialSnapshot.petshopOrders || []);
	const [christmasSettings, setChristmasSettings] = (0, import_react.useState)(() => initialSnapshot.christmasSettings || INITIAL_CHRISTMAS_SETTINGS);
	const [notifications, setNotifications] = (0, import_react.useState)(() => initialSnapshot.notifications || INITIAL_NOTIFICATIONS);
	const [eloraMessages, setEloraMessages] = (0, import_react.useState)(() => initialSnapshot.eloraMessages || [INITIAL_ELORA_GREETING]);
	const [eloraSending, setEloraSending] = (0, import_react.useState)(false);
	const [eloraError, setEloraError] = (0, import_react.useState)(null);
	const [adminAnalytics, setAdminAnalytics] = (0, import_react.useState)(null);
	const [analyticsLoading, setAnalyticsLoading] = (0, import_react.useState)(false);
	const [staffAccounts, setStaffAccounts] = (0, import_react.useState)([]);
	const [staffAccountsLoading, setStaffAccountsLoading] = (0, import_react.useState)(false);
	const [spotlightOffer, setSpotlightOffer] = (0, import_react.useState)(null);
	const [spotlightFeedback, setSpotlightFeedback] = (0, import_react.useState)(null);
	const [showBirthdaySplash, setShowBirthdaySplash] = (0, import_react.useState)(false);
	const [personalSchedules, setPersonalSchedules] = (0, import_react.useState)(() => initialSnapshot.personalSchedules || []);
	const [scheduleTickNow, setScheduleTickNow] = (0, import_react.useState)(() => /* @__PURE__ */ new Date());
	const [showScheduleReminderModal, setShowScheduleReminderModal] = (0, import_react.useState)(false);
	const visitorIdRef = (0, import_react.useRef)(getOrCreateVisitorId());
	const staffSessionTokenRef = (0, import_react.useRef)(null);
	const pendingRegistrationRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!isSignedInLocally || currentScreen === "welcome" || currentScreen === "register") return;
		const birthDate = user.birthDate;
		if (!birthDate || !isBirthdayCelebrationActive(birthDate)) return;
		if (hasSeenBirthdaySplashThisSession(user.uid, birthDate)) return;
		markBirthdaySplashSeenThisSession(user.uid, birthDate);
		setShowBirthdaySplash(true);
	}, [
		isSignedInLocally,
		currentScreen,
		user.uid,
		user.birthDate
	]);
	(0, import_react.useEffect)(() => {
		if (!isSignedInLocally) return;
		setScheduleTickNow(/* @__PURE__ */ new Date());
		const intervalId = window.setInterval(() => {
			setScheduleTickNow(/* @__PURE__ */ new Date());
		}, 6e4);
		return () => window.clearInterval(intervalId);
	}, [isSignedInLocally]);
	const activeScheduleReminders = (0, import_react.useMemo)(() => getActiveEloraScheduleReminders(personalSchedules, scheduleTickNow), [personalSchedules, scheduleTickNow]);
	(0, import_react.useEffect)(() => {
		if (!isSignedInLocally || user.staffRole || !user.username) return;
		saveLocalAccountSchedules(user.username, personalSchedules);
	}, [
		isSignedInLocally,
		user.staffRole,
		user.username,
		personalSchedules
	]);
	(0, import_react.useEffect)(() => {
		if (!isSignedInLocally || currentScreen === "welcome" || currentScreen === "register" || activeScheduleReminders.length === 0) return;
		const todayStr = toLocalIsoDate(scheduleTickNow);
		setNotifications((prev) => {
			const existingIds = new Set(prev.map((n) => n.id));
			const newNotifs = [];
			for (const rem of activeScheduleReminders) {
				const notifId = `sched-rem-${rem.schedule.id}-${todayStr}`;
				if (!existingIds.has(notifId)) newNotifs.push({
					id: notifId,
					title: `Pengingat Elora: ${rem.schedule.title}`,
					body: rem.eloraMessage,
					timeLabel: rem.timingLabel,
					read: false,
					targetScreen: "profil"
				});
			}
			return newNotifs.length > 0 ? [...newNotifs, ...prev] : prev;
		});
		if (showBirthdaySplash) return;
		const storageKey = `lunea_sched_rem_${user.uid || user.username}_${todayStr}`;
		let seenTokens = [];
		try {
			const raw = sessionStorage.getItem(storageKey);
			if (raw) seenTokens = JSON.parse(raw);
		} catch {
			seenTokens = [];
		}
		const seenSet = new Set(seenTokens);
		if (activeScheduleReminders.some((rem) => !seenSet.has(`${rem.schedule.id}:${rem.urgency}`))) {
			const nextSeen = Array.from(/* @__PURE__ */ new Set([...seenTokens, ...activeScheduleReminders.map((rem) => `${rem.schedule.id}:${rem.urgency}`)]));
			try {
				sessionStorage.setItem(storageKey, JSON.stringify(nextSeen));
			} catch {}
			setShowScheduleReminderModal(true);
		}
	}, [
		isSignedInLocally,
		currentScreen,
		showBirthdaySplash,
		activeScheduleReminders,
		scheduleTickNow,
		user.uid,
		user.username
	]);
	(0, import_react.useEffect)(() => {
		document.documentElement.classList.toggle("dark", isDark);
		try {
			localStorage.setItem(THEME_STORAGE_KEY, String(isDark));
		} catch {}
	}, [isDark]);
	const latestSnapshotRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const snapshot = {
			isSignedInLocally,
			currentScreen,
			user,
			diaries,
			posts,
			poll,
			pets,
			adoptionRequests,
			podcasts,
			podcastMessages,
			playlists,
			reports,
			adoptionSettings,
			petshopProducts,
			petshopSettings,
			petshopOrders,
			notifications,
			eloraMessages: eloraMessages.slice(-40),
			personalSchedules,
			christmasSettings
		};
		latestSnapshotRef.current = snapshot;
		const timerId = window.setTimeout(() => {
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
			} catch {}
		}, 650);
		return () => window.clearTimeout(timerId);
	}, [
		isSignedInLocally,
		currentScreen,
		user,
		diaries,
		posts,
		poll,
		pets,
		adoptionRequests,
		podcasts,
		podcastMessages,
		playlists,
		reports,
		adoptionSettings,
		petshopProducts,
		petshopSettings,
		petshopOrders,
		notifications,
		eloraMessages,
		personalSchedules,
		christmasSettings
	]);
	(0, import_react.useEffect)(() => {
		const flushSnapshot = () => {
			if (!latestSnapshotRef.current) return;
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(latestSnapshotRef.current));
			} catch {}
		};
		window.addEventListener("pagehide", flushSnapshot);
		const idleTimer = window.setTimeout(() => {
			__vitePreload(() => import("./BerandaScreen-BzmRMME6.js"), __vite__mapDeps([5,1,2,6,7,4]));
		}, 1200);
		return () => {
			window.removeEventListener("pagehide", flushSnapshot);
			window.clearTimeout(idleTimer);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		fetch("/api/payment-qris").then((r) => r.ok ? r.json() : null).then((data) => {
			if (!data || cancelled) return;
			if (data.qrisConfig || data.petshopSettings) setPetshopSettings((prev) => ({
				...prev,
				...data.petshopSettings || {},
				adminQrisImageDataUrl: data.qrisConfig?.adminPetshopQrisDataUrl ?? prev.adminQrisImageDataUrl,
				vendorQrisImageDataUrl: data.qrisConfig?.vendorPetshopQrisDataUrl ?? prev.vendorQrisImageDataUrl
			}));
			if (data.qrisConfig || data.adoptionSettings) setAdoptionSettings((prev) => ({
				...prev,
				...data.adoptionSettings || {},
				adminQrisImageDataUrl: data.qrisConfig?.adminAdoptionQrisDataUrl ?? prev.adminQrisImageDataUrl
			}));
			if (data.christmasSettings) setChristmasSettings((prev) => ({
				...prev,
				...data.christmasSettings
			}));
			if (Array.isArray(data.products) && data.products.length > 0) setPetshopProducts((prev) => mergeById(data.products, prev));
			if (Array.isArray(data.orders) && data.orders.length > 0) setPetshopOrders((prev) => mergeById(data.orders, prev));
		}).catch(() => {});
		return () => {
			cancelled = true;
		};
	}, []);
	const ensureAdminOrStaffToken = (0, import_react.useCallback)(async () => {
		if (staffSessionTokenRef.current) return staffSessionTokenRef.current;
		try {
			const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : void 0;
			const res = await fetch("/api/staff/admin-session", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(idToken ? { idToken } : { previewAdminMode: true })
			});
			if (!res.ok) return null;
			const payload = await res.json();
			if (payload.token) {
				staffSessionTokenRef.current = payload.token;
				return payload.token;
			}
		} catch {}
		return null;
	}, []);
	const handleRefreshStaffAccounts = (0, import_react.useCallback)(async () => {
		setStaffAccountsLoading(true);
		try {
			const token = await ensureAdminOrStaffToken();
			if (!token) return;
			const res = await fetch("/api/staff/accounts", { headers: { Authorization: `Bearer ${token}` } });
			if (!res.ok) return;
			const payload = await res.json();
			if (Array.isArray(payload.items)) setStaffAccounts(payload.items);
		} finally {
			setStaffAccountsLoading(false);
		}
	}, [ensureAdminOrStaffToken]);
	const handleCreateStaffAccount = async (payload) => {
		const token = await ensureAdminOrStaffToken();
		if (!token) return {
			ok: false,
			error: "Sesi Admin belum terverifikasi. Masuk sebagai Admin terlebih dahulu."
		};
		try {
			const res = await fetch("/api/staff/accounts", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`
				},
				body: JSON.stringify(payload)
			});
			const data = await res.json();
			if (!res.ok || !data.item) return {
				ok: false,
				error: data.error || "Gagal membuat akun mitra/staf."
			};
			setStaffAccounts((prev) => [data.item, ...prev.filter((a) => a.id !== data.item.id)]);
			return { ok: true };
		} catch (err) {
			return {
				ok: false,
				error: err instanceof Error ? err.message : "Gagal menghubungi server."
			};
		}
	};
	const handleUpdateStaffAccount = async (accountId, updates) => {
		const token = await ensureAdminOrStaffToken();
		if (!token) return {
			ok: false,
			error: "Sesi Admin belum terverifikasi."
		};
		try {
			const res = await fetch(`/api/staff/accounts/${encodeURIComponent(accountId)}`, {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`
				},
				body: JSON.stringify(updates)
			});
			const data = await res.json();
			if (!res.ok || !data.item) return {
				ok: false,
				error: data.error || "Gagal memperbarui akun mitra/staf."
			};
			setStaffAccounts((prev) => prev.map((a) => a.id === accountId ? data.item : a));
			return { ok: true };
		} catch (err) {
			return {
				ok: false,
				error: err instanceof Error ? err.message : "Gagal menghubungi server."
			};
		}
	};
	const handleDeleteStaffAccount = async (accountId) => {
		const token = await ensureAdminOrStaffToken();
		if (!token) return {
			ok: false,
			error: "Sesi Admin belum terverifikasi."
		};
		try {
			const res = await fetch(`/api/staff/accounts/${encodeURIComponent(accountId)}`, {
				method: "DELETE",
				headers: { Authorization: `Bearer ${token}` }
			});
			if (!res.ok) return {
				ok: false,
				error: (await res.json()).error || "Gagal menghapus akun."
			};
			setStaffAccounts((prev) => prev.filter((a) => a.id !== accountId));
			return { ok: true };
		} catch (err) {
			return {
				ok: false,
				error: err instanceof Error ? err.message : "Gagal menghubungi server."
			};
		}
	};
	const hydrateCloudWorkspace = (0, import_react.useCallback)(async (uid, isAdminUser) => {
		const [cloudDiaries, cloudElora, communityData, cloudSchedules] = await Promise.all([
			loadUserAndPublicDiariesFromFirestore(uid),
			loadEloraMessagesFromFirestore(uid),
			loadCommunityDataFromFirestore(uid, isAdminUser),
			loadPersonalSchedulesFromFirestore(uid)
		]);
		if (cloudDiaries.length > 0) setDiaries((prev) => mergeById(cloudDiaries, prev));
		if (cloudElora.length > 0) setEloraMessages([INITIAL_ELORA_GREETING, ...cloudElora]);
		if (cloudSchedules.length > 0) setPersonalSchedules((prev) => mergeById(cloudSchedules, prev));
		if (communityData.posts.length > 0) setPosts((prev) => mergeById(communityData.posts, prev));
		if (communityData.poll) setPoll(communityData.poll);
		if (communityData.pets.length > 0) setPets((prev) => mergeById(communityData.pets, prev));
		if (communityData.adoptionRequests.length > 0) setAdoptionRequests((prev) => mergeById(communityData.adoptionRequests, prev));
		if (communityData.podcasts.length > 0) {
			setPodcasts((prev) => mergeById(communityData.podcasts, prev));
			setActivePodcastId(communityData.podcasts[0].id);
		}
		if (communityData.playlists.length > 0) setPlaylists((prev) => mergeById(communityData.playlists, prev));
		if (communityData.reports.length > 0) setReports((prev) => mergeById(communityData.reports, prev));
		if (communityData.adminUsers.length > 0) setAdminUsers(communityData.adminUsers);
		if (communityData.settings) setAdoptionSettings(communityData.settings);
		if (communityData.petshopProducts.length > 0) setPetshopProducts((prev) => mergeById(communityData.petshopProducts, prev));
		if (communityData.petshopSettings) setPetshopSettings(communityData.petshopSettings);
		if (communityData.petshopOrders.length > 0) setPetshopOrders((prev) => mergeById(communityData.petshopOrders, prev));
		if (communityData.christmasSettings) setChristmasSettings(communityData.christmasSettings);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!auth) return;
		testConnection();
		const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
			if (!firebaseUser) return;
			try {
				const overrides = pendingRegistrationRef.current || void 0;
				pendingRegistrationRef.current = null;
				const profile = await ensureUserProfileInFirestore(firebaseUser.uid, firebaseUser.email, overrides);
				const isAdminUser = profile.role === "admin" || Boolean(firebaseUser.email && firebaseUser.email.toLowerCase() === "gupistar.qris@gmail.com".toLowerCase() && firebaseUser.emailVerified);
				const resolvedProfile = {
					...profile,
					role: isAdminUser ? "admin" : profile.role,
					isCloudSynced: true
				};
				setUser(resolvedProfile);
				setIsSignedInLocally(true);
				setCloudHydrating(true);
				try {
					await hydrateCloudWorkspace(firebaseUser.uid, isAdminUser);
				} finally {
					setCloudHydrating(false);
				}
				setCurrentScreen((prev) => prev === "welcome" || prev === "register" ? "beranda" : prev);
			} catch (err) {
				setCloudHydrating(false);
				console.error("Auth hydration error:", err);
			}
		});
		return () => unsubscribe();
	}, [hydrateCloudWorkspace]);
	(0, import_react.useEffect)(() => {
		if (currentScreen !== "podcast" || !user.isCloudSynced || !activePodcastId) return;
		const unsub = subscribeToPodcastMessages(activePodcastId, (cloudMsgs) => {
			if (cloudMsgs.length === 0) return;
			setPodcastMessages((prev) => {
				return [...prev.filter((m) => m.podcastId !== activePodcastId), ...cloudMsgs];
			});
		});
		return () => unsub();
	}, [
		currentScreen,
		user.isCloudSynced,
		activePodcastId
	]);
	(0, import_react.useEffect)(() => {
		if (currentScreen !== "podcast") return;
		const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/podcast-room?podcastId=all`;
		let ws = null;
		let disposed = false;
		try {
			ws = new WebSocket(wsUrl);
			ws.onmessage = (event) => {
				if (disposed) return;
				try {
					const msg = JSON.parse(String(event.data));
					if (msg.type === "podcasts:sync" && Array.isArray(msg.items)) {
						const serverRooms = msg.items.map((item) => ({
							...item,
							isMine: item.hostId === user.uid
						}));
						setPodcasts((prev) => mergeById(serverRooms, prev));
					} else if (msg.type === "joinRequests:syncAll" && Array.isArray(msg.items)) setWsJoinRequests(msg.items);
				} catch {}
			};
		} catch {}
		const unsubCloudPodcasts = user.isCloudSynced && auth?.currentUser ? subscribeToPodcasts(auth?.currentUser.uid, (cloudPods) => {
			setPodcasts((prev) => mergeById(cloudPods, prev));
		}) : () => {};
		return () => {
			disposed = true;
			unsubCloudPodcasts();
			try {
				ws?.close();
			} catch {}
		};
	}, [
		currentScreen,
		user.isCloudSynced,
		user.uid
	]);
	const ownedCloudPodcastIdsKey = (0, import_react.useMemo)(() => podcasts.filter((p) => (p.hostId === user.uid || p.isMine) && !p.id.startsWith("pod-seed") && !p.id.startsWith("pod-sched") && !p.id.startsWith("pod-mine") && !p.id.includes("-local-")).map((p) => p.id).join(","), [podcasts, user.uid]);
	(0, import_react.useEffect)(() => {
		if (currentScreen !== "podcast" || !user.isCloudSynced || !auth?.currentUser) return;
		const uid = auth?.currentUser.uid;
		const roomIds = /* @__PURE__ */ new Set();
		if (activePodcastId) roomIds.add(activePodcastId);
		ownedCloudPodcastIdsKey.split(",").filter(Boolean).forEach((id) => roomIds.add(id));
		const unsubs = [];
		for (const roomId of roomIds) {
			const pod = podcasts.find((p) => p.id === roomId);
			const unsub = subscribeToPodcastJoinRequests(roomId, uid, Boolean(pod && (pod.hostId === uid || pod.isMine || user.role === "admin")), (items) => {
				setCloudJoinRequests((prev) => {
					const others = prev.filter((r) => r.podcastId !== roomId);
					return [...items, ...others];
				});
			}, pod?.hostId);
			unsubs.push(unsub);
		}
		return () => {
			unsubs.forEach((u) => u());
		};
	}, [
		currentScreen,
		activePodcastId,
		ownedCloudPodcastIdsKey,
		user.isCloudSynced,
		user.role
	]);
	(0, import_react.useEffect)(() => {
		if (currentScreen !== "karaoke") return;
		const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/karaoke-rooms`;
		let ws = null;
		let disposed = false;
		try {
			ws = new WebSocket(wsUrl);
			ws.onmessage = (event) => {
				if (disposed) return;
				try {
					const msg = JSON.parse(String(event.data));
					if (msg.type === "karaokeRooms:sync" && Array.isArray(msg.items)) {
						const serverRooms = msg.items.map((item) => ({
							...item,
							isMine: item.hostId === user.uid
						}));
						setKaraokeRooms((prev) => mergeById(serverRooms, prev.filter((r) => !r.id.startsWith("kar-room-"))));
					} else if (msg.type === "karaokeDuetRequests:syncAll" && Array.isArray(msg.items)) setWsKaraokeDuetRequests(msg.items);
				} catch {}
			};
		} catch {}
		const unsubCloudRooms = user.isCloudSynced && auth?.currentUser ? subscribeToKaraokeRooms(auth?.currentUser.uid, (cloudRooms) => {
			setKaraokeRooms((prev) => mergeById(cloudRooms, prev));
		}) : () => {};
		return () => {
			disposed = true;
			unsubCloudRooms();
			try {
				ws?.close();
			} catch {}
		};
	}, [
		currentScreen,
		user.isCloudSynced,
		user.uid
	]);
	const ownedCloudKaraokeRoomIdsKey = (0, import_react.useMemo)(() => karaokeRooms.filter((r) => (r.hostId === user.uid || r.isMine) && !r.id.startsWith("kar-room-") && !r.id.includes("-local-")).map((r) => r.id).join(","), [karaokeRooms, user.uid]);
	(0, import_react.useEffect)(() => {
		if (currentScreen !== "karaoke" || !user.isCloudSynced || !auth?.currentUser) return;
		const uid = auth?.currentUser.uid;
		const roomIds = /* @__PURE__ */ new Set();
		if (activeKaraokeRoomId) roomIds.add(activeKaraokeRoomId);
		ownedCloudKaraokeRoomIdsKey.split(",").filter(Boolean).forEach((id) => roomIds.add(id));
		const unsubs = [];
		for (const roomId of roomIds) {
			const room = karaokeRooms.find((r) => r.id === roomId);
			const unsub = subscribeToKaraokeDuetRequests(roomId, uid, Boolean(room && (room.hostId === uid || room.isMine || user.role === "admin")), (items) => {
				setCloudKaraokeDuetRequests((prev) => {
					const others = prev.filter((r) => r.roomId !== roomId);
					return [...items, ...others];
				});
			}, room?.hostId);
			unsubs.push(unsub);
		}
		return () => {
			unsubs.forEach((u) => u());
		};
	}, [
		currentScreen,
		activeKaraokeRoomId,
		ownedCloudKaraokeRoomIdsKey,
		user.isCloudSynced,
		user.role
	]);
	(0, import_react.useEffect)(() => {
		const visitorId = visitorIdRef.current;
		fetch("/api/analytics/visit", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				visitorId,
				uid: user.uid,
				displayName: isSignedInLocally ? user.displayName : "Tamu Lunea",
				username: isSignedInLocally ? user.username : "tamu",
				screen: currentScreen,
				isAuthenticated: Boolean(user.isCloudSynced)
			})
		}).catch(() => {});
		const handlePageHide = () => {
			try {
				const blob = new Blob([JSON.stringify({ visitorId })], { type: "application/json" });
				navigator.sendBeacon("/api/analytics/offline", blob);
			} catch {}
		};
		window.addEventListener("pagehide", handlePageHide);
		return () => window.removeEventListener("pagehide", handlePageHide);
	}, []);
	const latestPresenceRef = (0, import_react.useRef)({
		uid: user.uid,
		displayName: isSignedInLocally ? user.displayName : "Tamu Lunea",
		username: isSignedInLocally ? user.username : "tamu",
		screen: currentScreen,
		isAuthenticated: Boolean(user.isCloudSynced)
	});
	latestPresenceRef.current = {
		uid: user.uid,
		displayName: isSignedInLocally ? user.displayName : "Tamu Lunea",
		username: isSignedInLocally ? user.username : "tamu",
		screen: currentScreen,
		isAuthenticated: Boolean(user.isCloudSynced)
	};
	(0, import_react.useEffect)(() => {
		const sendHeartbeat = () => {
			const p = latestPresenceRef.current;
			fetch("/api/analytics/heartbeat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					visitorId: visitorIdRef.current,
					...p
				})
			}).catch(() => {});
		};
		sendHeartbeat();
		const intervalId = window.setInterval(sendHeartbeat, 25e3);
		return () => window.clearInterval(intervalId);
	}, []);
	(0, import_react.useEffect)(() => {
		const timerId = window.setTimeout(() => {
			const p = latestPresenceRef.current;
			fetch("/api/analytics/heartbeat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					visitorId: visitorIdRef.current,
					...p
				})
			}).catch(() => {});
			if (auth?.currentUser && user.isCloudSynced) updateUserPresenceInFirestore(auth?.currentUser.uid, true, currentScreen);
		}, 600);
		return () => window.clearTimeout(timerId);
	}, [currentScreen, user.isCloudSynced]);
	const refreshAdminAnalytics = (0, import_react.useCallback)(async () => {
		setAnalyticsLoading(true);
		try {
			const [analyticsRes, cloudUsers] = await Promise.all([fetch("/api/analytics/admin").then((r) => r.ok ? r.json() : null), auth?.currentUser && user.role === "admin" ? loadAdminUsersFromFirestore().catch(() => []) : Promise.resolve([])]);
			if (analyticsRes) setAdminAnalytics(analyticsRes);
			if (cloudUsers.length > 0) setAdminUsers(cloudUsers);
		} catch {} finally {
			setAnalyticsLoading(false);
		}
	}, [user.role]);
	const handleNavigate = (screen, options) => {
		if (options?.tantanganTab) setTantanganTab(options.tantanganTab);
		setCurrentScreen(screen);
		window.scrollTo({
			top: 0,
			behavior: "smooth"
		});
	};
	const handleGoogleLogin = async () => {
		setAuthLoading(true);
		setAuthError(null);
		try {
			await signInWithGoogle();
			setIsSignedInLocally(true);
			handleNavigate("beranda");
		} catch (err) {
			setAuthError(err instanceof Error ? err.message : "Gagal masuk dengan Google. Silakan coba lagi.");
		} finally {
			setAuthLoading(false);
		}
	};
	const handleUsernameLogin = async (rawUsername, rawPassword, mode = "user") => {
		if (mode === "staff") try {
			const res = await fetch("/api/staff/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					username: rawUsername.trim(),
					password: rawPassword
				})
			});
			const data = await res.json();
			if (!res.ok || !data.token || !data.account) return {
				ok: false,
				message: data.error || "Username atau kata sandi mitra/staf tidak cocok."
			};
			staffSessionTokenRef.current = data.token;
			setAuthError(null);
			setUser({
				...DEFAULT_USER,
				uid: data.account.id,
				username: data.account.username,
				displayName: data.account.displayName,
				bio: `${data.account.divisionName}${data.account.notes ? ` · ${data.account.notes}` : ""}`,
				role: "user",
				staffRole: data.account.role,
				staffAccountId: data.account.id,
				divisionName: data.account.divisionName,
				isCloudSynced: false
			});
			setIsSignedInLocally(true);
			handleNavigate("vendor");
			return { ok: true };
		} catch {
			return {
				ok: false,
				message: "Gagal terhubung ke server autentikasi mitra."
			};
		}
		const clean = sanitizeUsername(rawUsername);
		if (!await verifyLocalAccountPassword(clean, rawPassword)) return {
			ok: false,
			message: "Password tidak sesuai untuk username ini."
		};
		staffSessionTokenRef.current = null;
		setAuthError(null);
		const localMeta = getLocalAccountProfileMeta(clean);
		setUser((prev) => ({
			...prev,
			username: clean,
			displayName: localMeta?.displayName || (prev.username === clean && prev.displayName ? prev.displayName : clean.charAt(0).toUpperCase() + clean.slice(1)),
			email: localMeta?.email !== void 0 ? localMeta.email || null : prev.email,
			birthDate: localMeta?.birthDate !== void 0 ? localMeta.birthDate || void 0 : prev.birthDate,
			staffRole: void 0,
			staffAccountId: void 0,
			divisionName: void 0,
			isCloudSynced: Boolean(auth?.currentUser)
		}));
		const savedLocalSchedules = getLocalAccountSchedules(clean);
		if (savedLocalSchedules) setPersonalSchedules(savedLocalSchedules);
		setIsSignedInLocally(true);
		handleNavigate("beranda");
		return { ok: true };
	};
	const handleCompleteRegistration = async (data) => {
		setAuthError(null);
		const cleanUsername = sanitizeUsername(data.username);
		const cleanEmail = data.email?.trim() || null;
		const cleanBirthDate = data.birthDate?.trim() || "";
		if (data.password) await saveLocalAccountPassword(cleanUsername, data.password);
		saveLocalAccountProfileMeta(cleanUsername, {
			displayName: data.displayName,
			email: cleanEmail,
			birthDate: cleanBirthDate
		});
		if (data.syncGoogle) {
			setAuthLoading(true);
			pendingRegistrationRef.current = {
				username: cleanUsername,
				displayName: data.displayName,
				email: cleanEmail || void 0,
				birthDate: cleanBirthDate || void 0,
				avatarId: data.avatarId
			};
			try {
				await signInWithGoogle();
				setIsSignedInLocally(true);
				handleNavigate("beranda");
			} catch (err) {
				pendingRegistrationRef.current = null;
				setAuthError(err instanceof Error ? err.message : "Gagal menghubungkan akun Google. Kamu tetap bisa lanjut secara lokal.");
			} finally {
				setAuthLoading(false);
			}
			return;
		}
		setUser((prev) => ({
			...prev,
			username: cleanUsername,
			displayName: data.displayName,
			email: cleanEmail,
			birthDate: cleanBirthDate || void 0,
			avatarId: data.avatarId,
			isCloudSynced: false
		}));
		setPersonalSchedules([]);
		setIsSignedInLocally(true);
		handleNavigate("beranda");
	};
	const handleCreatePost = async (content, options) => {
		const trimmed = content.trim();
		if (!trimmed) return;
		if (!await ensureSafePublicContent(trimmed, "public_post")) return;
		const postAuthorLabel = user.postAlias?.trim() || "Anonim";
		const allowRandom = options?.allowRandomSpotlight !== false;
		const randomStatus = allowRandom ? "pending" : "rejected";
		let id = `post-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createCommunityPostInFirestore(auth?.currentUser.uid, postAuthorLabel, trimmed, {
				mood: options?.mood,
				imageDataUrl: options?.imageDataUrl,
				allowRandomSpotlight: allowRandom,
				randomSpotlightStatus: randomStatus
			});
			updateUserProfileInFirestore(auth?.currentUser.uid, { postsCount: user.postsCount + 1 });
		} catch (err) {
			console.error(err);
		}
		const newPost = {
			id,
			authorId: auth?.currentUser?.uid || user.uid,
			authorLabel: postAuthorLabel,
			timeLabel: "Baru saja",
			content: trimmed,
			mood: options?.mood,
			imageKey: "none",
			imageDataUrl: options?.imageDataUrl,
			likesCount: 0,
			commentsCount: 0,
			isLiked: false,
			isBookmarked: false,
			isChallengeFeatured: false,
			pointsReward: 10,
			allowRandomSpotlight: allowRandom,
			randomSpotlightStatus: randomStatus,
			comments: []
		};
		setPosts((prev) => [newPost, ...prev]);
		setUser((prev) => ({
			...prev,
			postsCount: prev.postsCount + 1
		}));
	};
	const handleDeletePost = async (postId) => {
		const target = posts.find((p) => p.id === postId);
		setPosts((prev) => prev.filter((p) => p.id !== postId));
		if (spotlightOffer?.sourceType === "post" && spotlightOffer.sourceId === postId) setSpotlightOffer(null);
		if (target && (target.authorId === user.uid || target.authorId === "me" || target.authorId === "local-dreamer")) setUser((prev) => ({
			...prev,
			postsCount: Math.max(0, prev.postsCount - 1)
		}));
		if (auth?.currentUser) await deleteCommunityPostInFirestore(postId);
	};
	const handleReportPost = async (postId, reason) => {
		const newRep = {
			id: auth?.currentUser ? await createReportInFirestore(auth?.currentUser.uid, "Postingan Komunitas", `${reason} (ID: ${postId})`) : `rep-local-${Date.now()}`,
			reporterId: auth?.currentUser?.uid || user.uid,
			targetType: "Postingan Komunitas",
			reason,
			status: "Menunggu",
			createdAtLabel: "Baru saja"
		};
		setReports((prev) => [newRep, ...prev]);
	};
	const handleExpandComments = async (postId) => {
		if (!auth?.currentUser) return;
		try {
			const comments = await loadPostCommentsFromFirestore(postId);
			if (comments.length > 0) setPosts((prev) => prev.map((p) => p.id === postId ? {
				...p,
				comments: mergeById(comments, p.comments)
			} : p));
		} catch (err) {
			console.error(err);
		}
	};
	const handleToggleLikePost = (postId) => {
		const target = posts.find((p) => p.id === postId);
		const nextLiked = target ? !target.isLiked : true;
		const delta = nextLiked ? 1 : -1;
		setPosts((prev) => prev.map((post) => {
			if (post.id !== postId) return post;
			return {
				...post,
				isLiked: nextLiked,
				likesCount: Math.max(0, post.likesCount + delta)
			};
		}));
		if (auth?.currentUser) togglePostLikeInFirestore(postId, delta);
	};
	const handleToggleBookmarkPost = (postId) => {
		setPosts((prev) => prev.map((post) => post.id === postId ? {
			...post,
			isBookmarked: !post.isBookmarked
		} : post));
	};
	const commitApprovedComment = (postId, trimmed) => {
		const tempId = `c-${Date.now()}`;
		setPosts((prev) => prev.map((post) => {
			if (post.id !== postId) return post;
			return {
				...post,
				commentsCount: post.commentsCount + 1,
				comments: [...post.comments, {
					id: tempId,
					postId,
					authorId: auth?.currentUser?.uid || user.uid,
					authorLabel: user.displayName || "Dreamer",
					content: trimmed,
					createdAtLabel: "Baru saja"
				}]
			};
		}));
		if (auth?.currentUser) addPostCommentInFirestore(postId, auth?.currentUser.uid, user.displayName || "Dreamer", trimmed);
	};
	const handleAddComment = (postId, content) => {
		const trimmed = content.trim();
		if (!trimmed) return;
		const quickMod = moderateEloraText(trimmed, "comment");
		if (!quickMod.allowed) {
			showEloraGuardianNotice(quickMod.reason);
			return;
		}
		(async () => {
			if (!await ensureSafePublicContent(trimmed, "comment")) return;
			commitApprovedComment(postId, trimmed);
		})();
	};
	const handleSubmitChallengeComment = (postId, content) => {
		const trimmed = content.trim();
		if (!trimmed) return;
		const quickMod = moderateEloraText(trimmed, "comment");
		if (!quickMod.allowed) {
			showEloraGuardianNotice(quickMod.reason);
			return;
		}
		(async () => {
			if (!await ensureSafePublicContent(trimmed, "comment")) return;
			commitApprovedComment(postId, trimmed);
			const nextPoints = user.kindnessPoints + 15;
			setUser((prev) => ({
				...prev,
				kindnessPoints: nextPoints
			}));
			if (auth?.currentUser) updateUserProfileInFirestore(auth?.currentUser.uid, { kindnessPoints: nextPoints });
		})();
	};
	const handleVotePoll = (optionId) => {
		if (poll.votedOptionId) return;
		setPoll((prev) => ({
			...prev,
			votedOptionId: optionId,
			options: prev.options.map((opt) => opt.id === optionId ? {
				...opt,
				votes: opt.votes + 1
			} : opt)
		}));
		const nextPoints = user.kindnessPoints + 5;
		setUser((prev) => ({
			...prev,
			kindnessPoints: nextPoints
		}));
		if (auth?.currentUser) {
			voteCommunityPollInFirestore(poll.id, auth?.currentUser.uid, optionId);
			updateUserProfileInFirestore(auth?.currentUser.uid, { kindnessPoints: nextPoints });
		}
	};
	const handleSendEloraMessage = async (text, mode, mood) => {
		const rawTrimmed = text.trim();
		if (!rawTrimmed || eloraSending) return;
		const localMod = moderateEloraText(rawTrimmed, "elora_chat");
		const trimmed = localMod.allowed ? rawTrimmed : localMod.sanitizedText;
		if (!localMod.allowed) showEloraGuardianNotice("Elora menyaring kata kasar/cacian pada pesanmu agar ruang konsultasi tetap aman dan tenang.");
		setEloraError(null);
		const timeLabel = nowTimeLabel();
		const userMsg = {
			id: `elora-u-${Date.now()}`,
			role: "user",
			text: trimmed,
			timeLabel
		};
		const historySnapshot = eloraMessages.map((m) => ({
			role: m.role,
			text: m.text
		}));
		setEloraMessages((prev) => [...prev, userMsg]);
		setEloraSending(true);
		if (auth?.currentUser) saveEloraMessageInFirestore(auth?.currentUser.uid, "user", trimmed, timeLabel);
		try {
			const response = await fetch("/api/elora/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					message: trimmed,
					history: historySnapshot,
					userName: user.displayName,
					mode,
					mood,
					upcomingSchedules: formatUpcomingSchedulesSummaryForElora(personalSchedules)
				})
			});
			const payload = await response.json();
			if (!response.ok || !payload.reply) throw new Error(payload.error || "Elora sedang beristirahat sejenak. Coba beberapa saat lagi.");
			const replyTime = nowTimeLabel();
			const modelMsg = {
				id: `elora-m-${Date.now()}`,
				role: "model",
				text: payload.reply,
				timeLabel: replyTime,
				sources: Array.isArray(payload.sources) ? payload.sources : void 0,
				isModerationNotice: Boolean(payload.moderationNotice)
			};
			setEloraMessages((prev) => [...prev, modelMsg]);
			if (auth?.currentUser) saveEloraMessageInFirestore(auth?.currentUser.uid, "model", payload.reply, replyTime);
		} catch (err) {
			setEloraError(err instanceof Error ? err.message : "Gagal terhubung ke Elora AI.");
		} finally {
			setEloraSending(false);
		}
	};
	const handleAppendEloraVoiceTurn = (0, import_react.useCallback)((role, text) => {
		const trimmed = text.trim();
		if (!trimmed) return;
		const timeLabel = nowTimeLabel();
		const newMsg = {
			id: `elora-live-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			role,
			text: trimmed,
			timeLabel
		};
		setEloraMessages((prev) => [...prev, newMsg]);
		if (auth?.currentUser) saveEloraMessageInFirestore(auth?.currentUser.uid, role, trimmed, timeLabel);
	}, []);
	const handleToggleFavoriteDiary = (id) => {
		const target = diaries.find((d) => d.id === id);
		const nextFav = target ? !target.isFavorite : true;
		setDiaries((prev) => prev.map((d) => d.id === id ? {
			...d,
			isFavorite: !d.isFavorite
		} : d));
		if (auth?.currentUser) toggleDiaryFavoriteInFirestore(id, nextFav);
	};
	const handleCreateDiary = async (data) => {
		if (data.visibility === "publik" && !await ensureSafePublicContent(`${data.title}\n${data.content}`, "diary")) return;
		const dateLabel = (/* @__PURE__ */ new Date()).toLocaleDateString("id-ID", {
			day: "numeric",
			month: "short",
			year: "numeric"
		});
		const imageKey = data.imageDataUrl ? "none" : data.visibility === "publik" ? "lake" : "sunset";
		const allowRandom = data.allowRandomSpotlight !== false;
		const randomStatus = allowRandom ? "pending" : "rejected";
		let id = `diary-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createDiaryInFirestore({
				authorId: auth?.currentUser.uid,
				authorName: user.displayName,
				title: data.title,
				content: data.content,
				visibility: data.visibility,
				isFavorite: false,
				mood: data.mood,
				imageKey,
				imageDataUrl: data.imageDataUrl,
				allowRandomSpotlight: allowRandom,
				randomSpotlightStatus: randomStatus,
				dateLabel
			});
		} catch (err) {
			console.error(err);
		}
		const newEntry = {
			id,
			authorId: auth?.currentUser?.uid || user.uid,
			authorName: user.displayName,
			title: data.title,
			content: data.content,
			visibility: data.visibility,
			isFavorite: false,
			mood: data.mood,
			imageKey,
			imageDataUrl: data.imageDataUrl,
			allowRandomSpotlight: allowRandom,
			randomSpotlightStatus: randomStatus,
			dateLabel,
			createdAtMs: Date.now()
		};
		setDiaries((prev) => [newEntry, ...prev]);
	};
	const handleUpdateDiary = async (id, data) => {
		if (data.visibility === "publik" && !await ensureSafePublicContent(`${data.title}\n${data.content}`, "diary")) return;
		const nextStatus = data.allowRandomSpotlight === false ? "rejected" : data.allowRandomSpotlight === true ? "pending" : void 0;
		setDiaries((prev) => prev.map((d) => d.id === id ? {
			...d,
			title: data.title,
			content: data.content,
			visibility: data.visibility,
			mood: data.mood ?? d.mood,
			imageDataUrl: data.imageDataUrl !== void 0 ? data.imageDataUrl || void 0 : d.imageDataUrl,
			allowRandomSpotlight: data.allowRandomSpotlight !== void 0 ? data.allowRandomSpotlight : d.allowRandomSpotlight,
			randomSpotlightStatus: nextStatus || d.randomSpotlightStatus
		} : d));
		if (auth?.currentUser) await updateDiaryInFirestore(id, {
			...data,
			randomSpotlightStatus: nextStatus
		});
	};
	const handleDeleteDiary = async (id) => {
		setDiaries((prev) => prev.filter((d) => d.id !== id));
		if (spotlightOffer?.sourceType === "diary" && spotlightOffer.sourceId === id) setSpotlightOffer(null);
		if (auth?.currentUser) await deleteDiaryInFirestore(id);
	};
	(0, import_react.useEffect)(() => {
		if (!isSignedInLocally) return;
		if (spotlightOffer) {
			if (spotlightOffer.sourceType === "diary" ? diaries.some((d) => d.id === spotlightOffer.sourceId && d.randomSpotlightStatus !== "rejected" && d.randomSpotlightStatus !== "accepted") : posts.some((p) => p.id === spotlightOffer.sourceId && p.randomSpotlightStatus !== "rejected" && p.randomSpotlightStatus !== "accepted")) return;
		}
		const nextOffer = pickRandomSpotlightOffer({
			diaries,
			posts,
			userUid: user.uid
		});
		setSpotlightOffer(nextOffer);
	}, [
		isSignedInLocally,
		diaries,
		posts,
		user.uid,
		spotlightOffer
	]);
	const handleRerollSpotlightOffer = (0, import_react.useCallback)((preferredSource) => {
		setSpotlightFeedback(null);
		const excludeKey = spotlightOffer ? `${spotlightOffer.sourceType}:${spotlightOffer.sourceId}` : void 0;
		const next = pickRandomSpotlightOffer({
			diaries,
			posts,
			userUid: user.uid,
			preferredSource,
			excludeKey
		});
		setSpotlightOffer(next);
		if (!next) setSpotlightFeedback({
			status: "rejected",
			message: "Belum ada curhatan atau diary baru yang menunggu persetujuan acak sistem."
		});
	}, [
		diaries,
		posts,
		user.uid,
		spotlightOffer
	]);
	const handlePublishSpotlightEntry = async (params) => {
		const anonAuthor = user.postAlias?.trim() || "Anonim";
		const uid = auth?.currentUser?.uid || user.uid;
		if (params.sourceType === "diary") {
			setDiaries((prev) => prev.map((d) => d.id === params.sourceId ? {
				...d,
				allowRandomSpotlight: true,
				randomSpotlightStatus: "accepted",
				spotlightTarget: params.target
			} : d));
			if (auth?.currentUser) updateDiarySpotlightInFirestore(params.sourceId, {
				allowRandomSpotlight: true,
				randomSpotlightStatus: "accepted",
				spotlightTarget: params.target
			});
		} else {
			setPosts((prev) => prev.map((p) => p.id === params.sourceId ? {
				...p,
				allowRandomSpotlight: true,
				randomSpotlightStatus: "accepted",
				spotlightTarget: params.target,
				isChallengeFeatured: params.target === "tantangan" ? true : p.isChallengeFeatured,
				pointsReward: params.target === "tantangan" ? 15 : p.pointsReward
			} : p));
			if (auth?.currentUser) updateCommunityPostSpotlightInFirestore(params.sourceId, {
				allowRandomSpotlight: true,
				randomSpotlightStatus: "accepted",
				spotlightTarget: params.target,
				isChallengeFeatured: params.target === "tantangan" ? true : void 0
			});
		}
		if (params.target === "tantangan") {
			if (params.sourceType === "diary") {
				const sourceDiary = diaries.find((d) => d.id === params.sourceId);
				const mappedImageKey = params.imageKey === "lake" || params.imageKey === "sunset" ? params.imageKey : "none";
				let postId = `post-challenge-local-${Date.now()}`;
				if (auth?.currentUser) try {
					postId = await createCommunityPostInFirestore(auth?.currentUser.uid, anonAuthor, params.content, {
						mood: sourceDiary?.mood,
						imageDataUrl: params.imageDataUrl,
						imageKey: mappedImageKey,
						isChallengeFeatured: true,
						pointsReward: 15,
						allowRandomSpotlight: true,
						randomSpotlightStatus: "accepted",
						spotlightTarget: "tantangan",
						sourceDiaryId: params.sourceId
					});
				} catch (err) {
					console.error(err);
				}
				const challengeCreated = {
					id: postId,
					authorId: uid,
					authorLabel: anonAuthor,
					timeLabel: "Tantangan Pilihan Acak",
					content: params.content,
					mood: sourceDiary?.mood,
					imageKey: mappedImageKey,
					imageDataUrl: params.imageDataUrl,
					likesCount: 0,
					commentsCount: 0,
					isLiked: false,
					isBookmarked: false,
					isChallengeFeatured: true,
					pointsReward: 15,
					allowRandomSpotlight: true,
					randomSpotlightStatus: "accepted",
					spotlightTarget: "tantangan",
					sourceDiaryId: params.sourceId,
					comments: []
				};
				setPosts((prev) => [challengeCreated, ...prev]);
			} else setPosts((prev) => {
				const picked = prev.find((p) => p.id === params.sourceId);
				if (!picked) return prev;
				return [{
					...picked,
					isChallengeFeatured: true,
					pointsReward: 15,
					randomSpotlightStatus: "accepted",
					spotlightTarget: "tantangan"
				}, ...prev.filter((p) => p.id !== params.sourceId)];
			});
			setSpotlightFeedback({
				status: "accepted",
				message: "Diterima! Catatanmu sekarang tampil secara anonim di Tantangan Harian (+15 Poin)."
			});
		} else {
			const { buildPollFromText } = await __vitePreload(async () => {
				const { buildPollFromText } = await Promise.resolve().then(() => spotlightGenerator_exports);
				return { buildPollFromText };
			}, void 0);
			const drafted = params.proposedPollQuestion && params.proposedPollOptions ? {
				question: params.proposedPollQuestion,
				options: params.proposedPollOptions
			} : buildPollFromText(params.content);
			let pollId = `poll-local-${Date.now()}`;
			if (auth?.currentUser) try {
				pollId = await createCommunityPollInFirestore({
					authorId: auth?.currentUser.uid,
					sourceLabel: `Dari ${params.sourceType === "diary" ? "Diary" : "Curhat"} Anonim Komunitas`,
					imageDataUrl: params.imageDataUrl,
					question: drafted.question,
					labelA: drafted.options[0],
					labelB: drafted.options[1],
					labelC: drafted.options[2]
				});
			} catch (err) {
				console.error(err);
			}
			setPoll({
				id: pollId,
				authorId: uid,
				sourceLabel: `Dari ${params.sourceType === "diary" ? "Diary" : "Curhat"} Anonim Komunitas`,
				imageDataUrl: params.imageDataUrl,
				question: drafted.question,
				options: [
					{
						id: "a",
						label: drafted.options[0],
						votes: 0
					},
					{
						id: "b",
						label: drafted.options[1],
						votes: 0
					},
					{
						id: "c",
						label: drafted.options[2],
						votes: 0
					}
				],
				votedOptionId: null
			});
			setSpotlightFeedback({
				status: "accepted",
				message: "Diterima! Curhatanmu telah dijadikan Jejak Pendapat baru untuk komunitas."
			});
		}
	};
	const handleAcceptSpotlightOffer = async (offer) => {
		await handlePublishSpotlightEntry(offer);
		setSpotlightOffer(null);
	};
	const handleRejectSpotlightOffer = async (offer) => {
		if (offer.sourceType === "diary") {
			setDiaries((prev) => prev.map((d) => d.id === offer.sourceId ? {
				...d,
				allowRandomSpotlight: false,
				randomSpotlightStatus: "rejected"
			} : d));
			if (auth?.currentUser) updateDiarySpotlightInFirestore(offer.sourceId, {
				allowRandomSpotlight: false,
				randomSpotlightStatus: "rejected"
			});
		} else {
			setPosts((prev) => prev.map((p) => p.id === offer.sourceId ? {
				...p,
				allowRandomSpotlight: false,
				randomSpotlightStatus: "rejected"
			} : p));
			if (auth?.currentUser) updateCommunityPostSpotlightInFirestore(offer.sourceId, {
				allowRandomSpotlight: false,
				randomSpotlightStatus: "rejected"
			});
		}
		setSpotlightOffer(null);
		setSpotlightFeedback({
			status: "rejected",
			message: "Ditolak. Catatan ini tetap aman dan tidak akan diposting ke Tantangan Harian atau Jejak Pendapat."
		});
	};
	const handleRespondEntrySpotlight = async (sourceType, sourceId, decision, target = "tantangan") => {
		if (decision === "reject") {
			if (sourceType === "diary") {
				setDiaries((prev) => prev.map((d) => d.id === sourceId ? {
					...d,
					allowRandomSpotlight: false,
					randomSpotlightStatus: "rejected"
				} : d));
				if (auth?.currentUser) updateDiarySpotlightInFirestore(sourceId, {
					allowRandomSpotlight: false,
					randomSpotlightStatus: "rejected"
				});
			} else {
				setPosts((prev) => prev.map((p) => p.id === sourceId ? {
					...p,
					allowRandomSpotlight: false,
					randomSpotlightStatus: "rejected",
					isChallengeFeatured: false
				} : p));
				if (auth?.currentUser) updateCommunityPostSpotlightInFirestore(sourceId, {
					allowRandomSpotlight: false,
					randomSpotlightStatus: "rejected",
					isChallengeFeatured: false
				});
			}
			if (spotlightOffer?.sourceType === sourceType && spotlightOffer.sourceId === sourceId) setSpotlightOffer(null);
			setSpotlightFeedback({
				status: "rejected",
				message: "Pilihan acak untuk catatan ini ditolak. Tetap terjaga privat untukmu."
			});
			return;
		}
		if (sourceType === "diary") {
			const entry = diaries.find((d) => d.id === sourceId);
			if (!entry) return;
			await handlePublishSpotlightEntry({
				sourceType: "diary",
				sourceId,
				content: entry.content,
				imageDataUrl: entry.imageDataUrl,
				imageKey: entry.imageKey,
				target
			});
		} else {
			const post = posts.find((p) => p.id === sourceId);
			if (!post) return;
			await handlePublishSpotlightEntry({
				sourceType: "post",
				sourceId,
				content: post.content,
				imageDataUrl: post.imageDataUrl,
				imageKey: post.imageKey,
				target
			});
		}
	};
	const handleDeletePoll = async (pollId) => {
		setPoll(INITIAL_POLL);
		if (auth?.currentUser) await deleteCommunityPollInFirestore(pollId);
	};
	const handleAddKaraokePlaylist = async (name, songsCountLabel, options) => {
		const visibility = options?.visibility || "saya";
		if (!await ensureSafePublicContent(`${name} ${songsCountLabel}`, "karaoke")) return;
		const youtubeUrl = options?.youtubeUrl;
		const youtubeVideoId = options?.youtubeVideoId;
		const karaokeOwnerLabel = user.karaokeAlias?.trim() || user.displayName;
		let id = `kar-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createKaraokePlaylistInFirestore({
				ownerId: auth?.currentUser.uid,
				ownerLabel: karaokeOwnerLabel,
				name,
				songsCountLabel,
				visibility,
				imageKey: "stage",
				youtubeUrl,
				youtubeVideoId
			});
		} catch (err) {
			console.error(err);
		}
		const newPlaylist = {
			id,
			ownerId: auth?.currentUser?.uid || user.uid,
			ownerLabel: karaokeOwnerLabel,
			name,
			songsCountLabel,
			visibility,
			imageKey: "stage",
			youtubeUrl,
			youtubeVideoId,
			durationSec: 210,
			sampleLyrics: youtubeVideoId ? [
				`Memutar lagu YouTube untuk ${name}...`,
				"Nyanyikan dengan mikrofonmu sesuai irama video...",
				"Rekam suaramu kapan saja di Lunea Karaoke Room."
			] : [
				`Menyanyikan lagu pilihan dari ${name}...`,
				"Lepaskan beban pikiran lewat alunan nada yang hangat...",
				"Lunea selalu menjadi ruang aman untuk suaramu."
			]
		};
		setPlaylists((prev) => [newPlaylist, ...prev]);
	};
	const handleTogglePlaylistVisibility = async (playlistId, nextVis) => {
		setPlaylists((prev) => prev.map((pl) => pl.id === playlistId ? {
			...pl,
			visibility: nextVis
		} : pl));
		if (auth?.currentUser) await toggleKaraokePlaylistVisibilityInFirestore(playlistId, nextVis);
	};
	const handleDeletePlaylist = async (playlistId) => {
		setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
		if (auth?.currentUser) await deleteKaraokePlaylistInFirestore(playlistId);
	};
	const handleSaveKaraokeRoom = async (config) => {
		const karaokeHostName = user.karaokeAlias?.trim() || user.displayName;
		const hostId = auth?.currentUser?.uid || user.uid;
		const existing = config.roomId ? karaokeRooms.find((r) => r.id === config.roomId) : void 0;
		const trimmedTitle = config.title.trim() || `Room Duet ${karaokeHostName}`;
		const trimmedSong = config.songTitle.trim() || "Lagu Pilihan";
		const trimmedInvite = config.invitedPartnerName?.trim() || void 0;
		if (!await ensureSafePublicContent(`${trimmedTitle} ${trimmedSong} ${trimmedInvite || ""}`, "karaoke")) return config.roomId || "";
		if (existing) {
			const updatedRoom = {
				...existing,
				hostName: karaokeHostName,
				hostAvatarId: user.avatarId,
				title: trimmedTitle,
				songTitle: trimmedSong,
				playlistId: config.playlistId ?? existing.playlistId,
				privacyMode: config.privacyMode,
				allowDuetRequests: config.allowDuetRequests,
				invitedPartnerName: trimmedInvite,
				maxDuetGuests: 1,
				isActive: true,
				isMine: true
			};
			setKaraokeRooms((prev) => prev.map((r) => r.id === existing.id ? updatedRoom : r));
			if (auth?.currentUser && !existing.id.startsWith("kar-room-") && !existing.id.includes("-local-")) await updateKaraokeRoomSettingsInFirestore(existing.id, {
				title: trimmedTitle,
				songTitle: trimmedSong,
				playlistId: config.playlistId,
				privacyMode: config.privacyMode,
				allowDuetRequests: config.allowDuetRequests,
				invitedPartnerName: trimmedInvite || "",
				isActive: true
			});
			else await fetch(`/api/karaoke-rooms/${encodeURIComponent(existing.id)}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title: trimmedTitle,
					songTitle: trimmedSong,
					playlistId: config.playlistId,
					privacyMode: config.privacyMode,
					allowDuetRequests: config.allowDuetRequests,
					invitedPartnerName: trimmedInvite || "",
					isActive: true
				})
			}).catch(() => {});
			return existing.id;
		}
		let id = `kar-room-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createKaraokeRoomInFirestore({
				hostId: auth?.currentUser.uid,
				hostName: karaokeHostName,
				hostAvatarId: user.avatarId,
				title: trimmedTitle,
				songTitle: trimmedSong,
				playlistId: config.playlistId,
				privacyMode: config.privacyMode,
				allowDuetRequests: config.allowDuetRequests,
				invitedPartnerName: trimmedInvite,
				maxDuetGuests: 1,
				isActive: true,
				listenersCount: 1
			});
		} catch (err) {
			console.error(err);
		}
		else try {
			const res = await fetch("/api/karaoke-rooms", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					id,
					hostId,
					hostName: karaokeHostName,
					hostAvatarId: user.avatarId,
					title: trimmedTitle,
					songTitle: trimmedSong,
					playlistId: config.playlistId,
					privacyMode: config.privacyMode,
					allowDuetRequests: config.allowDuetRequests,
					invitedPartnerName: trimmedInvite,
					maxDuetGuests: 1,
					isActive: true,
					listenersCount: 1
				})
			});
			if (res.ok) {
				const data = await res.json();
				if (data.item?.id) id = data.item.id;
			}
		} catch {}
		const newRoom = {
			id,
			hostId,
			hostName: karaokeHostName,
			hostAvatarId: user.avatarId,
			title: trimmedTitle,
			songTitle: trimmedSong,
			playlistId: config.playlistId,
			privacyMode: config.privacyMode,
			allowDuetRequests: config.allowDuetRequests,
			invitedPartnerName: trimmedInvite,
			maxDuetGuests: 1,
			isActive: true,
			listenersCount: 1,
			isMine: true
		};
		setKaraokeRooms((prev) => [newRoom, ...prev.filter((r) => r.id !== id)]);
		setActiveKaraokeRoomId(id);
		return id;
	};
	const handleDeleteKaraokeRoom = async (roomId) => {
		setKaraokeRooms((prev) => prev.filter((r) => r.id !== roomId));
		setActiveKaraokeRoomId((prev) => prev === roomId ? null : prev);
		if (auth?.currentUser && !roomId.startsWith("kar-room-") && !roomId.includes("-local-")) await deleteKaraokeRoomInFirestore(roomId);
		else await fetch(`/api/karaoke-rooms/${encodeURIComponent(roomId)}`, { method: "DELETE" }).catch(() => {});
	};
	const handleRequestKaraokeDuet = async (room, note) => {
		const requesterName = user.karaokeAlias?.trim() || user.displayName;
		if (note && !await ensureSafePublicContent(`${requesterName} ${note}`, "karaoke")) return;
		const requesterId = auth?.currentUser?.uid || user.uid;
		const isServerOnlyRoom = room.id.startsWith("kar-room-") || room.id.includes("-local-");
		const fbUser = auth?.currentUser;
		if (fbUser && !isServerOnlyRoom) {
			const reqId = await submitKaraokeDuetRequestInFirestore({
				roomId: room.id,
				hostId: room.hostId,
				requesterId: fbUser.uid,
				requesterName,
				avatarId: user.avatarId,
				note
			});
			setCloudKaraokeDuetRequests((prev) => [{
				id: reqId,
				roomId: room.id,
				hostId: room.hostId,
				requesterId: fbUser.uid,
				requesterName,
				avatarId: user.avatarId,
				note,
				status: "Menunggu",
				createdAtLabel: nowTimeLabel()
			}, ...prev.filter((r) => !(r.roomId === room.id && r.requesterId === fbUser.uid))]);
			return;
		}
		try {
			const res = await fetch(`/api/karaoke-rooms/${encodeURIComponent(room.id)}/duet-requests`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					hostId: room.hostId,
					requesterId,
					requesterName,
					avatarId: user.avatarId,
					note
				})
			});
			if (res.ok) {
				const data = await res.json();
				if (data.item) setWsKaraokeDuetRequests((prev) => [data.item, ...prev.filter((r) => !(r.roomId === room.id && r.requesterId === requesterId))]);
			}
		} catch {
			setWsKaraokeDuetRequests((prev) => [{
				id: `kdr-${Date.now()}`,
				roomId: room.id,
				hostId: room.hostId,
				requesterId,
				requesterName,
				avatarId: user.avatarId,
				note,
				status: "Menunggu",
				createdAtLabel: nowTimeLabel()
			}, ...prev.filter((r) => !(r.roomId === room.id && r.requesterId === requesterId))]);
		}
	};
	const handleRespondKaraokeDuetRequest = async (roomId, requestId, status) => {
		const targetReq = karaokeDuetRequests.find((r) => r.id === requestId);
		const previousApproved = status === "Disetujui" ? karaokeDuetRequests.filter((r) => r.roomId === roomId && r.id !== requestId && r.status === "Disetujui") : [];
		const applyLocalStatus = (list) => list.map((r) => {
			if (r.id === requestId) return {
				...r,
				status
			};
			if (status === "Disetujui" && r.roomId === roomId && r.status === "Disetujui") return {
				...r,
				status: "Selesai"
			};
			return r;
		});
		setCloudKaraokeDuetRequests(applyLocalStatus);
		setWsKaraokeDuetRequests(applyLocalStatus);
		if (targetReq) setKaraokeRooms((prev) => prev.map((room) => {
			if (room.id !== roomId) return room;
			if (status === "Disetujui") return {
				...room,
				activePartnerId: targetReq.requesterId,
				activePartnerName: targetReq.requesterName
			};
			if (room.activePartnerId === targetReq.requesterId) return {
				...room,
				activePartnerId: void 0,
				activePartnerName: void 0
			};
			return room;
		}));
		if (auth?.currentUser && !requestId.startsWith("kdr-")) {
			for (const old of previousApproved) if (!old.id.startsWith("kdr-")) await updateKaraokeDuetRequestStatusInFirestore(roomId, old.id, "Selesai");
			await updateKaraokeDuetRequestStatusInFirestore(roomId, requestId, status);
			if (targetReq) await updateKaraokeRoomSettingsInFirestore(roomId, status === "Disetujui" ? {
				activePartnerId: targetReq.requesterId,
				activePartnerName: targetReq.requesterName
			} : {
				activePartnerId: "",
				activePartnerName: ""
			});
		} else await fetch(`/api/karaoke-rooms/${encodeURIComponent(roomId)}/duet-requests/${encodeURIComponent(requestId)}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ status })
		}).catch(() => {});
	};
	const handleCancelKaraokeDuetRequest = async (roomId, requestId) => {
		const targetReq = karaokeDuetRequests.find((r) => r.id === requestId);
		setCloudKaraokeDuetRequests((prev) => prev.filter((r) => r.id !== requestId));
		setWsKaraokeDuetRequests((prev) => prev.filter((r) => r.id !== requestId));
		if (targetReq) setKaraokeRooms((prev) => prev.map((room) => room.id === roomId && room.activePartnerId === targetReq.requesterId ? {
			...room,
			activePartnerId: void 0,
			activePartnerName: void 0
		} : room));
		if (auth?.currentUser && !requestId.startsWith("kdr-")) {
			await cancelKaraokeDuetRequestInFirestore(roomId, requestId);
			if (targetReq && targetReq.status === "Disetujui") await updateKaraokeRoomSettingsInFirestore(roomId, {
				activePartnerId: "",
				activePartnerName: ""
			});
		} else await fetch(`/api/karaoke-rooms/${encodeURIComponent(roomId)}/duet-requests/${encodeURIComponent(requestId)}`, { method: "DELETE" }).catch(() => {});
	};
	const handleTogglePodcastRemind = (id) => {
		setPodcasts((prev) => prev.map((p) => p.id === id ? {
			...p,
			isReminded: !p.isReminded
		} : p));
	};
	const handleCreatePodcast = async (config) => {
		const podcastHostName = user.podcastAlias?.trim() || user.displayName;
		if (!await ensureSafePublicContent(`${config.title} ${config.theme} ${config.invitedGuests.join(" ")}`, "podcast")) return "";
		const hostId = auth?.currentUser?.uid || user.uid;
		const resolvedSchedule = config.startLiveNow ? "Sedang Mengudara" : config.scheduleLabel;
		const resolvedTheme = config.theme.trim() || "Self-Care & Ketenangan";
		let id = `pod-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createPodcastInFirestore({
				hostId: auth?.currentUser.uid,
				hostName: podcastHostName,
				title: config.title,
				theme: resolvedTheme,
				category: resolvedTheme,
				durationLabel: "30 mnt",
				scheduleLabel: resolvedSchedule,
				listenersCount: config.startLiveNow ? 1 : 0,
				isLive: config.startLiveNow,
				maxGuests: config.maxGuests,
				allowGuestRequests: config.allowGuestRequests,
				invitedGuests: config.invitedGuests,
				linkedPlaylistId: config.linkedPlaylistId,
				imageKey: config.imageKey
			});
		} catch (err) {
			console.error(err);
		}
		else try {
			const res = await fetch("/api/podcasts", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					id,
					hostId,
					hostName: podcastHostName,
					title: config.title,
					theme: resolvedTheme,
					category: resolvedTheme,
					durationLabel: "30 mnt",
					scheduleLabel: resolvedSchedule,
					listenersCount: config.startLiveNow ? 1 : 0,
					isLive: config.startLiveNow,
					maxGuests: config.maxGuests,
					allowGuestRequests: config.allowGuestRequests,
					invitedGuests: config.invitedGuests,
					linkedPlaylistId: config.linkedPlaylistId,
					imageKey: config.imageKey
				})
			});
			if (res.ok) {
				const data = await res.json();
				if (data.item?.id) id = data.item.id;
			}
		} catch {}
		const newPod = {
			id,
			hostId,
			hostName: podcastHostName,
			title: config.title,
			theme: resolvedTheme,
			category: resolvedTheme,
			durationLabel: "30 mnt",
			scheduleLabel: resolvedSchedule,
			listenersCount: config.startLiveNow ? 1 : 0,
			isLive: config.startLiveNow,
			isMine: true,
			isReminded: true,
			maxGuests: config.maxGuests,
			allowGuestRequests: config.allowGuestRequests,
			invitedGuests: config.invitedGuests,
			linkedPlaylistId: config.linkedPlaylistId,
			imageKey: config.imageKey
		};
		setPodcasts((prev) => [newPod, ...prev.filter((p) => p.id !== id)]);
		setActivePodcastId(id);
		return id;
	};
	const handleUpdatePodcastSettings = async (podcastId, updates) => {
		if ((updates.title || updates.theme) && !await ensureSafePublicContent(`${updates.title || ""} ${updates.theme || ""}`, "podcast")) return;
		setPodcasts((prev) => prev.map((p) => p.id === podcastId ? {
			...p,
			...updates,
			category: updates.theme || p.category
		} : p));
		if (auth?.currentUser && !podcastId.includes("-local-")) await updatePodcastSettingsInFirestore(podcastId, updates);
		else await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(updates)
		}).catch(() => {});
	};
	const handleTogglePodcastLive = async (podcastId, nextLive) => {
		setPodcasts((prev) => prev.map((p) => p.id === podcastId ? {
			...p,
			isLive: nextLive,
			scheduleLabel: nextLive ? "Sedang Mengudara" : "Rekaman Komunitas"
		} : p));
		if (auth?.currentUser && !podcastId.includes("-local-")) await togglePodcastLiveInFirestore(podcastId, nextLive);
		else await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				isLive: nextLive,
				scheduleLabel: nextLive ? "Sedang Mengudara" : "Rekaman Komunitas"
			})
		}).catch(() => {});
	};
	const handleDeletePodcast = async (podcastId) => {
		setPodcasts((prev) => prev.filter((p) => p.id !== podcastId));
		if (auth?.currentUser && !podcastId.includes("-local-")) await deletePodcastInFirestore(podcastId);
		else await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}`, { method: "DELETE" }).catch(() => {});
	};
	const handleSendLiveMessage = async (podcastId, text, isHeart) => {
		if (!isHeart && !await ensureSafePublicContent(text, "podcast")) return;
		const podcastAuthorName = user.podcastAlias?.trim() || user.displayName;
		const newMsg = {
			id: `pm-${Date.now()}`,
			podcastId,
			authorId: auth?.currentUser?.uid || user.uid,
			authorName: podcastAuthorName,
			avatarId: user.avatarId,
			text,
			isHeart
		};
		setPodcastMessages((prev) => [...prev, newMsg]);
		if (auth?.currentUser) sendPodcastMessageInFirestore({
			podcastId,
			authorId: auth?.currentUser.uid,
			authorName: podcastAuthorName,
			avatarId: user.avatarId,
			text,
			isHeart
		});
	};
	const handleRequestJoinPodcast = async (podcast, note) => {
		const requesterName = user.podcastAlias?.trim() || user.displayName;
		if (note && !await ensureSafePublicContent(`${requesterName} ${note}`, "podcast")) return;
		const requesterId = auth?.currentUser?.uid || user.uid;
		const isSeedOrLocalRoom = podcast.id.startsWith("pod-seed") || podcast.id.startsWith("pod-sched") || podcast.id.startsWith("pod-mine") || podcast.id.includes("-local-");
		const fbUser = auth?.currentUser;
		if (fbUser && !isSeedOrLocalRoom) {
			const reqId = await submitPodcastJoinRequestInFirestore({
				podcastId: podcast.id,
				hostId: podcast.hostId,
				requesterId: fbUser.uid,
				requesterName,
				avatarId: user.avatarId,
				note
			});
			setCloudJoinRequests((prev) => [{
				id: reqId,
				podcastId: podcast.id,
				hostId: podcast.hostId,
				requesterId: fbUser.uid,
				requesterName,
				avatarId: user.avatarId,
				note,
				status: "Menunggu",
				createdAtLabel: nowTimeLabel()
			}, ...prev.filter((r) => !(r.podcastId === podcast.id && r.requesterId === fbUser.uid))]);
			return;
		}
		try {
			const res = await fetch(`/api/podcasts/${encodeURIComponent(podcast.id)}/join-requests`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					hostId: podcast.hostId,
					requesterId,
					requesterName,
					avatarId: user.avatarId,
					note
				})
			});
			if (res.ok) {
				const data = await res.json();
				if (data.item) setWsJoinRequests((prev) => [data.item, ...prev.filter((r) => !(r.podcastId === podcast.id && r.requesterId === requesterId))]);
			}
		} catch {
			setWsJoinRequests((prev) => [{
				id: `pjr-local-${Date.now()}`,
				podcastId: podcast.id,
				hostId: podcast.hostId,
				requesterId,
				requesterName,
				avatarId: user.avatarId,
				note,
				status: "Menunggu",
				createdAtLabel: nowTimeLabel()
			}, ...prev.filter((r) => !(r.podcastId === podcast.id && r.requesterId === requesterId))]);
		}
	};
	const handleRespondJoinRequest = async (podcastId, requestId, status) => {
		setCloudJoinRequests((prev) => prev.map((r) => r.id === requestId ? {
			...r,
			status
		} : r));
		setWsJoinRequests((prev) => prev.map((r) => r.id === requestId ? {
			...r,
			status
		} : r));
		if (auth?.currentUser && !requestId.startsWith("pjr-")) await updatePodcastJoinRequestStatusInFirestore(podcastId, requestId, status);
		else await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}/join-requests/${encodeURIComponent(requestId)}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ status })
		}).catch(() => {});
	};
	const handleCancelJoinRequest = async (podcastId, requestId) => {
		setCloudJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
		setWsJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
		if (auth?.currentUser && !requestId.startsWith("pjr-")) await cancelPodcastJoinRequestInFirestore(podcastId, requestId);
		else await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}/join-requests/${encodeURIComponent(requestId)}`, { method: "DELETE" }).catch(() => {});
	};
	const handleToggleFavoritePet = (petId) => {
		setPets((prev) => prev.map((pet) => pet.id === petId ? {
			...pet,
			isFavorited: !pet.isFavorited
		} : pet));
	};
	const handleSubmitAdoption = async (pet, applicantName, contact, qrisProofDataUrl) => {
		if (!await ensureSafePublicContent(`${applicantName} ${contact}`, "pet")) return;
		let reqId = `req-local-${Date.now()}`;
		if (auth?.currentUser) reqId = await submitAdoptionRequestInFirestore(pet.id, pet.name, auth?.currentUser.uid, applicantName, contact, qrisProofDataUrl);
		const newReq = {
			id: reqId,
			petId: pet.id,
			petName: pet.name,
			applicantId: auth?.currentUser?.uid || user.uid,
			applicantName,
			contact,
			status: "Menunggu",
			qrisProofDataUrl,
			paymentStatus: qrisProofDataUrl ? "Menunggu Verifikasi" : "Belum Bayar",
			createdAtLabel: "Baru saja"
		};
		setAdoptionRequests((prev) => [newReq, ...prev]);
		setPets((prev) => prev.map((p) => p.id === pet.id ? {
			...p,
			status: "Proses"
		} : p));
	};
	const handleUpdateAdoptionStatus = async (petId, requestId, status, paymentStatus) => {
		const nextPaymentStatus = paymentStatus || (status === "Disetujui" ? "Terverifikasi" : void 0);
		setAdoptionRequests((prev) => prev.map((r) => r.id === requestId ? {
			...r,
			status,
			paymentStatus: nextPaymentStatus || r.paymentStatus
		} : r));
		if (status === "Disetujui") setPets((prev) => prev.map((p) => p.id === petId ? {
			...p,
			status: "Diadopsi"
		} : p));
		if (auth?.currentUser) await updateAdoptionRequestStatusInFirestore(petId, requestId, status, nextPaymentStatus);
	};
	const handleCreatePetOffer = async (data) => {
		if (!await ensureSafePublicContent(`${data.name} ${data.meta} ${data.location} ${data.description}`, "pet")) return;
		let id = `pet-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createPetInFirestore({
				ownerId: auth?.currentUser.uid,
				name: data.name,
				category: data.category,
				gender: data.gender,
				meta: data.meta,
				location: data.location,
				feeLabel: data.feeLabel,
				description: data.description,
				status: "Tersedia",
				imageKey: data.imageKey,
				imageDataUrl: data.imageDataUrl
			});
		} catch (err) {
			console.error(err);
		}
		const newPet = {
			id,
			ownerId: auth?.currentUser?.uid || user.uid,
			name: data.name,
			category: data.category,
			gender: data.gender,
			meta: data.meta,
			location: data.location,
			feeLabel: data.feeLabel,
			description: data.description,
			status: "Tersedia",
			imageKey: data.imageKey,
			imageDataUrl: data.imageDataUrl,
			isFavorited: false,
			isMine: true
		};
		setPets((prev) => [newPet, ...prev]);
	};
	const handleDeletePetOffer = async (petId) => {
		setPets((prev) => prev.filter((p) => p.id !== petId));
		if (auth?.currentUser) await deletePetInFirestore(petId);
	};
	const handleReportPet = async (pet, reason) => {
		const newRep = {
			id: auth?.currentUser ? await createReportInFirestore(auth?.currentUser.uid, `Listing Adopsi (${pet.name})`, reason) : `rep-local-${Date.now()}`,
			reporterId: auth?.currentUser?.uid || user.uid,
			targetType: `Listing Adopsi (${pet.name})`,
			reason,
			status: "Menunggu",
			createdAtLabel: "Baru saja"
		};
		setReports((prev) => [newRep, ...prev]);
	};
	const handleUpdateProfile = async (updates) => {
		if (!await ensureSafePublicContent(`${updates.displayName} ${updates.bio}`, "public_post")) return;
		const cleanEmail = updates.email !== void 0 ? updates.email.trim() || null : user.email;
		const cleanBirthDate = updates.birthDate !== void 0 ? updates.birthDate.trim() : user.birthDate || "";
		setUser((prev) => ({
			...prev,
			displayName: updates.displayName,
			bio: updates.bio,
			avatarId: updates.avatarId,
			email: cleanEmail,
			birthDate: cleanBirthDate || void 0
		}));
		saveLocalAccountProfileMeta(user.username, {
			displayName: updates.displayName,
			email: cleanEmail,
			birthDate: cleanBirthDate
		});
		if (auth?.currentUser) await Promise.all([updateUserProfileInFirestore(auth.currentUser.uid, {
			displayName: updates.displayName,
			bio: updates.bio,
			avatarId: updates.avatarId
		}), updateUserPrivateInfoInFirestore(auth.currentUser.uid, {
			email: updates.email,
			birthDate: updates.birthDate
		})]);
	};
	const handleUpdateNotificationPrefs = async (daily, community) => {
		setUser((prev) => ({
			...prev,
			notifDaily: daily,
			notifCommunity: community
		}));
		if (auth?.currentUser) await updateUserNotificationPrefsInFirestore(auth?.currentUser.uid, daily, community);
	};
	const handleUpdateAliases = async (aliases) => {
		if (!await ensureSafePublicContent(`${aliases.podcastAlias} ${aliases.karaokeAlias} ${aliases.postAlias}`, "public_post")) return;
		setUser((prev) => ({
			...prev,
			podcastAlias: aliases.podcastAlias,
			karaokeAlias: aliases.karaokeAlias,
			postAlias: aliases.postAlias
		}));
		if (auth?.currentUser) await updateUserProfileInFirestore(auth?.currentUser.uid, aliases);
	};
	const handleChangePassword = async (currentPassword, newPassword) => {
		return updateAccountPassword({
			username: user.username,
			currentPassword,
			newPassword
		});
	};
	const handleAddSchedule = async (input) => {
		const uid = auth?.currentUser?.uid || user.uid;
		let id = `sched-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createPersonalScheduleInFirestore(auth.currentUser.uid, input);
		} catch (err) {
			console.error(err);
		}
		const created = {
			id,
			uid,
			title: input.title,
			date: input.date,
			time: input.time,
			category: input.category,
			note: input.note,
			eloraRemind: input.eloraRemind,
			remindDaysBefore: input.remindDaysBefore,
			isCompleted: Boolean(input.isCompleted),
			createdAtMs: Date.now()
		};
		setPersonalSchedules((prev) => [created, ...prev].sort((a, b) => a.date.localeCompare(b.date) || (a.time || "23:59").localeCompare(b.time || "23:59")));
	};
	const handleToggleScheduleComplete = async (scheduleId, nextCompleted) => {
		setPersonalSchedules((prev) => prev.map((s) => s.id === scheduleId ? {
			...s,
			isCompleted: nextCompleted
		} : s));
		if (auth?.currentUser) try {
			await updatePersonalScheduleInFirestore(auth.currentUser.uid, scheduleId, { isCompleted: nextCompleted });
		} catch (err) {
			console.error(err);
		}
	};
	const handleToggleScheduleReminder = async (scheduleId, nextRemind) => {
		setPersonalSchedules((prev) => prev.map((s) => s.id === scheduleId ? {
			...s,
			eloraRemind: nextRemind
		} : s));
		if (auth?.currentUser) try {
			await updatePersonalScheduleInFirestore(auth.currentUser.uid, scheduleId, { eloraRemind: nextRemind });
		} catch (err) {
			console.error(err);
		}
	};
	const handleDeleteSchedule = async (scheduleId) => {
		setPersonalSchedules((prev) => prev.filter((s) => s.id !== scheduleId));
		if (auth?.currentUser) try {
			await deletePersonalScheduleInFirestore(auth.currentUser.uid, scheduleId);
		} catch (err) {
			console.error(err);
		}
	};
	const handleAskEloraAboutSchedule = (schedule) => {
		setShowScheduleReminderModal(false);
		handleNavigate("elora");
		const timeText = schedule.time ? ` pukul ${schedule.time}` : "";
		const noteText = schedule.note ? ` (${schedule.note})` : "";
		handleSendEloraMessage(`Elora, tolong ingatkan dan bantu aku menyiapkan jadwal "${schedule.title}" pada ${schedule.date}${timeText}${noteText}.`, "chat");
	};
	const handleLogout = async () => {
		try {
			if (auth?.currentUser) {
				await updateUserPresenceInFirestore(auth?.currentUser.uid, false, "welcome");
				await signOutFirebase();
			}
		} catch (err) {
			console.error(err);
		}
		staffSessionTokenRef.current = null;
		setIsSignedInLocally(false);
		setShowScheduleReminderModal(false);
		setPersonalSchedules([]);
		setUser(DEFAULT_USER);
		setCurrentScreen("welcome");
	};
	const handleAdminAddPet = async (data) => {
		let id = `pet-admin-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createPetInFirestore({
				ownerId: auth?.currentUser.uid,
				name: data.name,
				category: data.category,
				gender: data.gender,
				meta: data.meta,
				location: data.location,
				feeLabel: data.feeLabel,
				description: data.description,
				status: data.status,
				imageKey: data.imageKey,
				imageDataUrl: data.imageDataUrl
			});
		} catch (err) {
			console.error(err);
		}
		const newPet = {
			id,
			ownerId: auth?.currentUser?.uid || user.uid,
			name: data.name,
			category: data.category,
			gender: data.gender,
			meta: data.meta,
			location: data.location,
			feeLabel: data.feeLabel,
			description: data.description,
			status: data.status,
			imageKey: data.imageKey,
			imageDataUrl: data.imageDataUrl,
			isFavorited: false,
			isMine: true
		};
		setPets((prev) => [newPet, ...prev]);
	};
	const handleAdminUpdatePet = async (petId, data) => {
		const resolvedImageDataUrl = data.imageDataUrl ? data.imageDataUrl : void 0;
		setPets((prev) => prev.map((p) => p.id === petId ? {
			...p,
			...data,
			imageDataUrl: resolvedImageDataUrl
		} : p));
		if (auth?.currentUser) await updatePetInFirestore(petId, data);
	};
	const handleAdminDeletePet = async (petId) => {
		setPets((prev) => prev.filter((p) => p.id !== petId));
		if (auth?.currentUser) await deletePetInFirestore(petId);
	};
	const syncCatalogToBackend = (0, import_react.useCallback)(async (nextProducts, nextShopSettings, nextAdoptSettings, nextChristmasSettings) => {
		const token = await ensureAdminOrStaffToken();
		if (!token) return;
		await fetch("/api/petshop/sync-catalog", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`
			},
			body: JSON.stringify({
				...nextProducts ? { products: nextProducts } : {},
				...nextShopSettings ? { petshopSettings: nextShopSettings } : {},
				...nextAdoptSettings ? { adoptionSettings: nextAdoptSettings } : {},
				...nextChristmasSettings ? { christmasSettings: nextChristmasSettings } : {}
			})
		}).catch(() => {});
	}, [ensureAdminOrStaffToken]);
	const handleSaveAdoptionSettings = async (settings) => {
		setAdoptionSettings(settings);
		if (auth?.currentUser) await saveAdoptionSettingsInFirestore(settings);
		await syncCatalogToBackend(void 0, void 0, settings);
	};
	const handleSaveChristmasSettings = async (settings) => {
		setChristmasSettings(settings);
		if (auth?.currentUser) await saveChristmasSettingsInFirestore(settings);
		await syncCatalogToBackend(void 0, void 0, void 0, settings);
	};
	const handleSaveAdminQris = async (target, dataUrl) => {
		const token = await ensureAdminOrStaffToken();
		if (target === "adoption") {
			const next = {
				...adoptionSettings,
				adminQrisImageDataUrl: dataUrl || void 0
			};
			setAdoptionSettings(next);
			if (auth?.currentUser) await saveAdoptionSettingsInFirestore(next);
			if (token) await fetch("/api/payment-qris", {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`
				},
				body: JSON.stringify({ adminAdoptionQrisDataUrl: dataUrl })
			}).catch(() => {});
			return;
		}
		const nextShop = {
			...petshopSettings,
			adminQrisImageDataUrl: dataUrl || void 0
		};
		setPetshopSettings(nextShop);
		if (auth?.currentUser) await savePetshopSettingsInFirestore(nextShop);
		if (token) await fetch("/api/payment-qris", {
			method: "PUT",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`
			},
			body: JSON.stringify({ adminPetshopQrisDataUrl: dataUrl })
		}).catch(() => {});
	};
	const handleSaveVendorQris = async (dataUrl) => {
		const token = await ensureAdminOrStaffToken();
		const nextShop = {
			...petshopSettings,
			vendorQrisImageDataUrl: dataUrl || void 0
		};
		setPetshopSettings(nextShop);
		if (auth?.currentUser) await savePetshopSettingsInFirestore(nextShop);
		if (token) await fetch("/api/payment-qris", {
			method: "PUT",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`
			},
			body: JSON.stringify({ vendorPetshopQrisDataUrl: dataUrl })
		}).catch(() => {});
	};
	const handlePlacePetshopOrder = async (payload) => {
		const buyerId = auth?.currentUser?.uid || user.uid;
		const totalItemsCount = payload.items.reduce((sum, item) => sum + item.quantity, 0);
		const itemsSummary = payload.items.map((item) => `${item.product.name} x${item.quantity}`).join(", ");
		const paymentMethod = payload.paymentMethod || "QRIS Vendor";
		const paymentStatus = paymentMethod === "COD" ? "COD" : payload.qrisProofDataUrl && payload.sourceChannel === "Scan Kasir Vendor" ? "Terverifikasi" : "Menunggu Verifikasi";
		const sourceChannel = payload.sourceChannel || "Katalog";
		let id = `order-local-${Date.now()}`;
		if (auth?.currentUser) id = await createPetshopOrderInFirestore({
			buyerId,
			buyerName: payload.buyerName,
			contact: payload.contact,
			shippingAddress: payload.shippingAddress,
			note: payload.note,
			itemsSummary,
			totalItemsCount,
			subtotalIdr: payload.subtotalIdr,
			shippingFeeIdr: payload.shippingFeeIdr,
			handlingFeeIdr: payload.handlingFeeIdr,
			totalIdr: payload.totalIdr,
			status: "Menunggu",
			paymentMethod,
			qrisProofDataUrl: payload.qrisProofDataUrl,
			paymentStatus,
			sourceChannel
		});
		else try {
			const res = await fetch("/api/petshop/orders", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					buyerId,
					buyerName: payload.buyerName,
					contact: payload.contact,
					shippingAddress: payload.shippingAddress,
					note: payload.note,
					itemsSummary,
					totalItemsCount,
					subtotalIdr: payload.subtotalIdr,
					shippingFeeIdr: payload.shippingFeeIdr,
					handlingFeeIdr: payload.handlingFeeIdr,
					totalIdr: payload.totalIdr,
					status: "Menunggu",
					paymentMethod,
					qrisProofDataUrl: payload.qrisProofDataUrl,
					paymentStatus,
					sourceChannel
				})
			});
			if (res.ok) {
				const data = await res.json();
				if (data.item?.id) id = data.item.id;
			}
		} catch {}
		const newOrder = {
			id,
			buyerId,
			buyerName: payload.buyerName,
			contact: payload.contact,
			shippingAddress: payload.shippingAddress,
			note: payload.note,
			itemsSummary,
			totalItemsCount,
			subtotalIdr: payload.subtotalIdr,
			shippingFeeIdr: payload.shippingFeeIdr,
			handlingFeeIdr: payload.handlingFeeIdr,
			totalIdr: payload.totalIdr,
			status: "Menunggu",
			paymentMethod,
			qrisProofDataUrl: payload.qrisProofDataUrl,
			paymentStatus,
			sourceChannel,
			createdAtLabel: "Baru saja"
		};
		setPetshopOrders((prev) => [newOrder, ...prev]);
		const qtyByProductId = new Map(payload.items.map((item) => [item.product.id, item.quantity]));
		const updatedProducts = petshopProducts.map((prod) => {
			const orderedQty = qtyByProductId.get(prod.id);
			if (!orderedQty) return prod;
			const nextStock = Math.max(0, prod.stock - orderedQty);
			return {
				...prod,
				stock: nextStock,
				status: nextStock === 0 ? "Habis" : prod.status
			};
		});
		setPetshopProducts(updatedProducts);
		syncCatalogToBackend(updatedProducts);
	};
	const handleAdminAddPetshopProduct = async (data) => {
		let id = `shop-local-${Date.now()}`;
		if (auth?.currentUser) try {
			id = await createPetshopProductInFirestore(data);
		} catch (err) {
			console.error(err);
		}
		const nextList = [{
			...data,
			id
		}, ...petshopProducts];
		setPetshopProducts(nextList);
		await syncCatalogToBackend(nextList);
	};
	const handleAdminUpdatePetshopProduct = async (productId, updates) => {
		const nextList = petshopProducts.map((p) => p.id === productId ? {
			...p,
			...updates
		} : p);
		setPetshopProducts(nextList);
		if (auth?.currentUser) await updatePetshopProductInFirestore(productId, updates);
		await syncCatalogToBackend(nextList);
	};
	const handleAdminDeletePetshopProduct = async (productId) => {
		const nextList = petshopProducts.filter((p) => p.id !== productId);
		setPetshopProducts(nextList);
		if (auth?.currentUser) await deletePetshopProductInFirestore(productId);
		await syncCatalogToBackend(nextList);
	};
	const handleSavePetshopSettings = async (settings) => {
		setPetshopSettings(settings);
		if (auth?.currentUser) await savePetshopSettingsInFirestore(settings);
		await syncCatalogToBackend(void 0, settings);
	};
	const handleUpdatePetshopOrderStatus = async (orderId, status, paymentStatus) => {
		setPetshopOrders((prev) => prev.map((o) => o.id === orderId ? {
			...o,
			status,
			paymentStatus: paymentStatus || o.paymentStatus
		} : o));
		if (auth?.currentUser) await updatePetshopOrderStatusInFirestore(orderId, status, paymentStatus);
		const token = await ensureAdminOrStaffToken();
		if (token) await fetch(`/api/petshop/orders/${encodeURIComponent(orderId)}`, {
			method: "PATCH",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`
			},
			body: JSON.stringify({
				status,
				...paymentStatus ? { paymentStatus } : {}
			})
		}).catch(() => {});
	};
	const handleUpdateReportStatus = (reportId, status) => {
		setReports((prev) => prev.map((r) => r.id === reportId ? {
			...r,
			status
		} : r));
		if (auth?.currentUser) updateReportStatusInFirestore(reportId, status);
	};
	const handleSeedDatabase = async () => {
		if (!auth?.currentUser) return;
		await seedStarterDatabaseInFirestore(auth?.currentUser.uid, user.displayName);
		await hydrateCloudWorkspace(auth?.currentUser.uid, user.role === "admin");
	};
	const challengePost = (0, import_react.useMemo)(() => posts.find((p) => p.isChallengeFeatured) || posts[0] || INITIAL_POSTS[1], [posts]);
	const showMobileBottomNav = !(currentScreen === "welcome" || currentScreen === "register") && currentScreen !== "elora" && currentScreen !== "karaoke";
	const showChristmasOverlay = currentScreen === "welcome" || currentScreen === "beranda" || currentScreen === "elora" || currentScreen === "diary" || currentScreen === "profil" || currentScreen === "petshop" || currentScreen === "pets";
	if (currentScreen === "welcome") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasHomeOverlay, { settings: christmasSettings }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WelcomeScreen, {
			onNavigate: handleNavigate,
			onGoogleLogin: handleGoogleLogin,
			onUsernameLogin: handleUsernameLogin,
			authLoading,
			authError
		}),
		(authLoading || cloudHydrating) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, {
			overlay: true,
			size: "lg",
			label: authLoading ? "Menghubungkan akun..." : "Menyinkronkan ruang tenang...",
			sublabel: "Sebentar ya, kami sedang menyiapkan ruang amanmu"
		})
	] });
	if (currentScreen === "register") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
		fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, {
			fullScreen: true,
			size: "lg",
			label: "Menyiapkan pendaftaran...",
			sublabel: "Memuat formulir ruang aman Lunea"
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RegisterScreen, {
			onNavigate: handleNavigate,
			onCompleteRegistration: handleCompleteRegistration,
			authLoading,
			authError
		})
	}), (authLoading || cloudHydrating) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, {
		overlay: true,
		size: "lg",
		label: authLoading ? "Menyimpan akun..." : "Menyinkronkan ruang tenang..."
	})] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col md:flex-row",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				className: "fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat",
				style: { backgroundImage: `url('${LUNEA_IMAGES.appSkyBackground}')` }
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				className: "fixed inset-0 z-0 pointer-events-none bg-light-surface/20 dark:bg-dark-surface/85"
			}),
			showChristmasOverlay && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChristmasHomeOverlay, { settings: christmasSettings }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DesktopSidebar, {
				currentScreen,
				onNavigate: handleNavigate,
				user,
				isDark,
				onToggleTheme: () => setIsDark((prev) => !prev)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "relative z-10 flex-1 min-w-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Suspense, {
					fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, {
						fullScreen: true,
						size: "lg",
						label: "Memuat ruang tenang...",
						sublabel: "Menyiapkan halaman dengan cepat dan lembut"
					}),
					children: [
						currentScreen === "beranda" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BerandaScreen, {
							user,
							posts,
							notifications,
							spotlightOffer,
							spotlightFeedback,
							christmasSettings,
							onNavigate: handleNavigate,
							onToggleLikePost: handleToggleLikePost,
							onToggleBookmarkPost: handleToggleBookmarkPost,
							onAddComment: handleAddComment,
							onCreatePost: handleCreatePost,
							onDeletePost: handleDeletePost,
							onReportPost: handleReportPost,
							onExpandComments: handleExpandComments,
							onAcceptSpotlight: handleAcceptSpotlightOffer,
							onRejectSpotlight: handleRejectSpotlightOffer,
							onRerollSpotlight: () => handleRerollSpotlightOffer("post"),
							onRespondEntrySpotlight: handleRespondEntrySpotlight,
							onMarkNotificationsRead: () => setNotifications((prev) => prev.map((n) => ({
								...n,
								read: true
							})))
						}),
						currentScreen === "elora" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EloraScreen, {
							user,
							messages: eloraMessages,
							upcomingReminders: activeScheduleReminders,
							onSendMessage: handleSendEloraMessage,
							onAppendVoiceTurn: handleAppendEloraVoiceTurn,
							onNavigate: handleNavigate,
							onMarkScheduleComplete: (scheduleId) => handleToggleScheduleComplete(scheduleId, true),
							isSending: eloraSending,
							errorMsg: eloraError
						}),
						currentScreen === "diary" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DiaryScreen, {
							userUid: user.uid,
							diaries,
							spotlightOffer,
							spotlightFeedback,
							onNavigate: handleNavigate,
							onToggleFavorite: handleToggleFavoriteDiary,
							onCreateDiary: handleCreateDiary,
							onUpdateDiary: handleUpdateDiary,
							onDeleteDiary: handleDeleteDiary,
							onAcceptSpotlight: handleAcceptSpotlightOffer,
							onRejectSpotlight: handleRejectSpotlightOffer,
							onRerollSpotlight: () => handleRerollSpotlightOffer("diary"),
							onRespondEntrySpotlight: handleRespondEntrySpotlight
						}),
						currentScreen === "tantangan" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TantanganScreen, {
							user,
							challengePost,
							poll,
							spotlightOffer,
							spotlightFeedback,
							initialTab: tantanganTab,
							onNavigate: handleNavigate,
							onSubmitChallengeComment: handleSubmitChallengeComment,
							onVotePoll: handleVotePoll,
							onDeleteChallengePost: handleDeletePost,
							onDeletePoll: handleDeletePoll,
							onAcceptSpotlight: handleAcceptSpotlightOffer,
							onRejectSpotlight: handleRejectSpotlightOffer,
							onRerollSpotlight: () => handleRerollSpotlightOffer()
						}, `tantangan-${tantanganTab}`),
						currentScreen === "karaoke" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KaraokeScreen, {
							user,
							userUid: user.uid,
							playlists,
							initialPlaylistId: activeKaraokePlaylistId,
							karaokeRooms,
							activeRoomId: activeKaraokeRoomId,
							duetRequests: karaokeDuetRequests,
							onSelectRoom: (roomId) => setActiveKaraokeRoomId(roomId),
							onSaveRoom: handleSaveKaraokeRoom,
							onDeleteRoom: handleDeleteKaraokeRoom,
							onRequestDuet: handleRequestKaraokeDuet,
							onRespondDuetRequest: handleRespondKaraokeDuetRequest,
							onCancelDuetRequest: handleCancelKaraokeDuetRequest,
							onNavigate: handleNavigate,
							onAddPlaylist: handleAddKaraokePlaylist,
							onTogglePlaylistVisibility: handleTogglePlaylistVisibility,
							onDeletePlaylist: handleDeletePlaylist
						}),
						currentScreen === "podcast" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PodcastScreen, {
							user,
							podcasts,
							playlists,
							messages: podcastMessages,
							joinRequests: podcastJoinRequests,
							onNavigate: handleNavigate,
							onSelectPodcast: (pid) => setActivePodcastId(pid),
							onToggleRemind: handleTogglePodcastRemind,
							onCreatePodcast: handleCreatePodcast,
							onAddPlaylist: handleAddKaraokePlaylist,
							onUpdatePodcastSettings: handleUpdatePodcastSettings,
							onTogglePodcastLive: handleTogglePodcastLive,
							onDeletePodcast: handleDeletePodcast,
							onSendLiveMessage: handleSendLiveMessage,
							onRequestJoinPodcast: handleRequestJoinPodcast,
							onRespondJoinRequest: handleRespondJoinRequest,
							onCancelJoinRequest: handleCancelJoinRequest
						}),
						currentScreen === "pets" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetsScreen, {
							pets,
							adoptionRequests,
							adoptionSettings,
							onNavigate: handleNavigate,
							onToggleFavoritePet: handleToggleFavoritePet,
							onSubmitAdoption: handleSubmitAdoption,
							onUpdateAdoptionStatus: handleUpdateAdoptionStatus,
							onCreatePetOffer: handleCreatePetOffer,
							onDeletePetOffer: handleDeletePetOffer,
							onReportPet: handleReportPet
						}),
						currentScreen === "petshop" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetshopScreen, {
							user,
							products: petshopProducts,
							settings: petshopSettings,
							orders: petshopOrders,
							initialProductId: deepLinkProductId,
							onClearInitialProduct: () => setDeepLinkProductId(null),
							onNavigate: handleNavigate,
							onPlaceOrder: handlePlacePetshopOrder
						}),
						currentScreen === "vendor" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VendorPetshopScreen, {
							user,
							products: petshopProducts,
							petshopSettings,
							adoptionSettings,
							orders: petshopOrders,
							adoptionRequests,
							onNavigate: handleNavigate,
							onAddProduct: handleAdminAddPetshopProduct,
							onUpdateProduct: handleAdminUpdatePetshopProduct,
							onDeleteProduct: handleAdminDeletePetshopProduct,
							onSavePetshopSettings: handleSavePetshopSettings,
							onSaveAdoptionSettings: handleSaveAdoptionSettings,
							onSaveVendorQris: handleSaveVendorQris,
							onSaveAdminQris: handleSaveAdminQris,
							onPlacePosOrder: handlePlacePetshopOrder,
							onUpdateOrderStatus: handleUpdatePetshopOrderStatus,
							onUpdateAdoptionStatus: handleUpdateAdoptionStatus
						}),
						currentScreen === "profil" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfilScreen, {
							user,
							diaries,
							playlists,
							schedules: personalSchedules,
							bookmarkedPostsCount: posts.filter((p) => p.isBookmarked).length,
							myPetsCount: pets.filter((p) => p.isMine || p.ownerId === user.uid).length,
							petshopOrdersCount: petshopOrders.filter((o) => o.buyerId === user.uid || o.buyerId === "local-dreamer" || o.buyerId === "me").length,
							isDark,
							onToggleTheme: () => setIsDark((prev) => !prev),
							onNavigate: handleNavigate,
							onUpdateProfile: handleUpdateProfile,
							onReplayBirthdaySplash: () => setShowBirthdaySplash(true),
							onAddSchedule: handleAddSchedule,
							onToggleScheduleComplete: handleToggleScheduleComplete,
							onToggleScheduleReminder: handleToggleScheduleReminder,
							onDeleteSchedule: handleDeleteSchedule,
							onAskEloraAboutSchedule: handleAskEloraAboutSchedule,
							onUpdateNotificationPrefs: handleUpdateNotificationPrefs,
							onAddKaraokePlaylist: handleAddKaraokePlaylist,
							onTogglePlaylistVisibility: handleTogglePlaylistVisibility,
							onDeletePlaylist: handleDeletePlaylist,
							onOpenKaraokePlaylist: (playlistId) => {
								setActiveKaraokePlaylistId(playlistId);
								handleNavigate("karaoke");
							},
							onUpdateAliases: handleUpdateAliases,
							onChangePassword: handleChangePassword,
							onGoogleSync: handleGoogleLogin,
							onLogout: handleLogout
						}),
						currentScreen === "admin" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminScreen, {
							isCloudAdmin: Boolean(user.isCloudSynced && user.role === "admin"),
							pets,
							adoptionRequests,
							adminUsers,
							reports,
							adoptionSettings,
							petshopProducts,
							petshopSettings,
							petshopOrders,
							analytics: adminAnalytics,
							analyticsLoading,
							onRefreshAnalytics: refreshAdminAnalytics,
							onNavigate: handleNavigate,
							onAddPet: handleAdminAddPet,
							onUpdatePet: handleAdminUpdatePet,
							onDeletePet: handleAdminDeletePet,
							onUpdateAdoptionStatus: handleUpdateAdoptionStatus,
							onSaveSettings: handleSaveAdoptionSettings,
							onSaveAdminQris: handleSaveAdminQris,
							onAddPetshopProduct: handleAdminAddPetshopProduct,
							onUpdatePetshopProduct: handleAdminUpdatePetshopProduct,
							onDeletePetshopProduct: handleAdminDeletePetshopProduct,
							onSavePetshopSettings: handleSavePetshopSettings,
							onUpdatePetshopOrderStatus: handleUpdatePetshopOrderStatus,
							onUpdateReportStatus: handleUpdateReportStatus,
							onSeedDatabase: handleSeedDatabase,
							staffAccounts,
							staffAccountsLoading,
							onRefreshStaffAccounts: handleRefreshStaffAccounts,
							onCreateStaffAccount: handleCreateStaffAccount,
							onUpdateStaffAccount: handleUpdateStaffAccount,
							onDeleteStaffAccount: handleDeleteStaffAccount,
							christmasSettings,
							onSaveChristmasSettings: handleSaveChristmasSettings
						})
					]
				})
			}),
			showMobileBottomNav && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BottomNav, {
				currentScreen,
				onNavigate: handleNavigate
			}),
			eloraGuardianNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				"aria-live": "assertive",
				className: "fixed top-4 left-1/2 -translate-x-1/2 z-[120] max-w-md w-[calc(100%-2rem)] rounded-2xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error/40 shadow-xl px-4 py-3 flex items-start gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-lg shrink-0 mt-0.5",
						"aria-hidden": "true",
						children: "shield_lock"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-title text-label-lg",
							children: "Penjaga Ruang Aman Elora"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-body text-body-sm mt-0.5",
							children: eloraGuardianNotice
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setEloraGuardianNotice(null),
						"aria-label": "Tutup peringatan moderasi Elora",
						className: "p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-body-md",
							"aria-hidden": "true",
							children: "close"
						})
					})
				]
			}),
			(authLoading || cloudHydrating) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NeonHeartLoader, {
				overlay: true,
				size: "lg",
				label: "Menyinkronkan ruang tenang...",
				sublabel: "Memuat pembaruan terbaru untukmu"
			}),
			showBirthdaySplash && user.birthDate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EloraBirthdaySplash, {
				displayName: user.displayName,
				birthDate: user.birthDate,
				onClose: () => setShowBirthdaySplash(false),
				onTalkToElora: () => {
					setShowBirthdaySplash(false);
					handleNavigate("elora");
				}
			}),
			showScheduleReminderModal && !showBirthdaySplash && activeScheduleReminders.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EloraScheduleReminderBanner, {
				displayName: user.displayName,
				reminders: activeScheduleReminders,
				onDismiss: () => setShowScheduleReminderModal(false),
				onMarkComplete: async (scheduleId) => {
					await handleToggleScheduleComplete(scheduleId, true);
					setShowScheduleReminderModal(false);
				},
				onOpenCalendar: () => {
					setShowScheduleReminderModal(false);
					handleNavigate("profil");
				},
				onTalkToElora: (rem) => handleAskEloraAboutSchedule(rem.schedule)
			})
		]
	});
}
// src/components/AppSecurityGuard.tsx
/**
* Global runtime guard across every Lunea screen:
* 1. Locks mobile pinch-zoom, double-tap zoom, Safari gesture zoom, and Ctrl/Cmd+wheel zoom.
* 2. Protects all photos & images from right-click / long-press saving, dragging, or copying.
* 3. Renders an instant privacy blackout curtain on app/tab switch, focus loss, or screenshot key combinations.
*/
function AppSecurityGuard() {
	const [privacyShieldReason, setPrivacyShieldReason] = (0, import_react.useState)(null);
	const [guardNotice, setGuardNotice] = (0, import_react.useState)(null);
	const noticeTimerRef = (0, import_react.useRef)(null);
	const screenshotShieldTimerRef = (0, import_react.useRef)(null);
	const blurReleaseTimerRef = (0, import_react.useRef)(null);
	const showGuardNotice = (0, import_react.useCallback)((message) => {
		setGuardNotice(message);
		if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
		noticeTimerRef.current = window.setTimeout(() => {
			setGuardNotice(null);
		}, 3e3);
	}, []);
	const triggerScreenshotShield = (0, import_react.useCallback)((message = "Tangkapan layar dan pengunduhan gambar dinonaktifkan demi keamanan ruang Lunea.") => {
		setPrivacyShieldReason("screenshot");
		showGuardNotice(message);
		try {
			if (navigator.clipboard?.writeText) navigator.clipboard.writeText("").catch(() => {});
		} catch {}
		if (screenshotShieldTimerRef.current !== null) window.clearTimeout(screenshotShieldTimerRef.current);
		screenshotShieldTimerRef.current = window.setTimeout(() => {
			setPrivacyShieldReason((prev) => prev === "screenshot" ? null : prev);
		}, 1800);
	}, [showGuardNotice]);
	(0, import_react.useEffect)(() => {
		const handleGesture = (e) => {
			e.preventDefault();
		};
		const handleTouchStart = (e) => {
			if (e.touches.length > 1) e.preventDefault();
		};
		const handleTouchMove = (e) => {
			if (e.touches.length > 1) e.preventDefault();
		};
		let lastTouchEnd = 0;
		const handleTouchEnd = (e) => {
			const target = e.target;
			const isEditable = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT" || target?.isContentEditable;
			const now = Date.now();
			if (!isEditable && now - lastTouchEnd <= 300) e.preventDefault();
			lastTouchEnd = now;
		};
		const handleWheel = (e) => {
			if (e.ctrlKey || e.metaKey) e.preventDefault();
		};
		const isMediaOrProtectedTarget = (target) => {
			const el = target;
			if (!el) return false;
			const tag = el.tagName;
			if (tag === "IMG" || tag === "PICTURE" || tag === "VIDEO" || tag === "CANVAS" || el.dataset?.protectedMedia === "true") return true;
			if (typeof el.closest === "function") {
				if (el.closest("[data-protected-media=\"true\"], picture")) return true;
			}
			return false;
		};
		const handleContextMenu = (e) => {
			const target = e.target;
			if (!(target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable)) {
				e.preventDefault();
				if (isMediaOrProtectedTarget(target) || target?.querySelector?.("img")) showGuardNotice("Foto dan gambar di Lunea dilindungi dan tidak dapat disimpan.");
			}
		};
		const handleDragStart = (e) => {
			if (isMediaOrProtectedTarget(e.target)) {
				e.preventDefault();
				showGuardNotice("Foto dan gambar tidak dapat diseret atau diunduh.");
			} else if (e.target?.tagName === "IMG") e.preventDefault();
		};
		const handleCopyOrCut = (e) => {
			const target = e.target;
			if (!(target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable) && isMediaOrProtectedTarget(target)) {
				e.preventDefault();
				showGuardNotice("Media dan gambar dilindungi dari penyalinan.");
			}
		};
		const handleKeyDown = (e) => {
			const key = e.key?.toLowerCase() || "";
			const mod = e.ctrlKey || e.metaKey;
			if (mod && (key === "+" || key === "=" || key === "-" || key === "_" || key === "0")) {
				e.preventDefault();
				return;
			}
			if (e.key === "PrintScreen" || e.keyCode === 44) {
				e.preventDefault();
				triggerScreenshotShield();
				return;
			}
			if ((e.metaKey || e.ctrlKey) && e.shiftKey && (key === "3" || key === "4" || key === "5" || key === "s")) {
				e.preventDefault();
				triggerScreenshotShield();
				return;
			}
			if (mod && (key === "p" || key === "s" || key === "u")) {
				e.preventDefault();
				triggerScreenshotShield("Pencetakan halaman dan penyimpanan aset gambar dinonaktifkan.");
			}
		};
		const handleKeyUp = (e) => {
			if (e.key === "PrintScreen" || e.keyCode === 44) triggerScreenshotShield();
		};
		const handleVisibilityChange = () => {
			if (document.visibilityState !== "visible") {
				if (blurReleaseTimerRef.current !== null) {
					window.clearTimeout(blurReleaseTimerRef.current);
					blurReleaseTimerRef.current = null;
				}
				setPrivacyShieldReason("blur");
			} else {
				if (blurReleaseTimerRef.current !== null) window.clearTimeout(blurReleaseTimerRef.current);
				blurReleaseTimerRef.current = window.setTimeout(() => {
					setPrivacyShieldReason((prev) => prev === "blur" ? null : prev);
				}, 180);
			}
		};
		const handleWindowBlur = () => {
			if (blurReleaseTimerRef.current !== null) {
				window.clearTimeout(blurReleaseTimerRef.current);
				blurReleaseTimerRef.current = null;
			}
			setPrivacyShieldReason((prev) => prev || "blur");
		};
		const handleWindowFocus = () => {
			if (blurReleaseTimerRef.current !== null) window.clearTimeout(blurReleaseTimerRef.current);
			blurReleaseTimerRef.current = window.setTimeout(() => {
				setPrivacyShieldReason((prev) => prev === "blur" ? null : prev);
			}, 180);
		};
		const handleBeforePrint = () => {
			triggerScreenshotShield("Pencetakan layar tidak diizinkan.");
		};
		const hardenImgElement = (img) => {
			img.setAttribute("draggable", "false");
			img.setAttribute("data-protected-media", "true");
			img.style.setProperty("-webkit-touch-callout", "none");
			img.style.setProperty("-webkit-user-select", "none");
			img.style.setProperty("user-select", "none");
			img.style.setProperty("-webkit-user-drag", "none");
		};
		document.querySelectorAll("img").forEach(hardenImgElement);
		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) mutation.addedNodes.forEach((node) => {
				if (node instanceof HTMLImageElement) hardenImgElement(node);
				else if (node instanceof HTMLElement) node.querySelectorAll?.("img").forEach(hardenImgElement);
			});
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true
		});
		document.addEventListener("gesturestart", handleGesture, { passive: false });
		document.addEventListener("gesturechange", handleGesture, { passive: false });
		document.addEventListener("gestureend", handleGesture, { passive: false });
		document.addEventListener("touchstart", handleTouchStart, { passive: false });
		document.addEventListener("touchmove", handleTouchMove, { passive: false });
		document.addEventListener("touchend", handleTouchEnd, { passive: false });
		document.addEventListener("wheel", handleWheel, { passive: false });
		document.addEventListener("contextmenu", handleContextMenu);
		document.addEventListener("dragstart", handleDragStart);
		document.addEventListener("copy", handleCopyOrCut);
		document.addEventListener("keydown", handleKeyDown);
		document.addEventListener("keyup", handleKeyUp);
		document.addEventListener("visibilitychange", handleVisibilityChange);
		window.addEventListener("blur", handleWindowBlur);
		window.addEventListener("focus", handleWindowFocus);
		window.addEventListener("beforeprint", handleBeforePrint);
		return () => {
			observer.disconnect();
			document.removeEventListener("gesturestart", handleGesture);
			document.removeEventListener("gesturechange", handleGesture);
			document.removeEventListener("gestureend", handleGesture);
			document.removeEventListener("touchstart", handleTouchStart);
			document.removeEventListener("touchmove", handleTouchMove);
			document.removeEventListener("touchend", handleTouchEnd);
			document.removeEventListener("wheel", handleWheel);
			document.removeEventListener("contextmenu", handleContextMenu);
			document.removeEventListener("dragstart", handleDragStart);
			document.removeEventListener("copy", handleCopyOrCut);
			document.removeEventListener("keydown", handleKeyDown);
			document.removeEventListener("keyup", handleKeyUp);
			document.removeEventListener("visibilitychange", handleVisibilityChange);
			window.removeEventListener("blur", handleWindowBlur);
			window.removeEventListener("focus", handleWindowFocus);
			window.removeEventListener("beforeprint", handleBeforePrint);
			if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
			if (screenshotShieldTimerRef.current !== null) window.clearTimeout(screenshotShieldTimerRef.current);
			if (blurReleaseTimerRef.current !== null) window.clearTimeout(blurReleaseTimerRef.current);
		};
	}, [showGuardNotice, triggerScreenshotShield]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [privacyShieldReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"aria-live": "assertive",
		className: "fixed inset-0 z-[9999] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-gutter-xl text-center text-white select-none",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-gutter-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined text-3xl text-pink-300",
					"aria-hidden": "true",
					children: "verified_user"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-headline text-headline-md text-white",
				children: "Privasi Layar Lunea Dilindungi"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-body text-body-md text-white/75 max-w-sm mt-gutter-xs",
				children: "Tampilan disembunyikan sementara untuk melindungi konten pribadi dan aset foto dari tangkapan layar."
			})
		]
	}), guardNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		className: "fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[9998] px-gutter-lg py-gutter-sm rounded-2xl bg-neutral-900/95 text-white border border-white/15 shadow-xl flex items-center gap-gutter-sm max-w-[92vw]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "material-symbols-outlined text-pink-300 text-lg shrink-0",
			"aria-hidden": "true",
			children: "shield_lock"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-body text-body-sm",
			children: guardNotice
		})]
	})] });
}
// src/components/ErrorBoundary.tsx
var ErrorBoundary = class extends import_react.Component {
	constructor(..._args) {
		super(..._args);
		this.state = {
			hasError: false,
			message: ""
		};
	}
	static getDerivedStateFromError(error) {
		return {
			hasError: true,
			message: error.message || "Terjadi kendala pada aplikasi."
		};
	}
	componentDidCatch(error, info) {
		console.error("Lunea ErrorBoundary caught:", error, info);
	}
	render() {
		if (this.state.hasError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-md w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-6 shadow-sm flex flex-col gap-4 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-12 h-12 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-center mx-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-headline-md",
							"aria-hidden": "true",
							children: "error"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-headline text-headline-md",
						children: "Ada Sedikit Gangguan"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant break-words",
						children: this.state.message
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => window.location.reload(),
						className: "w-full py-3 px-6 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg",
						children: "Muat Ulang Halaman"
					})
				]
			})
		});
		return this.props.children;
	}
};
// src/main.tsx
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ErrorBoundary, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppSecurityGuard, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {})] }));
export { getMonthNotableEvents as A, INDONESIAN_DAY_SHORT as C, formatScheduleCategoryLabel as D, formatIndonesianDateFull as E, parseBirthDateParts as F, toLocalIsoDate as M, formatBirthDateIndo as N, getIndonesianHolidaysForDate as O, isBirthdayCelebrationActive as P, isChristmasThemeActive as S, buildMonthCalendarGrid as T, getPetImage as _, LuneaBrand as a, ChristmasFestiveBanner as b, ADMIN_USER_LIST as c, PETSHOP_CATEGORY_OPTIONS as d, PET_CATEGORY_OPTIONS as f, getPetCategory as g, getKaraokeImage as h, NeonHeartLoader as i, getUpcomingPersonalSchedules as j, getIndonesianNationalDaysForDate as k, INITIAL_CHRISTMAS_SETTINGS as l, getDiaryImage as m, MOOD_OPTIONS as n, AvatarBadge as o, formatRupiah as p, getMoodOption as r, ResilientImage as s, moderateEloraText as t, LUNEA_IMAGES as u, getPetshopProductImage as v, INDONESIAN_MONTH_NAMES as w, getChristmasStatusSummary as x, getPodcastImage as y };
