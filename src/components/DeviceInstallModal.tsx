import { useEffect, useState } from 'react';
import type { DevicePermissionsState, PermissionGrantStatus } from '../lib/usePwaAndPermissions';

interface DeviceInstallModalProps {
  initialTarget: 'android' | 'ios';
  platform: 'android' | 'ios' | 'desktop';
  canPromptInstall: boolean;
  isInstalledStandalone: boolean;
  permissions: DevicePermissionsState;
  onRequestAllPermissions: () => Promise<void>;
  onRequestNotification: () => Promise<PermissionGrantStatus>;
  onRequestCameraMic: () => Promise<{ camera: PermissionGrantStatus; microphone: PermissionGrantStatus }>;
  onRequestGeolocation: () => Promise<PermissionGrantStatus>;
  onRequestStorage: () => Promise<PermissionGrantStatus>;
  onTriggerPwaInstall: () => Promise<'installed' | 'dismissed' | 'unavailable'>;
  onClose: () => void;
}

function statusText(status: PermissionGrantStatus): { label: string; toneClass: string } {
  switch (status) {
    case 'granted':
      return {
        label: 'Diizinkan',
        toneClass: 'text-success bg-success-container/70',
      };
    case 'denied':
      return {
        label: 'Ditolak',
        toneClass: 'text-danger bg-danger-container/80',
      };
    case 'unsupported':
      return {
        label: 'Tidak didukung browser',
        toneClass: 'text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container dark:bg-dark-surface-container-high',
      };
    default:
      return {
        label: 'Menunggu izin',
        toneClass: 'text-warning bg-warning-container/70',
      };
  }
}

