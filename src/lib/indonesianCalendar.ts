import { parseBirthDateParts } from './birthdayHelper';
import type { PersonalScheduleItem, ScheduleCategory } from '../types/lunea';

export interface CalendarHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  description?: string;
}

export interface CalendarNationalDay {
  monthDay: string; // MM-DD
  name: string;
}

export interface ActiveEloraReminder {
  schedule: PersonalScheduleItem;
  daysUntil: number;
  urgency: 'sekarang' | 'hari_ini' | 'besok' | 'mendatang';
  timingLabel: string;
  eloraMessage: string;
}

// Hari Libur Nasional Indonesia resmi (SKB 3 Menteri 2025, 2026, 2027)
const DATED_NATIONAL_HOLIDAYS: Record<string, { name: string; description?: string }[]> = {
  // 2025
  '2025-01-27': [{ name: 'Isra Mikraj Nabi Muhammad SAW' }],
  '2025-01-29': [{ name: 'Tahun Baru Imlek 2576 Kongzili' }],
  '2025-03-29': [{ name: 'Hari Suci Nyepi Tahun Baru Saka 1947' }],
  '2025-03-31': [{ name: 'Hari Raya Idul Fitri 1446 H' }],
  '2025-04-01': [{ name: 'Hari Raya Idul Fitri 1446 H' }],
  '2025-04-18': [{ name: 'Wafat Yesus Kristus' }],
  '2025-04-20': [{ name: 'Kebangkitan Yesus Kristus (Paskah)' }],
  '2025-05-12': [{ name: 'Hari Raya Waisak 2569 BE' }],
  '2025-05-29': [{ name: 'Kenaikan Yesus Kristus' }],
  '2025-06-06': [{ name: 'Hari Raya Idul Adha 1446 H' }],
  '2025-06-27': [{ name: '1 Muharam Tahun Baru Islam 1447 H' }],
  '2025-09-05': [{ name: 'Maulid Nabi Muhammad SAW' }],

  // 2026
  '2026-01-16': [{ name: 'Isra Mikraj Nabi Muhammad SAW' }],
  '2026-02-17': [{ name: 'Tahun Baru Imlek 2577 Kongzili' }],
  '2026-03-19': [{ name: 'Hari Suci Nyepi Tahun Baru Saka 1948' }],
  '2026-03-21': [{ name: 'Hari Raya Idul Fitri 1447 H' }],
  '2026-03-22': [{ name: 'Hari Raya Idul Fitri 1447 H' }],
  '2026-04-03': [{ name: 'Wafat Yesus Kristus (Jumat Agung)' }],
  '2026-04-05': [{ name: 'Kebangkitan Yesus Kristus (Paskah)' }],
  '2026-05-14': [{ name: 'Kenaikan Yesus Kristus' }],
  '2026-05-27': [{ name: 'Hari Raya Idul Adha 1447 H' }],
  '2026-05-31': [{ name: 'Hari Raya Waisak 2570 BE' }],
  '2026-06-16': [{ name: '1 Muharam Tahun Baru Islam 1448 H' }],
  '2026-08-25': [{ name: 'Maulid Nabi Muhammad SAW' }],

  // 2027
  '2027-01-05': [{ name: 'Isra Mikraj Nabi Muhammad SAW' }],
  '2027-02-06': [{ name: 'Tahun Baru Imlek 2578 Kongzili' }],
  '2027-03-09': [{ name: 'Hari Suci Nyepi Tahun Baru Saka 1949' }],
  '2027-03-10': [{ name: 'Hari Raya Idul Fitri 1448 H' }],
  '2027-03-11': [{ name: 'Hari Raya Idul Fitri 1448 H' }],
  '2027-03-26': [{ name: 'Wafat Yesus Kristus (Jumat Agung)' }],
  '2027-03-28': [{ name: 'Kebangkitan Yesus Kristus (Paskah)' }],
  '2027-05-06': [{ name: 'Kenaikan Yesus Kristus' }],
  '2027-05-17': [{ name: 'Hari Raya Idul Adha 1448 H' }],
  '2027-05-20': [{ name: 'Hari Raya Waisak 2571 BE' }],
  '2027-06-06': [{ name: '1 Muharam Tahun Baru Islam 1449 H' }],
  '2027-08-14': [{ name: 'Maulid Nabi Muhammad SAW' }],
};

