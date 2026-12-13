import { useMemo, useState } from 'react';
import {
  INDONESIAN_DAY_SHORT,
  INDONESIAN_MONTH_NAMES,
  buildMonthCalendarGrid,
  formatIndonesianDateFull,
  formatScheduleCategoryLabel,
  getIndonesianHolidaysForDate,
  getIndonesianNationalDaysForDate,
  getMonthNotableEvents,
  getUpcomingPersonalSchedules,
  toLocalIsoDate,
} from '../lib/indonesianCalendar';
import { parseBirthDateParts } from '../lib/birthdayHelper';
import type { PersonalScheduleItem, ScheduleCategory } from '../types/lunea';

interface ProfileCalendarSectionProps {
  schedules: PersonalScheduleItem[];
  birthDate?: string;
  onAddSchedule: (input: Omit<PersonalScheduleItem, 'id' | 'uid' | 'createdAtMs'>) => Promise<void>;
  onToggleScheduleComplete: (scheduleId: string, nextCompleted: boolean) => Promise<void>;
  onToggleScheduleReminder: (scheduleId: string, nextRemind: boolean) => Promise<void>;
  onDeleteSchedule: (scheduleId: string) => Promise<void>;
  onAskEloraAboutSchedule?: (schedule: PersonalScheduleItem) => void;
}

const CATEGORY_OPTIONS: { id: ScheduleCategory; label: string; icon: string }[] = [
  { id: 'aktivitas', label: 'Aktivitas', icon: 'directions_run' },
  { id: 'kegiatan', label: 'Kegiatan', icon: 'event' },
  { id: 'hari_penting', label: 'Hari Penting', icon: 'star' },
  { id: 'kesehatan', label: 'Kesehatan', icon: 'spa' },
];

const LEAD_OPTIONS: { value: 0 | 1 | 3; label: string }[] = [
  { value: 0, label: 'Hari-H' },
  { value: 1, label: 'H-1 (Sehari Sebelumnya)' },
  { value: 3, label: 'H-3 (3 Hari Sebelumnya)' },
];

