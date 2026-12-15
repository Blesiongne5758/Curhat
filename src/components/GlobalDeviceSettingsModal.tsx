import { useEffect, useState } from 'react';
import { TRAVEL_MODE_OPTIONS } from '../data/luneaAssets';
import {
  connectWebBluetoothDevice,
  isWebBluetoothSupported,
  queryBrowserPermission,
  requestDeviceCompassSensorPermission,
  requestDeviceGeolocationFix,
  requestDeviceMicrophoneCheck,
  type BluetoothDeviceConnection,
  type GlobalDeviceSettings,
  type HardwarePermissionState,
} from '../lib/deviceSettings';
import type { EloraVoiceName } from '../types/eloraActions';
import type { TravelMode } from '../types/lunea';

export type GlobalSettingsModalSection = 'all' | 'bluetooth' | 'gps';

interface GlobalDeviceSettingsModalProps {
  open: boolean;
  initialSection?: GlobalSettingsModalSection;
  settings: GlobalDeviceSettings;
  onUpdateSettings: (patch: Partial<GlobalDeviceSettings>) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  eloraVoiceName: EloraVoiceName;
  onChangeEloraVoiceName: (voice: EloraVoiceName) => void;
  eloraPatientListening: boolean;
  onToggleEloraPatientListening: () => void;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  bluetoothConnection: BluetoothDeviceConnection | null;
  onBluetoothConnected: (conn: BluetoothDeviceConnection, rawDevice: unknown) => void;
  onBluetoothDisconnected: () => void;
  onClose: () => void;
}

function permissionBadgeLabel(state: HardwarePermissionState): {
  label: string;
  className: string;
} {
  switch (state) {
    case 'granted':
      return {
        label: 'Aktif',
        className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      };
    case 'denied':
      return {
        label: 'Diblokir',
        className: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
      };
    case 'prompt':
      return {
        label: 'Perlu Izin',
        className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      };
    case 'unsupported':
      return {
        label: 'Tidak Didukung',
        className: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
      };
    default:
      return {
        label: 'Siap Diuji',
        className: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
      };
  }
}

