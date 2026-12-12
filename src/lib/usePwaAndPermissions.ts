import { useCallback, useEffect, useState } from 'react';

export type PermissionGrantStatus = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface DevicePermissionsState {
  notifications: PermissionGrantStatus;
  camera: PermissionGrantStatus;
  microphone: PermissionGrantStatus;
  geolocation: PermissionGrantStatus;
  storage: PermissionGrantStatus;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function detectPlatform(): 'android' | 'ios' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  return 'desktop';
}

export function usePwaAndPermissions() {
  const [platform] = useState<'android' | 'ios' | 'desktop'>(detectPlatform);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledStandalone, setIsInstalledStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone)
    );
  });

  const [permissions, setPermissions] = useState<DevicePermissionsState>({
    notifications: 'unknown',
    camera: 'unknown',
    microphone: 'unknown',
    geolocation: 'unknown',
    storage: 'unknown',
  });

  const refreshPermissions = useCallback(async () => {
    const next: DevicePermissionsState = {
      notifications:
        typeof Notification === 'undefined'
          ? 'unsupported'
          : Notification.permission === 'granted'
          ? 'granted'
          : Notification.permission === 'denied'
          ? 'denied'
          : 'prompt',
      camera: navigator.mediaDevices ? 'prompt' : 'unsupported',
      microphone: navigator.mediaDevices ? 'prompt' : 'unsupported',
      geolocation: 'geolocation' in navigator ? 'prompt' : 'unsupported',
      storage: 'storage' in navigator ? 'prompt' : 'unsupported',
    };

    if (navigator.permissions?.query) {
      const checkName = async (name: string): Promise<PermissionGrantStatus | null> => {
        try {
          const status = await navigator.permissions.query({
            name: name as PermissionName,
          });
          if (status.state === 'granted') return 'granted';
          if (status.state === 'denied') return 'denied';
          return 'prompt';
        } catch {
          return null;
        }
      };

      const [cam, mic, geo, notif] = await Promise.all([
        checkName('camera'),
        checkName('microphone'),
        checkName('geolocation'),
        checkName('notifications'),
      ]);
      if (cam) next.camera = cam;
      if (mic) next.microphone = mic;
      if (geo) next.geolocation = geo;
      if (notif) next.notifications = notif;
    }

    if (navigator.storage?.persisted) {
      try {
        const persisted = await navigator.storage.persisted();
        next.storage = persisted ? 'granted' : 'prompt';
      } catch {
        // Ignore storage check error
      }
    }

    setPermissions(next);
  }, []);

  useEffect(() => {
    void refreshPermissions();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalledStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [refreshPermissions]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      setPermissions((p) => ({ ...p, notifications: 'unsupported' }));
      return 'unsupported' as const;
    }
    try {
      const res = await Notification.requestPermission();
      const mapped: PermissionGrantStatus =
        res === 'granted' ? 'granted' : res === 'denied' ? 'denied' : 'prompt';
      setPermissions((p) => ({ ...p, notifications: mapped }));
      return mapped;
    } catch {
      return 'denied' as const;
    }
  }, []);

  const requestCameraAndMicPermissions = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissions((p) => ({
        ...p,
        camera: 'unsupported',
        microphone: 'unsupported',
      }));
      return { camera: 'unsupported' as const, microphone: 'unsupported' as const };
    }

    let camStatus: PermissionGrantStatus = 'denied';
    let micStatus: PermissionGrantStatus = 'denied';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((t) => t.stop());
      camStatus = 'granted';
      micStatus = 'granted';
    } catch {
      // Try individually in case camera or mic is absent on desktop
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        camStream.getTracks().forEach((t) => t.stop());
        camStatus = 'granted';
      } catch {
        camStatus = 'denied';
      }
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStream.getTracks().forEach((t) => t.stop());
        micStatus = 'granted';
      } catch {
        micStatus = 'denied';
      }
    }

    setPermissions((p) => ({ ...p, camera: camStatus, microphone: micStatus }));
    return { camera: camStatus, microphone: micStatus };
  }, []);

  const requestGeolocationPermission = useCallback(async () => {
    if (!('geolocation' in navigator)) {
      setPermissions((p) => ({ ...p, geolocation: 'unsupported' }));
      return 'unsupported' as const;
    }
    return new Promise<PermissionGrantStatus>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setPermissions((p) => ({ ...p, geolocation: 'granted' }));
          resolve('granted');
        },
        (err) => {
          const status: PermissionGrantStatus = err.code === err.PERMISSION_DENIED ? 'denied' : 'prompt';
          setPermissions((p) => ({ ...p, geolocation: status }));
          resolve(status);
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 60_000 }
      );
    });
  }, []);

  const requestStoragePermission = useCallback(async () => {
    if (!navigator.storage?.persist) {
      setPermissions((p) => ({ ...p, storage: 'granted' }));
      return 'granted' as const;
    }
    try {
      const granted = await navigator.storage.persist();
      const status: PermissionGrantStatus = granted ? 'granted' : 'prompt';
      setPermissions((p) => ({ ...p, storage: status }));
      return status;
    } catch {
      return 'prompt' as const;
    }
  }, []);

  const requestAllDevicePermissions = useCallback(async () => {
    await requestNotificationPermission();
    await requestCameraAndMicPermissions();
    await requestGeolocationPermission();
    await requestStoragePermission();
  }, [
    requestNotificationPermission,
    requestCameraAndMicPermissions,
    requestGeolocationPermission,
    requestStoragePermission,
  ]);

  const triggerPwaInstall = useCallback(async (): Promise<'installed' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      return 'installed';
    }
    return 'dismissed';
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
    triggerPwaInstall,
  };
}
