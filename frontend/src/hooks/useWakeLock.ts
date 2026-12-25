import { useEffect } from "react";

/** Keeps the display on while a game is open. Browsers only allow this on https or localhost. */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) {
      return;
    }

    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void next.release();
        } else {
          lock = next;
        }
      } catch {
        // Denied, for example in battery saver mode.
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [enabled]);
}