export function DeviceInstallModal({
  initialTarget,
  canPromptInstall,
  isInstalledStandalone,
  permissions,
  onRequestAllPermissions,
  onRequestNotification,
  onRequestCameraMic,
  onRequestGeolocation,
  onRequestStorage,
  onTriggerPwaInstall,
  onClose,
}: DeviceInstallModalProps) {
  const [targetTab, setTargetTab] = useState<'android' | 'ios'>(initialTarget);
  const [requestingAll, setRequestingAll] = useState(false);
  const [installNotice, setInstallNotice] = useState<string | null>(null);
  const [nativeInfo, setNativeInfo] = useState<{
    androidProjectReady: boolean;
    iosProjectReady: boolean;
    githubWorkflowPath: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/native/info')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setNativeInfo(d);
      })
      .catch(() => {});
  }, []);

  const handleRequestAll = async () => {
    setRequestingAll(true);
    setInstallNotice(null);
    try {
      await onRequestAllPermissions();
      setInstallNotice(
        'Permintaan izin sistem selesai diproses. Lanjutkan instalasi aplikasi ke perangkatmu di bawah.'
      );
    } finally {
      setRequestingAll(false);
    }
  };

  const handleInstallAction = async () => {
    setRequestingAll(true);
    await onRequestAllPermissions();
    const res = await onTriggerPwaInstall();
    setRequestingAll(false);

    if (res === 'installed') {
      setInstallNotice('Lunea berhasil diinstal ke perangkatmu sebagai aplikasi mandiri!');
      return;
    }

    if (targetTab === 'ios') {
      setInstallNotice(
        'Untuk perangkat iPhone/iPad: ketuk tombol Bagikan (ikon kotak + panah atas) di Safari, lalu pilih "Tambah ke Layar Utama" (Add to Home Screen). Build native .app/.ipa tersedia via GitHub Actions macOS.'
      );
    } else {
      setInstallNotice(
        'Untuk Android: ketuk menu browser (⋮) lalu pilih "Instal Aplikasi" / "Tambahkan ke Layar Utama", atau bangun file .apk langsung dari proyek native Android di repositori GitHub.'
      );
    }
  };

  const permissionItems: {
    id: string;
    icon: string;
    title: string;
    desc: string;
    status: PermissionGrantStatus;
    onAllow: () => void;
  }[] = [
    {
      id: 'notifications',
      icon: 'notifications_active',
      title: 'Notifikasi Sistem',
      desc: 'Pengingat afirmasi harian, tantangan, dan info adopsi.',
      status: permissions.notifications,
      onAllow: () => void onRequestNotification(),
    },
    {
      id: 'camera',
      icon: 'photo_camera',
      title: 'Kamera Perangkat',
      desc: 'Scan QR Code produk Petshop, upload bukti QRIS, dan foto.',
      status: permissions.camera,
      onAllow: () => void onRequestCameraMic(),
    },
    {
      id: 'microphone',
      icon: 'mic',
      title: 'Mikrofon & Audio DSP',
      desc: 'Karaoke Room, siaran Podcast, suara Elora, dan filter suara.',
      status: permissions.microphone,
      onAllow: () => void onRequestCameraMic(),
    },
    {
      id: 'geolocation',
      icon: 'location_on',
      title: 'GPS & Lokasi Perangkat',
      desc: 'Mencari shelter adopsi hewan terdekat dan kurir Petshop.',
      status: permissions.geolocation,
      onAllow: () => void onRequestGeolocation(),
    },
    {
      id: 'storage',
      icon: 'save',
      title: 'Penyimpanan Offline & Cache',
      desc: 'Menyimpan preferensi ruang aman dan aset aplikasi di perangkat.',
      status: permissions.storage,
      onAllow: () => void onRequestStorage(),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-md">
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-3xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Instal Aplikasi Lunea ke Perangkat
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Izinkan akses fitur perangkat agar seluruh layanan Lunea berjalan optimal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center shrink-0"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="px-gutter-lg pt-gutter-md flex gap-gutter-xs">
          <button
            type="button"
            onClick={() => setTargetTab('android')}
            className={`flex-1 min-h-[44px] rounded-xl font-label text-label-md flex items-center justify-center gap-gutter-xs border transition-colors ${
              targetTab === 'android'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">android</span>
            Android APK &amp; App
          </button>
          <button
            type="button"
            onClick={() => setTargetTab('ios')}
            className={`flex-1 min-h-[44px] rounded-xl font-label text-label-md flex items-center justify-center gap-gutter-xs border transition-colors ${
              targetTab === 'ios'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">phone_iphone</span>
            iOS App (.app / .ipa)
          </button>
        </div>

        <div className="p-gutter-lg space-y-gutter-md overflow-y-auto">
          {/* Permission Checklist */}
          <div className="space-y-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                1. Izin Sistem Perangkat
              </h3>
              <button
                type="button"
                disabled={requestingAll}
                onClick={handleRequestAll}
                className="px-gutter-md py-1.5 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm min-h-[36px] whitespace-nowrap"
              >
                {requestingAll ? 'Meminta Izin...' : 'Izinkan Semua'}
              </button>
            </div>

            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-high/40">
              {permissionItems.map((item) => {
                const st = statusText(item.status);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span
                        className="material-symbols-outlined text-light-primary dark:text-dark-primary shrink-0"
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={item.onAllow}
                      className={`px-2.5 py-1 rounded-lg font-label text-label-sm shrink-0 whitespace-nowrap ${st.toneClass}`}
                    >
                      {st.label}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Native & Direct Device Install Section */}
          <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/60 p-gutter-md space-y-gutter-sm">
            <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {targetTab === 'android'
                ? '2. Instalasi Android (.APK & Aplikasi Perangkat)'
                : '2. Instalasi iOS (.APP / .IPA & Layar Utama iPhone)'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {targetTab === 'android'
                ? 'Proyek native Android Capacitor siap dibuild menjadi file APK melalui GitHub Actions. Kamu juga dapat langsung menginstal Lunea ke perangkat Android sekarang dengan izin sistem lengkap.'
                : 'Proyek native iOS Capacitor (Info.plist dengan izin Kamera, Mic, GPS, Notifikasi) siap dibuild menjadi file .app / .ipa melalui GitHub Actions macOS. Kamu juga dapat memasang Lunea langsung ke Layar Utama iPhone/iPad.'}
            </p>

            {nativeInfo && (
              <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Android Native: {nativeInfo.androidProjectReady ? 'Siap' : 'Menunggu sync'} · iOS Native:{' '}
                {nativeInfo.iosProjectReady ? 'Siap' : 'Menunggu sync'} · CI: {nativeInfo.githubWorkflowPath}
              </p>
            )}

            {isInstalledStandalone && (
              <div className="rounded-xl bg-success-container text-on-success-container px-gutter-md py-gutter-sm font-label text-label-md">
                Aplikasi Lunea sudah terpasang dalam mode mandiri di perangkat ini.
              </div>
            )}

            {installNotice && (
              <div className="rounded-xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container px-gutter-md py-gutter-sm font-body text-body-sm">
                {installNotice}
              </div>
            )}

            <button
              type="button"
              disabled={requestingAll}
              onClick={handleInstallAction}
              className="w-full min-h-[48px] rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg flex items-center justify-center gap-gutter-xs shadow-sm"
            >
              <span className="material-symbols-outlined">
                {targetTab === 'android' ? 'download_for_offline' : 'install_mobile'}
              </span>
              {canPromptInstall
                ? `Izinkan & Instal ${targetTab === 'android' ? 'Android' : 'Aplikasi'} Sekarang`
                : targetTab === 'android'
                ? 'Minta Izin & Mulai Instalasi Android'
                : 'Minta Izin & Panduan Instal iOS'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