// Hari Libur Nasional berulang setiap tahun
const FIXED_ANNUAL_NATIONAL_HOLIDAYS: Record<string, { name: string; description?: string }[]> = {
  '01-01': [{ name: 'Tahun Baru Masehi', description: 'Hari Libur Nasional' }],
  '05-01': [{ name: 'Hari Buruh Internasional', description: 'Hari Libur Nasional' }],
  '06-01': [{ name: 'Hari Lahir Pancasila', description: 'Hari Libur Nasional' }],
  '08-17': [{ name: 'Hari Kemerdekaan Republik Indonesia', description: 'HUT Proklamasi RI' }],
  '12-25': [{ name: 'Hari Raya Natal', description: 'Kelahiran Yesus Kristus' }],
};

// Hari Besar Nasional & Hari Peringatan Nasional Indonesia (berulang tahunan)
const FIXED_NATIONAL_OBSERVANCES: Record<string, string[]> = {
  '01-10': ['Hari Gerakan Satu Juta Pohon'],
  '01-25': ['Hari Gizi Nasional'],
  '02-09': ['Hari Pers Nasional'],
  '02-21': ['Hari Peduli Sampah Nasional'],
  '03-08': ['Hari Perempuan Internasional'],
  '03-09': ['Hari Musik Nasional'],
  '03-30': ['Hari Film Nasional'],
  '04-06': ['Hari Nelayan Indonesia'],
  '04-21': ['Hari Kartini'],
  '04-22': ['Hari Bumi'],
  '05-02': ['Hari Pendidikan Nasional (Hardiknas)'],
  '05-20': ['Hari Kebangkitan Nasional (Harkitnas)'],
  '06-05': ['Hari Lingkungan Hidup Sedunia'],
  '06-29': ['Hari Keluarga Nasional (Harganas)'],
  '07-23': ['Hari Anak Nasional'],
  '08-10': ['Hari Kebangkitan Teknologi Nasional'],
  '08-14': ['Hari Pramuka'],
  '09-04': ['Hari Pelanggan Nasional'],
  '09-09': ['Hari Olahraga Nasional (Haornas)'],
  '09-24': ['Hari Tani Nasional'],
  '10-01': ['Hari Kesaktian Pancasila'],
  '10-02': ['Hari Batik Nasional'],
  '10-05': ['Hari Tentara Nasional Indonesia (TNI)'],
  '10-10': ['Hari Kesehatan Jiwa Sedunia'],
  '10-22': ['Hari Santri Nasional'],
  '10-28': ['Hari Sumpah Pemuda'],
  '11-10': ['Hari Pahlawan'],
  '11-12': ['Hari Kesehatan Nasional'],
  '11-25': ['Hari Guru Nasional'],
  '12-09': ['Hari Anti Korupsi Sedunia'],
  '12-10': ['Hari Hak Asasi Manusia'],
  '12-19': ['Hari Bela Negara'],
  '12-22': ['Hari Ibu Nasional'],
};

export const INDONESIAN_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const INDONESIAN_DAY_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIndonesianHolidaysForDate(dateStr: string): CalendarHoliday[] {
  const monthDay = dateStr.slice(5, 10);
  const fixed = (FIXED_ANNUAL_NATIONAL_HOLIDAYS[monthDay] || []).map((item) => ({
    date: dateStr,
    name: item.name,
    description: item.description,
  }));
  const dated = (DATED_NATIONAL_HOLIDAYS[dateStr] || []).map((item) => ({
    date: dateStr,
    name: item.name,
    description: item.description || 'Hari Libur Nasional',
  }));
  return [...fixed, ...dated];
}

export function getIndonesianNationalDaysForDate(dateStr: string): CalendarNationalDay[] {
  const monthDay = dateStr.slice(5, 10);
  return (FIXED_NATIONAL_OBSERVANCES[monthDay] || []).map((name) => ({
    monthDay,
    name,
  }));
}