export function GlobalDeviceSettingsModal({
  open,
  initialSection = 'all',
  settings,
  onUpdateSettings,
  theme,
  onToggleTheme,
  eloraVoiceName,
  onChangeEloraVoiceName,
  eloraPatientListening,
  onToggleEloraPatientListening,
  notificationsEnabled,
  onToggleNotifications,
  bluetoothConnection,
  onBluetoothConnected,
  onBluetoothDisconnected,
  onClose,
}: GlobalDeviceSettingsModalProps) {
  const [gpsPerm, setGpsPerm] = useState<HardwarePermissionState>('unknown');
  const [micPerm, setMicPerm] = useState<HardwarePermissionState>('unknown');
  const [notifPerm, setNotifPerm] = useState<HardwarePermissionState>('unknown');
  const [compassActive, setCompassActive] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [btBusy, setBtBusy] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [lastCoordsLabel, setLastCoordsLabel] = useState<string | null>(null);

  const refreshPermissions = async () => {
    const [g, m, n] = await Promise.all([
      queryBrowserPermission('geolocation'),
      queryBrowserPermission('microphone'),
      queryBrowserPermission('notifications'),
    ]);
    setGpsPerm(g);
    setMicPerm(m);
    setNotifPerm(n);
  };

  useEffect(() => {
    if (!open) return;
    setStatusMessage(null);
    void refreshPermissions();
    const onFocus = () => {
      void refreshPermissions();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [open]);

  if (!open) return null;

  const handleActivateGps = async () => {
    setGpsBusy(true);
    setStatusMessage(null);
    try {
      const fix = await requestDeviceGeolocationFix();
      setGpsPerm('granted');
      setLastCoordsLabel(
        `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)} (±${fix.accuracy} m)`
      );
      setStatusMessage('GPS perangkat aktif dan sinyal lokasi berhasil dikunci.');
    } catch (err) {
      await refreshPermissions();
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal mengaktifkan GPS perangkat.'
      );
    } finally {
      setGpsBusy(false);
    }
  };

  const handleActivateCompass = async () => {
    try {
      const granted = await requestDeviceCompassSensorPermission();
      setCompassActive(granted);
      setStatusMessage(
        granted
          ? 'Sensor kompas & orientasi perangkat diaktifkan.'
          : 'Izin sensor kompas ditolak atau tidak tersedia di browser ini.'
      );
    } catch {
      setStatusMessage('Sensor kompas membutuhkan perangkat bergerak atau koneksi HTTPS.');
    }
  };

  const handleConnectBluetooth = async () => {
    setBtBusy(true);
    setStatusMessage(null);
    try {
      const { device, rawDevice } = await connectWebBluetoothDevice();
      onBluetoothConnected(device, rawDevice);
      onUpdateSettings({
        bluetoothDeviceId: device.id,
        bluetoothDeviceName: device.name,
      });
      setStatusMessage(
        `Bluetooth terhubung ke "${device.name}"${
          device.batteryLevel !== null ? ` (Baterai ${device.batteryLevel}%)` : ''
        }.`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : 'Gagal memindai perangkat Bluetooth.'
      );
    } finally {
      setBtBusy(false);
    }
  };

  const handleCheckMic = async () => {
    setMicBusy(true);
    setStatusMessage(null);
    try {
      await requestDeviceMicrophoneCheck();
      setMicPerm('granted');
      setStatusMessage('Mikrofon aktif dan siap digunakan untuk Elora, Karaoke, & Podcast.');
    } catch (err) {
      await refreshPermissions();
      setStatusMessage(
        err instanceof Error
          ? err.message
          : 'Izin mikrofon belum diberikan.'
      );
    } finally {
      setMicBusy(false);
    }
  };

  const handleRequestSystemNotif = async () => {
    if (typeof Notification === 'undefined') {
      setStatusMessage('Browser ini tidak mendukung notifikasi sistem.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      await refreshPermissions();
      if (result === 'granted' && !notificationsEnabled) {
        onToggleNotifications();
      }
      setStatusMessage(
        result === 'granted'
          ? 'Notifikasi perangkat diaktifkan.'
          : 'Izin notifikasi sistem belum diizinkan.'
      );
    } catch {
      setStatusMessage('Gagal meminta izin notifikasi.');
    }
  };

  const gpsBadge = permissionBadgeLabel(gpsPerm);
  const micBadge = permissionBadgeLabel(micPerm);
  const notifBadge = permissionBadgeLabel(notifPerm);
  const btSupported = isWebBluetoothSupported();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-device-settings-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                settings_suggest
              </span>
            </div>
            <div>
              <h2
                id="global-device-settings-title"
                className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface"
              >
                Pengaturan Global &amp; Akses Perangkat
              </h2>
              <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Kelola GPS, Bluetooth, sensor kompas, layar tetap aktif, jenis berkendara, dan suara Elora.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan global"
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl px-3.5 py-2.5 bg-sky-500/12 border border-sky-500/30 font-body text-body-sm text-sky-800 dark:text-sky-200"
          >
            {statusMessage}
          </div>
        )}

        {/* Section 1: Hardware Permissions (GPS, Bluetooth, Sensor, Mic, Notif) */}
        <section className="flex flex-col gap-2.5">
          <h3 className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
            Sensor &amp; Koneksi Perangkat Keras
          </h3>

          {/* GPS Card */}
          <div
            className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              initialSection === 'gps'
                ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35'
                : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-sky-600 dark:text-sky-300 mt-0.5">
                my_location
              </span>
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Akses GPS &amp; Lokasi Perangkat
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-label-sm ${gpsBadge.className}`}>
                    {gpsBadge.label}
                  </span>
                </div>
                <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lastCoordsLabel
                    ? `Koordinat terkunci: ${lastCoordsLabel}`
                    : 'Diperlukan untuk posisi langsung di Peta Hati Lunea dan Navigasi Berkendara.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={gpsBusy}
              onClick={() => void handleActivateGps()}
              className="min-h-[42px] px-4 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-label text-label-md shrink-0 disabled:opacity-60"
            >
              {gpsBusy ? 'Mengunci GPS...' : 'Aktifkan & Uji GPS'}
            </button>
          </div>

          {/* Bluetooth Card */}
          <div
            className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              initialSection === 'bluetooth'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/35'
                : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-300 mt-0.5">
                bluetooth
              </span>
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Akses Bluetooth Perangkat
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-label-sm ${
                      bluetoothConnection?.connected
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : btSupported
                        ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {bluetoothConnection?.connected
                      ? 'Terhubung'
                      : btSupported
                      ? 'Siap Pindai'
                      : 'Terbatas'}
                  </span>
                </div>
                <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {bluetoothConnection?.connected
                    ? `Terhubung ke ${bluetoothConnection.name}${
                        bluetoothConnection.batteryLevel !== null
                          ? ` · Baterai ${bluetoothConnection.batteryLevel}%`
                          : ''
                      }`
                    : settings.bluetoothDeviceName
                    ? `Perangkat terakhir: ${settings.bluetoothDeviceName} (ketuk untuk sambungkan ulang)`
                    : 'Hubungkan headset, speaker audio mobil/motor, atau perangkat wearable Bluetooth.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {bluetoothConnection?.connected && (
                <button
                  type="button"
                  onClick={onBluetoothDisconnected}
                  className="min-h-[42px] px-3.5 rounded-full border border-rose-500/40 text-rose-600 dark:text-rose-300 font-label text-label-sm"
                >
                  Putus
                </button>
              )}
              <button
                type="button"
                disabled={btBusy}
                onClick={() => void handleConnectBluetooth()}
                className="min-h-[42px] px-4 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-label text-label-md disabled:opacity-60"
              >
                {btBusy ? 'Memindai...' : 'Pindai Bluetooth'}
              </button>
            </div>
          </div>

          {/* Compass + Microphone + Notification Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high p-3 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-title-md text-teal-600">
                    explore
                  </span>
                  Sensor Kompas
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-label-sm ${
                    compassActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {compassActive ? 'Aktif' : 'Siap'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleActivateCompass()}
                className="min-h-[38px] w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                Aktifkan Kompas
              </button>
            </div>

            <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high p-3 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-title-md text-emerald-600">
                    mic
                  </span>
                  Mikrofon
                </span>
                <span className={`px-2 py-0.5 rounded-full text-label-sm ${micBadge.className}`}>
                  {micBadge.label}
                </span>
              </div>
              <button
                type="button"
                disabled={micBusy}
                onClick={() => void handleCheckMic()}
                className="min-h-[38px] w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                {micBusy ? 'Menguji...' : 'Uji Izin Mikrofon'}
              </button>
            </div>

            <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high p-3 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-title-md text-amber-600">
                    notifications_active
                  </span>
                  Notifikasi
                </span>
                <span className={`px-2 py-0.5 rounded-full text-label-sm ${notifBadge.className}`}>
                  {notifBadge.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleRequestSystemNotif()}
                className="min-h-[38px] w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                Izinkan Notifikasi
              </button>
            </div>
          </div>
        </section>

        {/* Section 2: Default Travel Mode */}
        <section className="flex flex-col gap-2">
          <h3 className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
            Jenis Berkendara Default (Navigasi)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TRAVEL_MODE_OPTIONS.map((opt) => {
              const selected = settings.preferredTravelMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ preferredTravelMode: opt.id as TravelMode })
                  }
                  className={`min-h-[48px] rounded-2xl p-2.5 border flex items-center justify-center gap-2 font-label text-label-md transition-colors ${
                    selected
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-200'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {opt.icon}
                  </span>
                  <span>{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 3: Global App & Elora Preferences */}
        <section className="flex flex-col gap-2">
          <h3 className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
            Preferensi Global Aplikasi &amp; Elora
          </h3>

          <label className="min-h-[48px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
            <div className="flex flex-col">
              <span className="font-label text-label-md">
                Pertahankan Layar Selalu Aktif (Global Wake Lock)
              </span>
              <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Mencegah layar perangkat mati di semua halaman aplikasi.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.globalWakeLock}
              onChange={() =>
                onUpdateSettings({ globalWakeLock: !settings.globalWakeLock })
              }
              className="w-5 h-5 accent-sky-600 shrink-0"
            />
          </label>

          <label className="min-h-[48px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
            <div className="flex flex-col">
              <span className="font-label text-label-md">
                Aktifkan GPS Otomatis Saat Membuka Peta
              </span>
              <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Langsung mengunci lokasi saat logo hati Lunea dibuka.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoGpsOnMap}
              onChange={() =>
                onUpdateSettings({ autoGpsOnMap: !settings.autoGpsOnMap })
              }
              className="w-5 h-5 accent-sky-600 shrink-0"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[46px] rounded-2xl px-3.5 py-2 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between"
            >
              <span className="font-label text-label-md">
                Tema Tampilan: {theme === 'dark' ? 'Gelap' : 'Terang'}
              </span>
              <span className="material-symbols-outlined">
                {theme === 'dark' ? 'dark_mode' : 'light_mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleEloraPatientListening}
              className="min-h-[46px] rounded-2xl px-3.5 py-2 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between"
            >
              <span className="font-label text-label-md">
                Mode Sabar Elora: {eloraPatientListening ? 'Aktif' : 'Normal'}
              </span>
              <span className="material-symbols-outlined">
                {eloraPatientListening ? 'hearing' : 'graphic_eq'}
              </span>
            </button>
          </div>

          <div className="rounded-2xl px-3.5 py-2.5 bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between gap-3">
            <span className="font-label text-label-md">Karakter Suara Elora</span>
            <div className="flex items-center gap-2">
              {(['Zephyr', 'Kore'] as EloraVoiceName[]).map((voice) => (
                <button
                  key={voice}
                  type="button"
                  onClick={() => onChangeEloraVoiceName(voice)}
                  className={`min-h-[36px] px-3.5 rounded-full font-label text-label-sm border ${
                    eloraVoiceName === voice
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {voice === 'Zephyr' ? 'Zephyr (Lembut)' : 'Kore (Hangat)'}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
