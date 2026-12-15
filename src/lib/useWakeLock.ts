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

/**
 * Keeps the device screen awake & on using the Screen Wake Lock API (`navigator.wakeLock`)
 * whenever `active` is true, automatically re-acquiring on tab visibility restore or user interaction.
 */
export function useWakeLock(active: boolean): { supported: boolean; isLocked: boolean } {
  const supported =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as NavigatorWithWakeLock).wakeLock?.request);
  const [isLocked, setIsLocked] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!active || !supported) {
      if (sentinelRef.current) {
        void sentinelRef.current.release().catch(() => {});
        sentinelRef.current = null;
      }
      setIsLocked(false);
      return;
    }

    let cancelled = false;
    let requesting = false;

    const handleRelease = () => {
      sentinelRef.current = null;
      if (!cancelled) {
        setIsLocked(false);
      }
    };

    const requestLock = async () => {
      if (cancelled || requesting) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) return;

      const wakeLockApi = (navigator as NavigatorWithWakeLock).wakeLock;
      if (!wakeLockApi?.request) return;

      requesting = true;
      try {
        const sentinel = await wakeLockApi.request('screen');
        if (cancelled) {
          void sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        sentinel.addEventListener?.('release', handleRelease);
        setIsLocked(true);
      } catch {
        if (!cancelled) {
          setIsLocked(false);
        }
      } finally {
        requesting = false;
      }
    };

    void requestLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };

    const handleUserGestureRetry = () => {
      if (!sentinelRef.current || sentinelRef.current.released) {
        void requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerdown', handleUserGestureRetry, { passive: true });
    window.addEventListener('keydown', handleUserGestureRetry, { passive: true });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerdown', handleUserGestureRetry);
      window.removeEventListener('keydown', handleUserGestureRetry);
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current) {
        current.removeEventListener?.('release', handleRelease);
        void current.release().catch(() => {});
      }
      setIsLocked(false);
    };
  }, [active, supported]);

  return { supported, isLocked };
}