export interface CalendarCell {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  holidays: CalendarHoliday[];
  nationalDays: CalendarNationalDay[];
  schedules: PersonalScheduleItem[];
  isUserBirthday: boolean;
}

export function buildMonthCalendarGrid(
  year: number,
  monthZeroIndexed: number,
  schedules: PersonalScheduleItem[],
  birthDate?: string | null,
  today: Date = new Date()
): CalendarCell[] {
  const todayStr = toLocalIsoDate(today);
  const birthParts = parseBirthDateParts(birthDate);

  const scheduleByDate = new Map<string, PersonalScheduleItem[]>();
  for (const item of schedules) {
    const arr = scheduleByDate.get(item.date) || [];
    arr.push(item);
    scheduleByDate.set(item.date, arr);
  }
  for (const [, arr] of scheduleByDate.entries()) {
    arr.sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));
  }

  const firstOfMonth = new Date(year, monthZeroIndexed, 1);
  // Convert JS Sun=0..Sat=6 to Mon=0..Sun=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarCell[] = [];
  for (let idx = 0; idx < totalCells; idx++) {
    const cellDate = new Date(year, monthZeroIndexed, 1 - startOffset + idx);
    const dateStr = toLocalIsoDate(cellDate);
    const cellMonth = cellDate.getMonth();
    const cellDay = cellDate.getDate();

    const daysInCellMonth = new Date(cellDate.getFullYear(), cellMonth + 1, 0).getDate();
    const isUserBirthday = Boolean(
      birthParts &&
        birthParts.month === cellMonth + 1 &&
        Math.min(birthParts.day, daysInCellMonth) === cellDay
    );

    cells.push({
      dateStr,
      dayNumber: cellDay,
      inCurrentMonth: cellMonth === monthZeroIndexed,
      isToday: dateStr === todayStr,
      holidays: getIndonesianHolidaysForDate(dateStr),
      nationalDays: getIndonesianNationalDaysForDate(dateStr),
      schedules: scheduleByDate.get(dateStr) || [],
      isUserBirthday,
    });
  }

  return cells;
}

