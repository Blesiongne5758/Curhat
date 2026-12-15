import type { TravelMode } from '../types/lunea';

export interface GlobalDeviceSettings {
  globalWakeLock: boolean;
  preferredTravelMode: TravelMode;
  autoGpsOnMap: boolean;
  autoCompassOnMap: boolean;
  bluetoothDeviceName: string;
  bluetoothDeviceId: string;
}

const GLOBAL_DEVICE_SETTINGS_KEY = 'lunea_global_device_settings_v1';

export const DEFAULT_GLOBAL_DEVICE_SETTINGS: GlobalDeviceSettings = {
  globalWakeLock: false,
  preferredTravelMode: 'car',
  autoGpsOnMap: true,
  autoCompassOnMap: true,
  bluetoothDeviceName: '',
  bluetoothDeviceId: '',
};

export function loadGlobalDeviceSettings(): GlobalDeviceSettings {
  try {
    const raw = window.localStorage.getItem(GLOBAL_DEVICE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_GLOBAL_DEVICE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GlobalDeviceSettings>;
    const mode = parsed.preferredTravelMode;
    const preferredTravelMode: TravelMode =
      mode === 'motorcycle' || mode === 'bike' || mode === 'foot' ? mode : 'car';
    return {
      globalWakeLock: Boolean(parsed.globalWakeLock),
      preferredTravelMode,
      autoGpsOnMap: parsed.autoGpsOnMap !== false,
      autoCompassOnMap: parsed.autoCompassOnMap !== false,
      bluetoothDeviceName:
        typeof parsed.bluetoothDeviceName === 'string'
          ? parsed.bluetoothDeviceName.slice(0, 80)
          : '',
      bluetoothDeviceId:
        typeof parsed.bluetoothDeviceId === 'string'
          ? parsed.bluetoothDeviceId.slice(0, 120)
          : '',
    };
  } catch {
    return { ...DEFAULT_GLOBAL_DEVICE_SETTINGS };
  }
}

export function saveGlobalDeviceSettings(settings: GlobalDeviceSettings): void {
  try {
    window.localStorage.setItem(GLOBAL_DEVICE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export interface BluetoothDeviceConnection {
  id: string;
  name: string;
  connected: boolean;
  batteryLevel: number | null;
}

type WebBluetoothDeviceLike = {
  id: string;
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryService: (service: string) => Promise<{
        getCharacteristic: (char: string) => Promise<{
          readValue: () => Promise<DataView>;
        }>;
      }>;
    }>;
    disconnect: () => void;
  };
  addEventListener?: (event: string, listener: () => void) => void;
};

type NavigatorWithBluetooth = Navigator & {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<WebBluetoothDeviceLike>;
    getAvailability?: () => Promise<boolean>;
  };
};

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof (navigator as NavigatorWithBluetooth).bluetooth?.requestDevice === 'function';
}

export async function connectWebBluetoothDevice(): Promise<{
  device: BluetoothDeviceConnection;
  rawDevice: WebBluetoothDeviceLike;
}> {
  const nav = navigator as NavigatorWithBluetooth;
  if (!nav.bluetooth?.requestDevice) {
    throw new Error(
      'Web Bluetooth tidak didukung oleh browser ini atau diblokir oleh kebijakan iframe.'
    );
  }

  let rawDevice: WebBluetoothDeviceLike;
  try {
    rawDevice = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['battery_service', 'device_information', 'generic_access'],
    });
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'NotFoundError' || errName === 'AbortError') {
      throw new Error('Pemilihan perangkat Bluetooth dibatalkan.');
    }
    rawDevice = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
    });
  }

  let connected = false;
  let batteryLevel: number | null = null;

  if (rawDevice.gatt) {
    try {
      const server = await rawDevice.gatt.connect();
      connected = true;
      try {
        const service = await server.getPrimaryService('battery_service');
        const characteristic = await service.getCharacteristic('battery_level');
        const value = await characteristic.readValue();
        batteryLevel = value.getUint8(0);
      } catch {
        // Optional battery service not available on all devices
      }
    } catch {
      connected = Boolean(rawDevice.gatt.connected);
    }
  }

  return {
    device: {
      id: rawDevice.id || `bt-${Date.now()}`,
      name: rawDevice.name?.trim() || 'Perangkat Bluetooth Terhubung',
      connected,
      batteryLevel,
    },
    rawDevice,
  };
}

export type HardwarePermissionState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported'
  | 'unknown';

export async function queryBrowserPermission(
  name: 'geolocation' | 'microphone' | 'notifications'
): Promise<HardwarePermissionState> {
  if (typeof navigator === 'undefined') return 'unsupported';
  if (name === 'notifications') {
    if (typeof Notification === 'undefined') return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'prompt';
  }
  try {
    if (!('permissions' in navigator) || !navigator.permissions?.query) {
      return 'unknown';
    }
    const status = await navigator.permissions.query({
      name: name as PermissionName,
    });
    if (status.state === 'granted' || status.state === 'prompt' || status.state === 'denied') {
      return status.state;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function requestDeviceGeolocationFix(): Promise<{
  lat: number;
  lng: number;
  accuracy: number;
}> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new Error('Perangkat ini tidak mendukung sensor GPS/Geolocation.');
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
        });
      },
      (highAccErr) => {
        // Fallback immediately to network/balanced accuracy when high accuracy times out or fails
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            resolve({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: Math.round(pos.coords.accuracy || 0),
            });
          },
          (fallbackErr) => {
            const code = fallbackErr.code || highAccErr.code;
            if (code === 1) {
              reject(
                new Error(
                  'Izin lokasi (GPS) ditolak. Aktifkan izin Lokasi di pengaturan browser atau perangkat Anda.'
                )
              );
            } else if (code === 3) {
              reject(
                new Error(
                  'Waktu pencarian sinyal GPS habis. Pastikan GPS perangkat aktif di area terbuka.'
                )
              );
            } else {
              reject(new Error('Sinyal lokasi GPS belum tersedia saat ini.'));
            }
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 15000 }
    );
  });
}

export async function requestDeviceCompassSensorPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  type DeviceOrientationWithPermission = typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  const ctor = (
    window as unknown as {
      DeviceOrientationEvent?: DeviceOrientationWithPermission;
    }
  ).DeviceOrientationEvent;
  if (!ctor) return false;
  if (typeof ctor.requestPermission === 'function') {
    const res = await ctor.requestPermission();
    return res === 'granted';
  }
  return true;
}

export async function requestDeviceMicrophoneCheck(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Akses mikrofon tidak didukung oleh browser ini.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach((track) => track.stop());
  return true;
}
