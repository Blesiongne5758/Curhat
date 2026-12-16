import { useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
  removeEventListener?: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

// 2-second 4fps dynamic-pixel 16x16 silent H.264 MP4 (no audio track) so browser media
// decoders actively prevent OS screen dimming/timeout across Android, iOS, and WebViews.
const SILENT_KEEPALIVE_MP4_BASE64 =
  'AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAANHbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAnF0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHpbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAAAgABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABlG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAVRzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAe/+EAFmdCwB7ZHsBEAAADAAQAAAMAIDxYuSABAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAABR4AAAUeAAAABhzdHRzAAAAAAAAAAEAAAAIAAAQAAAAABhzdHNzAAAAAAAAAAIAAAABAAAABQAAABxzdHNjAAAAAAAAAAEAAAABAAAACAAAAAEAAAA0c3RzegAAAAAAAAAAAAAACAAAAzQAAAAtAAAANQAAADcAAADUAAAAJwAAAC4AAAAoAAAAFHN0Y28AAAAAAAAAAQAAA3cAAABidWR0YQAAAFptZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAAC1pbHN0AAAAJal0b28AAAAdZGF0YQAAAAEAAAAATGF2ZjU4Ljc2LjEwMAAAAAhmcmVlAAAFJm1kYXQAAAJtBgX//2ncRem95tlIt5Ys2CDZI+7veDI2NCAtIGNvcmUgMTYzIHIzMDYwIDVkYjZhYTYgLSBILjI2NC9NUEVHLTQgQVZDIGNvZGVjIC0gQ29weWxlZnQgMjAwMy0yMDIxIC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MCByZWY9MyBkZWJsb2NrPTE6MDowIGFuYWx5c2U9MHgxOjB4MTExIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS0yIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD00IGtleWludF9taW49MSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAAv2WIhCfsF6BINg4AD6W/xY2OAUG/upYZBYmFkHMe8JiGarxiWo/T2B2pGDPxST1AUbtcCU5CPEORnAQb7/u/MmxOz48VhtEhwACtBJLR4AuHvgosiGhSAvZGGQHbg7PsINpuvV7JYwCPYMAA4ANIHmwAaEUiVCDliw1SyCJbSDEDVuZAD5+J6AxltOcEG9ErWsLTAAPHAULli7l/Qxn1wDgKLlSOLFKarnuuYABcS9gURlPz/2hqAnLxGioWvQm0AAAAKUGaOE/hjgAib0c0IiWvUYAhvTJphlTrGmEQKjhITvoBOcViwWPQYjaIAAAAMUGaVBP8McATLLgSVJRPchgRlHg/XyqBT9gYRJjgCZtbNNDbnF07ACCu5Sa/Bt7e6PQAAAAzQZpgn+GOAspAnh6AIf9HWX1ktsO/MMxy47fYihELHAE+tbK7BLP5ySfYCepMNDm9sn+0AAAA0GWIgj+wXoGGr8AB2Rb2xYangkX/dSwZh4uHlDPJvBEMN0/pBr2J8XwO1EMVtkni+DRu1wE47FJhDVISEE1v+58YvyFYqD0lBVhILABqQRdQ4WStNuBHFox+UCbtoyyAVrADAl3MsD5S7iwayEgZJPfBgAEgABAIsCAAOQDyAAVBHE6+UWJJjVFiMb2mDGBqtxgPFViMAYBKUjoEcTmheXz+8ADw8BwXLWS2Upa764A4BwulJ6wet6/UdMJQBk4+wqzPORf2BnAMyysCq1RyzvoAAAAjQZo4b+GOAS+943ZicM5dEGEahtQRQlHCrLJsvAtnYgq5WKAAAAAqQZpUCP8McEKfpARSuGnV1jagAy7P7K+EEhcAtvMbU61anhKTtQCeZWogAAAAJEGaYGf4Y5+AMyuZmV6RACA87RCARQ4whfUzOgunA3uUFWVigA==';

const activeHolders = new Set<symbol>();
const subscribers = new Set<(locked: boolean) => void>();

let nativeSentinel: WakeLockSentinelLike | null = null;
let nativeRequestInFlight = false;
let fallbackVideoEl: HTMLVideoElement | null = null;
let fallbackVideoUrl: string | null = null;
let fallbackVideoPlaying = false;
let gesturePrimed = false;
let globalListenersAttached = false;
let sanityIntervalId: number | null = null;
let currentLockedState = false;

function isNativeWakeLockSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean((navigator as NavigatorWithWakeLock).wakeLock?.request)
  );
}