export function getMonthNotableEvents(
  year: number,
  monthZeroIndexed: number,
  schedules: PersonalScheduleItem[],
  birthDate?: string | null
): {
  holidays: CalendarHoliday[];
  nationalDays: { dateStr: string; day: number; name: string }[];
  personalSchedules: PersonalScheduleItem[];
  birthdayDateStr: string | null;
} {
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const holidays: CalendarHoliday[] = [];
  const nationalDays: { dateStr: string; day: number; name: string }[] = [];
  const monthPrefix = `${year}-${String(monthZeroIndexed + 1).padStart(2, '0')}`;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${monthPrefix}-${String(day).padStart(2, '0')}`;
    holidays.push(...getIndonesianHolidaysForDate(dateStr));
    for (const nd of getIndonesianNationalDaysForDate(dateStr)) {
      nationalDays.push({ dateStr, day, name: nd.name });
    }
  }

  const personalSchedules = schedules
    .filter((s) => s.date.startsWith(monthPrefix))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '23:59').localeCompare(b.time || '23:59'));

  const birthParts = parseBirthDateParts(birthDate);
  let birthdayDateStr: string | null = null;
  if (birthParts && birthParts.month === monthZeroIndexed + 1) {
    const effDay = Math.min(birthParts.day, daysInMonth);
    birthdayDateStr = `${monthPrefix}-${String(effDay).padStart(2, '0')}`;
  }

  return { holidays, nationalDays, personalSchedules, birthdayDateStr };
}

export function formatScheduleCategoryLabel(category: ScheduleCategory): string {
  switch (category) {
    case 'aktivitas':
      return 'Aktivitas Harian';
    case 'kegiatan':
      return 'Kegiatan & Acara';
    case 'hari_penting':
      return 'Hari Penting';
    case 'kesehatan':
      return 'Kesehatan & Istirahat';
  }
}

export function formatIndonesianDateFull(dateStr: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!parts) return dateStr;
  const d = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function diffCalendarDays(targetDateStr: string, now: Date): number | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateStr);
  if (!parts) return null;
  const targetMidnight = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetMidnight.getTime() - todayMidnight.getTime()) / 86_400_000);
}

export function getActiveEloraScheduleReminders(
  schedules: PersonalScheduleItem[],
  now: Date = new Date()
): ActiveEloraReminder[] {
  const reminders: ActiveEloraReminder[] = [];
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const schedule of schedules) {
    if (schedule.isCompleted || !schedule.eloraRemind) continue;
    const daysUntil = diffCalendarDays(schedule.date, now);
    if (daysUntil === null || daysUntil < 0) continue;

    const leadDays = schedule.remindDaysBefore ?? 1;
    if (daysUntil > leadDays) continue;

    let urgency: ActiveEloraReminder['urgency'] = 'mendatang';
    let timingLabel = `Dalam ${daysUntil} hari`;
    const timeSuffix = schedule.time ? ` pukul ${schedule.time}` : '';

    if (daysUntil === 0) {
      if (schedule.time) {
        const [hh, mm] = schedule.time.split(':').map(Number);
        const schedMinutes = hh * 60 + mm;
        const deltaMin = schedMinutes - nowMinutes;
        if (deltaMin >= -15 && deltaMin <= 60) {
          urgency = 'sekarang';
          timingLabel =
            deltaMin <= 0 ? `Waktunya sekarang (${schedule.time})` : `${deltaMin} menit lagi (${schedule.time})`;
        } else {
          urgency = 'hari_ini';
          timingLabel = `Hari ini${timeSuffix}`;
        }
      } else {
        urgency = 'hari_ini';
        timingLabel = 'Hari ini';
      }
    } else if (daysUntil === 1) {
      urgency = 'besok';
      timingLabel = `Besok${timeSuffix}`;
    } else {
      urgency = 'mendatang';
      timingLabel = `${daysUntil} hari lagi${timeSuffix}`;
    }

    const notePart = schedule.note ? ` Catatanmu: "${schedule.note}".` : '';
    const eloraMessage =
      urgency === 'sekarang'
        ? `Waktunya "${schedule.title}" (${timingLabel}). Jangan lupa siapkan dirimu dengan tenang ya.${notePart}`
        : urgency === 'hari_ini'
        ? `Hari ini kamu punya jadwal "${schedule.title}"${timeSuffix}. Elora siap menemanimu menjalaninya!${notePart}`
        : `Pengingat lembut: ${timingLabel} adalah "${schedule.title}".${notePart}`;

    reminders.push({
      schedule,
      daysUntil,
      urgency,
      timingLabel,
      eloraMessage,
    });
  }

  const urgencyRank: Record<ActiveEloraReminder['urgency'], number> = {
    sekarang: 0,
    hari_ini: 1,
    besok: 2,
    mendatang: 3,
  };

  return reminders.sort(
    (a, b) =>
      urgencyRank[a.urgency] - urgencyRank[b.urgency] ||
      a.daysUntil - b.daysUntil ||
      (a.schedule.time || '23:59').localeCompare(b.schedule.time || '23:59')
  );
}

export function getUpcomingPersonalSchedules(
  schedules: PersonalScheduleItem[],
  now: Date = new Date(),
  limitCount = 10
): PersonalScheduleItem[] {
  const todayStr = toLocalIsoDate(now);
  return schedules
    .filter((s) => !s.isCompleted && s.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '23:59').localeCompare(b.time || '23:59'))
    .slice(0, limitCount);
}

export function formatUpcomingSchedulesSummaryForElora(
  schedules: PersonalScheduleItem[],
  now: Date = new Date()
): { title: string; date: string; time?: string; category: string; note?: string }[] {
  return getUpcomingPersonalSchedules(schedules, now, 6).map((s) => ({
    title: s.title,
    date: s.date,
    time: s.time,
    category: formatScheduleCategoryLabel(s.category),
    note: s.note,
  }));
}
