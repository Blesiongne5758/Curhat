import { ResilientImage } from './ResilientImage';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { formatScheduleCategoryLabel, type ActiveEloraReminder } from '../lib/indonesianCalendar';

interface EloraScheduleReminderBannerProps {
  displayName: string;
  reminders: ActiveEloraReminder[];
  onDismiss: () => void;
  onMarkComplete: (scheduleId: string) => Promise<void>;
  onOpenCalendar: () => void;
  onTalkToElora: (reminder: ActiveEloraReminder) => void;
}

export function EloraScheduleReminderBanner({
  displayName,
  reminders,
  onDismiss,
  onMarkComplete,
  onOpenCalendar,
  onTalkToElora,
}: EloraScheduleReminderBannerProps) {
  if (reminders.length === 0) return null;

  const topReminders = reminders.slice(0, 3);
  const safeName = displayName.trim() || 'Sahabat';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="elora-schedule-reminder-title"
      className="fixed inset-0 z-[115] bg-light-inverse-surface/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-gutter-md sm:p-gutter-lg"
    >
      <div className="w-full max-w-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-lg flex flex-col gap-gutter-md">
        {/* Header with Elora Avatar */}
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <ResilientImage
              src={LUNEA_IMAGES.eloraCompanion}
              alt="Elora Pengingat Jadwal"
              fallbackIcon="notifications_active"
              className="w-12 h-12 rounded-full object-cover border-2 border-light-primary dark:border-dark-primary shrink-0"
            />
            <div className="min-w-0">
              <p className="font-label text-label-sm uppercase tracking-wider text-accent">
                Pengingat Jadwal dari Elora
              </p>
              <h2
                id="elora-schedule-reminder-title"
                className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate"
              >
                Hai {safeName}, ada {reminders.length} jadwalmu
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pengingat jadwal Elora"
            className="w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Elora ingin memastikan aktivitas dan kegiatan pentingmu berjalan tenang tanpa terlewat:
        </p>

        {/* Reminder Items */}
        <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 max-h-64 overflow-y-auto">
          {topReminders.map((rem) => (
            <div key={rem.schedule.id} className="py-2.5 flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {rem.schedule.title}
                  </p>
                  <p className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                    {rem.timingLabel} · {formatScheduleCategoryLabel(rem.schedule.category)}
                  </p>
                  {rem.schedule.note && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {rem.schedule.note}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void onMarkComplete(rem.schedule.id)}
                    aria-label={`Tandai ${rem.schedule.title} selesai`}
                    className="min-h-[38px] px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      check
                    </span>
                    <span>Selesai</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-gutter-xs pt-1">
          <button
            type="button"
            onClick={onOpenCalendar}
            className="flex-1 min-h-[44px] px-gutter-md py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            Lihat Kalender
          </button>
          <button
            type="button"
            onClick={() => onTalkToElora(topReminders[0])}
            className="flex-1 min-h-[44px] px-gutter-md py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
          >
            Siapkan Bersama Elora
          </button>
        </div>
      </div>
    </div>
  );
}
