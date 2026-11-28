import { useEffect, useRef, useState } from 'react';

export interface ServerCountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  isActive: boolean;
}

const EMPTY_COUNTDOWN: ServerCountdownState = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  totalSeconds: 0,
  isActive: false,
};

/**
 * Calcula una cuenta regresiva hacia `nextUnlockDate` (YYYY-MM-DD 00:00:00 UTC-5)
 * anclada exclusivamente a `serverNowEc` + reloj monotónico (`performance.now()`),
 * haciéndola inmune a cambios manuales en la hora del dispositivo.
 */
export function useServerCountdown(
  serverNowEc: string | null,
  nextUnlockDate: string | null,
  onReachedZero?: () => void
): ServerCountdownState {
  const [countdown, setCountdown] = useState<ServerCountdownState>(EMPTY_COUNTDOWN);
  const reachedZeroFiredRef = useRef(false);

  useEffect(() => {
    if (!serverNowEc || !nextUnlockDate) {
      setCountdown(EMPTY_COUNTDOWN);
      return;
    }

    const serverEpochMs = Date.parse(serverNowEc);
    const targetEpochMs = Date.parse(`${nextUnlockDate}T00:00:00-05:00`);

    if (Number.isNaN(serverEpochMs) || Number.isNaN(targetEpochMs)) {
      setCountdown(EMPTY_COUNTDOWN);
      return;
    }

    const anchorPerfMs = performance.now();
    reachedZeroFiredRef.current = false;

    const tick = () => {
      const elapsedSinceSyncMs = performance.now() - anchorPerfMs;
      const estimatedServerNowMs = serverEpochMs + elapsedSinceSyncMs;
      const diffMs = Math.max(0, targetEpochMs - estimatedServerNowMs);
      const totalSeconds = Math.ceil(diffMs / 1000);

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setCountdown({
        days,
        hours,
        minutes,
        seconds,
        totalSeconds,
        isActive: totalSeconds > 0,
      });

      if (diffMs <= 0 && !reachedZeroFiredRef.current) {
        reachedZeroFiredRef.current = true;
        onReachedZero?.();
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [serverNowEc, nextUnlockDate, onReachedZero]);

  return countdown;
}