function notifySubscribers(): void {
  const nextLocked = Boolean(
    (nativeSentinel && !nativeSentinel.released) || fallbackVideoPlaying
  );
  if (nextLocked === currentLockedState) return;
  currentLockedState = nextLocked;
  subscribers.forEach((cb) => cb(nextLocked));
}

function ensureFallbackVideo(): HTMLVideoElement | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  if (fallbackVideoEl) return fallbackVideoEl;

  try {
    const binaryStr = window.atob(SILENT_KEEPALIVE_MP4_BASE64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'video/mp4' });
    fallbackVideoUrl = URL.createObjectURL(blob);

    const video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('muted', '');
    video.setAttribute('loop', '');
    video.setAttribute('aria-hidden', 'true');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.tabIndex = -1;
    // Keep non-occluded 2x2 viewport element so browser media power-saver does not suspend playback
    video.className = 'fixed bottom-0 right-0 w-[2px] h-[2px] opacity-[0.02] pointer-events-none z-[1]';
    video.src = fallbackVideoUrl;
    video.addEventListener('pause', () => {
      if ((activeHolders.size > 0 || gesturePrimed) && document.visibilityState === 'visible') {
        startFallbackVideo();
      } else {
        fallbackVideoPlaying = false;
        notifySubscribers();
      }
    });
    video.addEventListener('ended', () => {
      if ((activeHolders.size > 0 || gesturePrimed) && document.visibilityState === 'visible') {
        video.currentTime = 0;
        startFallbackVideo();
      }
    });
    document.body.appendChild(video);
    fallbackVideoEl = video;
    return video;
  } catch {
    return null;
  }
}

function startFallbackVideo(): void {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  const video = ensureFallbackVideo();
  if (!video) return;
  if (!video.paused) {
    fallbackVideoPlaying = true;
    notifySubscribers();
    return;
  }
  const playPromise = video.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        fallbackVideoPlaying = !video.paused;
        notifySubscribers();
      })
      .catch(() => {
        fallbackVideoPlaying = false;
        notifySubscribers();
      });
  } else {
    fallbackVideoPlaying = !video.paused;
    notifySubscribers();
  }
}

function stopFallbackVideo(): void {
  if (!fallbackVideoEl) {
    fallbackVideoPlaying = false;
    notifySubscribers();
    return;
  }
  try {
    if (!fallbackVideoEl.paused) {
      fallbackVideoEl.pause();
    }
  } catch {
    // Ignore video pause errors
  }
  fallbackVideoPlaying = false;
  notifySubscribers();
}

const handleNativeRelease = () => {
  nativeSentinel = null;
  notifySubscribers();
  if (activeHolders.size > 0 && typeof document !== 'undefined' && document.visibilityState === 'visible') {
    void acquireKeepAwake();
  }
};

async function requestNativeWakeLock(): Promise<boolean> {
  if (!isNativeWakeLockSupported() || nativeRequestInFlight) {
    return Boolean(nativeSentinel && !nativeSentinel.released);
  }
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return false;
  }
  if (nativeSentinel && !nativeSentinel.released) {
    return true;
  }

  const wakeLockApi = (navigator as NavigatorWithWakeLock).wakeLock;
  if (!wakeLockApi?.request) return false;

  nativeRequestInFlight = true;
  try {
    const sentinel = await wakeLockApi.request('screen');
    if (activeHolders.size === 0 && !gesturePrimed) {
      void sentinel.release().catch(() => {});
      return false;
    }
    nativeSentinel = sentinel;
    sentinel.addEventListener?.('release', handleNativeRelease);
    notifySubscribers();
    return true;
  } catch {
    nativeSentinel = null;
    notifySubscribers();
    return false;
  } finally {
    nativeRequestInFlight = false;
  }
}

async function acquireKeepAwake(): Promise<void> {
  if (activeHolders.size === 0 && !gesturePrimed) return;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

  // Dual-shield: run both native Screen Wake Lock AND silent looping MP4 keep-awake simultaneously
  // so screen timeout is prevented across Android OEMs, iOS Safari, WebViews, iframes, and fullscreen nav.
  startFallbackVideo();
  await requestNativeWakeLock();
  if (activeHolders.size === 0 && !gesturePrimed) {
    releaseAllLocks();
  }
}

function releaseAllLocks(): void {
  const current = nativeSentinel;
  nativeSentinel = null;
  if (current) {
    current.removeEventListener?.('release', handleNativeRelease);
    void current.release().catch(() => {});
  }
  stopFallbackVideo();
  notifySubscribers();
}