export function ProfileCalendarSection({
  schedules,
  birthDate,
  onAddSchedule,
  onToggleScheduleComplete,
  onToggleScheduleReminder,
  onDeleteSchedule,
  onAskEloraAboutSchedule,
}: ProfileCalendarSectionProps) {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalIsoDate(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0..11
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr);
  const [listMode, setListMode] = useState<'upcoming' | 'holidays'>('upcoming');

  // Create schedule modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(todayStr);
  const [formTime, setFormTime] = useState('');
  const [formCategory, setFormCategory] = useState<ScheduleCategory>('aktivitas');
  const [formNote, setFormNote] = useState('');
  const [formEloraRemind, setFormEloraRemind] = useState(true);
  const [formLeadDays, setFormLeadDays] = useState<0 | 1 | 3>(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth, schedules, birthDate, today),
    [viewYear, viewMonth, schedules, birthDate, today]
  );

  const monthSummary = useMemo(
    () => getMonthNotableEvents(viewYear, viewMonth, schedules, birthDate),
    [viewYear, viewMonth, schedules, birthDate]
  );

  const upcomingSchedules = useMemo(
    () => getUpcomingPersonalSchedules(schedules, today, 12),
    [schedules, today]
  );

  const selectedDayDetails = useMemo(() => {
    const holidays = getIndonesianHolidaysForDate(selectedDateStr);
    const nationalDays = getIndonesianNationalDaysForDate(selectedDateStr);
    const daySchedules = schedules
      .filter((s) => s.date === selectedDateStr)
      .sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));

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

    return { holidays, nationalDays, daySchedules, isBirthday };
  }, [selectedDateStr, schedules, birthDate]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateStr(todayStr);
  };

  const openCreateModal = (prefillDate?: string) => {
    setFormTitle('');
    setFormDate(prefillDate || selectedDateStr || todayStr);
    setFormTime('');
    setFormCategory('aktivitas');
    setFormNote('');
    setFormEloraRemind(true);
    setFormLeadDays(1);
    setFormError(null);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      setFormError('Masukkan judul aktivitas, kegiatan, atau hari penting terlebih dahulu.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formDate)) {
      setFormError('Pilih tanggal yang valid.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onAddSchedule({
        title: cleanTitle,
        date: formDate,
        time: formTime.trim() || undefined,
        category: formCategory,
        note: formNote.trim() || undefined,
        eloraRemind: formEloraRemind,
        remindDaysBefore: formLeadDays,
        isCompleted: false,
      });
      setSelectedDateStr(formDate);
      const [y, m] = formDate.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
      setShowCreateModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Kalender dan Jadwal Pribadi"
      className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm p-gutter-lg flex flex-col gap-gutter-md"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div>
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
              calendar_month
            </span>
            <span>Kalender &amp; Jadwal Pribadi</span>
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Pantau libur nasional, hari besar, dan jadwal pribadimu agar Elora selalu mengingatkan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal(selectedDateStr)}
          className="min-h-[44px] px-gutter-md py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md inline-flex items-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add_alert
          </span>
          <span>Buat Jadwal Pribadi</span>
        </button>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Bulan sebelumnya"
            className="w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              chevron_left
            </span>
          </button>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface min-w-[140px] text-center">
            {INDONESIAN_MONTH_NAMES[viewMonth]} {viewYear}
          </h3>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Bulan berikutnya"
            className="w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleJumpToday}
          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container transition-colors"
        >
          Hari Ini
        </button>
      </div>

      {/* Color Legend (Clean unboxed text with dot indicators) */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" aria-hidden="true" />
          Libur Nasional
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" aria-hidden="true" />
          Hari Besar Nasional
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-light-primary dark:bg-dark-primary" aria-hidden="true" />
          Jadwal Pribadi
        </span>
        {birthDate && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent" aria-hidden="true" />
            Ulang Tahun
          </span>
        )}
      </div>

      {/* Calendar Grid */}
      <div className="flex flex-col gap-1">
        <div className="grid grid-cols-7 gap-1 text-center pb-1">
          {INDONESIAN_DAY_SHORT.map((dayLabel, idx) => (
            <span
              key={dayLabel}
              className={`font-label text-label-sm ${
                idx === 6
                  ? 'text-light-error dark:text-dark-error'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {dayLabel}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isSelected = cell.dateStr === selectedDateStr;
            const hasHoliday = cell.holidays.length > 0;
            const hasNationalDay = cell.nationalDays.length > 0;
            const hasPersonal = cell.schedules.length > 0;
            const isSunday = new Date(
              Number(cell.dateStr.slice(0, 4)),
              Number(cell.dateStr.slice(5, 7)) - 1,
              Number(cell.dateStr.slice(8, 10))
            ).getDay() === 0;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => {
                  setSelectedDateStr(cell.dateStr);
                  if (!cell.inCurrentMonth) {
                    setViewYear(Number(cell.dateStr.slice(0, 4)));
                    setViewMonth(Number(cell.dateStr.slice(5, 7)) - 1);
                  }
                }}
                aria-label={`Tanggal ${cell.dateStr}${
                  hasHoliday ? `, ${cell.holidays.map((h) => h.name).join(', ')}` : ''
                }${hasPersonal ? `, ${cell.schedules.length} jadwal pribadi` : ''}`}
                aria-pressed={isSelected}
                className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-1 py-1 transition-colors relative ${
                  isSelected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                    : cell.isToday
                    ? 'bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container ring-1 ring-light-primary'
                    : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                } ${!cell.inCurrentMonth && !isSelected ? 'opacity-40' : ''}`}
              >
                <span
                  className={`font-label text-label-md tabular-nums ${
                    isSelected
                      ? 'text-light-on-primary dark:text-dark-on-primary font-semibold'
                      : hasHoliday || isSunday
                      ? 'text-red-600 dark:text-red-400 font-semibold'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {/* Event Marker Dots */}
                <span className="flex items-center justify-center gap-0.5 h-2">
                  {hasHoliday && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-red-500'
                      }`}
                    />
                  )}
                  {hasNationalDay && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-amber-200' : 'bg-amber-500'
                      }`}
                    />
                  )}
                  {hasPersonal && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-emerald-200' : 'bg-light-primary dark:bg-dark-primary'
                      }`}
                    />
                  )}
                  {cell.isUserBirthday && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-pink-200' : 'bg-accent'
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Detail Panel (separated with hairline divider, no nested card box) */}
      <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Detail Tanggal Dipilih
            </p>
            <h4 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {formatIndonesianDateFull(selectedDateStr)}
            </h4>
          </div>
          <button
            type="button"
            onClick={() => openCreateModal(selectedDateStr)}
            className="min-h-[40px] px-3 py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              add
            </span>
            <span>Tambah di Tanggal Ini</span>
          </button>
        </div>

        {/* Selected Day Items */}
        {selectedDayDetails.holidays.length === 0 &&
        selectedDayDetails.nationalDays.length === 0 &&
        selectedDayDetails.daySchedules.length === 0 &&
        !selectedDayDetails.isBirthday ? (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1">
            Belum ada agenda, hari libur, atau hari besar pada tanggal ini. Ketuk &ldquo;Tambah di Tanggal Ini&rdquo; untuk membuat jadwal pribadi.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
            {selectedDayDetails.isBirthday && (
              <div className="py-2 flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-accent mt-1.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                    Hari Ulang Tahunmu
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hari Spesial · Elora merayakannya bersamamu
                  </p>
                </div>
              </div>
            )}

            {selectedDayDetails.holidays.map((h, i) => (
              <div key={`${h.date}-h-${i}`} className="py-2 flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-title text-body-md text-red-700 dark:text-red-300">
                    {h.name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hari Libur Nasional {h.description && h.description !== 'Hari Libur Nasional' ? `· ${h.description}` : ''}
                  </p>
                </div>
              </div>
            ))}

            {selectedDayDetails.nationalDays.map((nd, i) => (
              <div key={`${nd.monthDay}-nd-${i}`} className="py-2 flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 mt-1.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {nd.name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hari Besar Nasional Indonesia
                  </p>
                </div>
              </div>
            ))}

            {selectedDayDetails.daySchedules.map((sched) => (
              <div key={sched.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => void onToggleScheduleComplete(sched.id, !sched.isCompleted)}
                    aria-label={sched.isCompleted ? `Tandai ${sched.title} belum selesai` : `Tandai ${sched.title} selesai`}
                    className="mt-0.5 w-6 h-6 rounded-md border border-light-primary dark:border-dark-primary flex items-center justify-center shrink-0 text-light-primary dark:text-dark-primary"
                  >
                    {sched.isCompleted && (
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        check
                      </span>
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`font-title text-body-md ${
                        sched.isCompleted
                          ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {sched.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {formatScheduleCategoryLabel(sched.category)}
                      {sched.time ? ` · Pukul ${sched.time}` : ' · Sepanjang Hari'}
                      {sched.eloraRemind ? ' · Pengingat Elora Aktif' : ' · Pengingat Nonaktif'}
                    </p>
                    {sched.note && (
                      <p className="font-body text-body-sm text-light-on-surface-variant/90 dark:text-dark-on-surface-variant/90 mt-0.5">
                        {sched.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {onAskEloraAboutSchedule && (
                    <button
                      type="button"
                      onClick={() => onAskEloraAboutSchedule(sched)}
                      aria-label={`Diskusikan ${sched.title} bersama Elora`}
                      className="w-9 h-9 rounded-full text-accent hover:bg-light-surface-container-low flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        smart_toy
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onToggleScheduleReminder(sched.id, !sched.eloraRemind)}
                    aria-label={sched.eloraRemind ? 'Nonaktifkan pengingat Elora' : 'Aktifkan pengingat Elora'}
                    className={`w-9 h-9 rounded-full hover:bg-light-surface-container-low flex items-center justify-center ${
                      sched.eloraRemind
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant/50'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {sched.eloraRemind ? 'notifications_active' : 'notifications_off'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteSchedule(sched.id)}
                    aria-label={`Hapus jadwal ${sched.title}`}
                    className="w-9 h-9 rounded-full text-light-error hover:bg-light-error-container/40 flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Glance Tabs: Upcoming Personal Schedules vs Holidays & National Days this Month */}
      <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high">
          <button
            type="button"
            onClick={() => setListMode('upcoming')}
            className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-md font-label text-label-md transition-colors ${
              listMode === 'upcoming'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Jadwal &amp; Pengingat Elora ({upcomingSchedules.length})
          </button>
          <button
            type="button"
            onClick={() => setListMode('holidays')}
            className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-md font-label text-label-md transition-colors ${
              listMode === 'holidays'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Libur &amp; Hari Besar Bulan Ini ({monthSummary.holidays.length + monthSummary.nationalDays.length})
          </button>
        </div>

        {listMode === 'upcoming' ? (
          upcomingSchedules.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1">
              Belum ada jadwal pribadi mendatang. Buat jadwal pertamamu agar Elora siap mengingatkan aktivitasmu.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 max-h-60 overflow-y-auto">
              {upcomingSchedules.map((sched) => (
                <button
                  key={`up-${sched.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedDateStr(sched.date);
                    setViewYear(Number(sched.date.slice(0, 4)));
                    setViewMonth(Number(sched.date.slice(5, 7)) - 1);
                  }}
                  className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-high/50 rounded-md px-1 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {sched.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {formatIndonesianDateFull(sched.date)}
                      {sched.time ? ` · ${sched.time}` : ''} · {formatScheduleCategoryLabel(sched.category)}
                    </p>
                  </div>
                  <span
                    className={`material-symbols-outlined text-title-md shrink-0 ${
                      sched.eloraRemind
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant/40'
                    }`}
                    aria-hidden="true"
                  >
                    {sched.eloraRemind ? 'notifications_active' : 'notifications_off'}
                  </span>
                </button>
              ))}
            </div>
          )
        ) : monthSummary.holidays.length === 0 && monthSummary.nationalDays.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1">
            Tidak ada hari libur atau hari besar nasional tercatat di bulan {INDONESIAN_MONTH_NAMES[viewMonth]}.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 max-h-60 overflow-y-auto">
            {monthSummary.holidays.map((h, i) => (
              <button
                key={`mh-${h.date}-${i}`}
                type="button"
                onClick={() => setSelectedDateStr(h.date)}
                className="w-full py-2 text-left flex items-start gap-2.5 hover:bg-light-surface-container-low/60 rounded-md px-1 transition-colors"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-title text-body-md text-red-700 dark:text-red-300">{h.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {formatIndonesianDateFull(h.date)} · Libur Nasional
                  </p>
                </div>
              </button>
            ))}
            {monthSummary.nationalDays.map((nd, i) => (
              <button
                key={`mnd-${nd.dateStr}-${i}`}
                type="button"
                onClick={() => setSelectedDateStr(nd.dateStr)}
                className="w-full py-2 text-left flex items-start gap-2.5 hover:bg-light-surface-container-low/60 rounded-md px-1 transition-colors"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 mt-1.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {nd.name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {formatIndonesianDateFull(nd.dateStr)} · Hari Besar Nasional
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create Personal Schedule Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-schedule-title"
        >
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h3
                id="create-schedule-title"
                className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Buat Jadwal Pribadi
              </h3>
              <button
                type="button"
                aria-label="Tutup form jadwal pribadi"
                onClick={() => setShowCreateModal(false)}
                className="w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Nama Aktivitas / Kegiatan / Hari Penting
              </span>
              <input
                type="text"
                maxLength={120}
                value={formTitle}
                onChange={(e) => {
                  setFormTitle(e.target.value);
                  setFormError(null);
                }}
                placeholder="Contoh: Konsultasi Psikolog / Ulang Tahun Ibu / Yoga Pagi"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Tanggal
                </span>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => {
                    setFormDate(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Jam (Opsional)
                </span>
                <input
                  type="time"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
              </label>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Kategori
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORY_OPTIONS.map((cat) => {
                  const active = formCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFormCategory(cat.id)}
                      className={`min-h-[42px] px-3 py-1.5 rounded-lg font-label text-label-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        {cat.icon}
                      </span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Catatan untuk Elora (Opsional)
              </span>
              <textarea
                rows={2}
                maxLength={300}
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                placeholder="Contoh: Bawa buku catatan refleksi & minum air dulu sebelum berangkat."
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            <div className="flex flex-col gap-2 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Ingatkan otomatis oleh Elora
                </span>
                <input
                  type="checkbox"
                  checked={formEloraRemind}
                  onChange={(e) => setFormEloraRemind(e.target.checked)}
                  className="w-5 h-5 rounded-sm text-light-primary focus:ring-light-primary"
                />
              </label>

              {formEloraRemind && (
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Kapan Elora mulai mengingatkan?
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {LEAD_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFormLeadDays(opt.value)}
                        className={`min-h-[40px] px-2 py-1 rounded-lg font-label text-label-sm transition-colors ${
                          formLeadDays === opt.value
                            ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container ring-1 ring-light-primary'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {opt.value === 0 ? 'Hari-H' : `H-${opt.value}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Jadwal Pribadi'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