function handleVisibilityOrFocus(): void {
  if (activeHolders.size === 0) return;
  if (typeof document === 'undefined' || document.visibilityState === 'visible') {
    void acquireKeepAwake();
  }
}

function handleGestureRetry(): void {
  if (activeHolders.size === 0) return;
  if (!nativeSentinel || nativeSentinel.released || !fallbackVideoPlaying || fallbackVideoEl?.paused) {
    void acquireKeepAwake();
  }
}

function attachGlobalListeners(): void {
  if (globalListenersAttached || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  globalListenersAttached = true;
  document.addEventListener('visibilitychange', handleVisibilityOrFocus);
  document.addEventListener('fullscreenchange', handleVisibilityOrFocus);
  document.addEventListener('webkitfullscreenchange', handleVisibilityOrFocus);
  window.addEventListener('focus', handleVisibilityOrFocus);
  window.addEventListener('pageshow', handleVisibilityOrFocus);
  window.addEventListener('pointerdown', handleGestureRetry, { passive: true });
  window.addEventListener('touchstart', handleGestureRetry, { passive: true });
  window.addEventListener('click', handleGestureRetry, { passive: true });
  window.addEventListener('keydown', handleGestureRetry, { passive: true });
  sanityIntervalId = window.setInterval(() => {
    if (activeHolders.size === 0) return;
    if (document.visibilityState === 'visible') {
      if (!nativeSentinel || nativeSentinel.released || !fallbackVideoEl || fallbackVideoEl.paused) {
        void acquireKeepAwake();
      }
    }
  }, 10_000);
}

function detachGlobalListeners(): void {
  if (!globalListenersAttached || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  globalListenersAttached = false;
  document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
  document.removeEventListener('fullscreenchange', handleVisibilityOrFocus);
  document.removeEventListener('webkitfullscreenchange', handleVisibilityOrFocus);
  window.removeEventListener('focus', handleVisibilityOrFocus);
  window.removeEventListener('pageshow', handleVisibilityOrFocus);
  window.removeEventListener('pointerdown', handleGestureRetry);
  window.removeEventListener('touchstart', handleGestureRetry);
  window.removeEventListener('click', handleGestureRetry);
  window.removeEventListener('keydown', handleGestureRetry);
  if (sanityIntervalId !== null) {
    window.clearInterval(sanityIntervalId);
    sanityIntervalId = null;
  }
}

/**
 * Must be called synchronously inside a pointerdown/click/touch user gesture (e.g., when
 * holding Elora's photo on Beranda or starting navigation) so mobile browsers unlock both
 * Screen Wake Lock and the silent keep-awake video element before async timers/fullscreen settle.
 */
export function primeWakeLockFromGesture(): void {
  gesturePrimed = true;
  startFallbackVideo();
  void requestNativeWakeLock();
}

/**
 * Releases a temporary gesture prime if no component is actively holding wake lock.
 */
export function releasePrimedWakeLockIfIdle(): void {
  gesturePrimed = false;
  if (activeHolders.size === 0) {
    releaseAllLocks();
  }
}

/**
 * Ref-counted always-screen-on hook across all Lunea pages.
 * Combines native Screen Wake Lock API with a silent multi-frame MP4 playback keep-awake
 * layer so devices stay awake with zero dimming or screen timeout.
 */
export function useWakeLock(active: boolean): { supported: boolean; isLocked: boolean } {
  const supported = isNativeWakeLockSupported() || typeof HTMLVideoElement !== 'undefined';
  const [isLocked, setIsLocked] = useState(() => currentLockedState);
  const holderRef = useRef<symbol | null>(null);

  useEffect(() => {
    subscribers.add(setIsLocked);
    setIsLocked(currentLockedState);
    return () => {
      subscribers.delete(setIsLocked);
    };
  }, []);

  useEffect(() => {
    if (!active) {
      if (holderRef.current) {
        activeHolders.delete(holderRef.current);
        holderRef.current = null;
      }
      if (activeHolders.size === 0 && !gesturePrimed) {
        detachGlobalListeners();
        releaseAllLocks();
      }
      return;
    }

    const token = holderRef.current || Symbol('lunea-wakelock-holder');
    holderRef.current = token;
    activeHolders.add(token);
    gesturePrimed = false;
    attachGlobalListeners();
    void acquireKeepAwake();

    return () => {
      if (holderRef.current) {
        activeHolders.delete(holderRef.current);
        holderRef.current = null;
      }
      if (activeHolders.size === 0 && !gesturePrimed) {
        detachGlobalListeners();
        releaseAllLocks();
      }
    };
  }, [active]);

  return { supported, isLocked };
}
