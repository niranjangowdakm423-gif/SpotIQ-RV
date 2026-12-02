import { useState, useEffect, useRef, useCallback } from 'react';
import { ParkingMode } from '../types.ts';

export interface ExtensionLog {
  id: string;
  minutesAdded: number;
  extraCost: number;
  timestamp: string;
}

export interface ParkingSessionState {
  mode: ParkingMode;
  startMs: number;
  endMs: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  totalSeconds: number;
  progressPercent: number;
  formattedCountdown: string;
  formattedElapsed: string;
  formattedShortCountdown: string;
  formattedStartTime: string;
  formattedEndTime: string;
  runningCost: number;
  ratePerHour: number;
  isExpiringSoon: boolean;
  isExpired: boolean;
  isCheckedOut: boolean;
  totalExtendedMinutes: number;
  extensionHistory: ExtensionLog[];
  notificationPermission: NotificationPermission | 'unsupported';
  alertTriggered: boolean;
  requestNotificationPermission: () => Promise<void>;
  extendSession: (minutes: number, ratePerHour: number) => { extraCost: number; newEndTime: string };
  resetSessionForBooking: (durationHours: number, mode?: ParkingMode, ratePerHour?: number) => void;
  switchToUnlimited: () => void;
  endUnlimitedSession: () => { finalCost: number; elapsedLabel: string; exitTime: string };
  simulateNearExpiry: () => void;
  simulateElapsedBoost: (minutes?: number) => void;
}

const FIFTEEN_MINUTES_SEC = 15 * 60;

export function formatClockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatHMS(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function formatShortHM(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  if (clamped === 0) return 'Expired';
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m left`;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s left`;
}

export function useParkingSession(
  slotCode: string,
  level: string,
  initialRatePerHour: number = 30,
  onExpiryWarning?: (message: string) => void
): ParkingSessionState {
  const [mode, setMode] = useState<ParkingMode>('fixed');
  const [ratePerHour, setRatePerHour] = useState<number>(initialRatePerHour);
  // Initialize a realistic active 2h session with ~1h 15m remaining
  const [startMs, setStartMs] = useState<number>(() => Date.now() - 45 * 60 * 1000);
  const [endMs, setEndMs] = useState<number>(() => Date.now() + 75 * 60 * 1000);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isCheckedOut, setIsCheckedOut] = useState<boolean>(false);
  const [checkedOutAtMs, setCheckedOutAtMs] = useState<number | null>(null);
  const [totalExtendedMinutes, setTotalExtendedMinutes] = useState<number>(0);
  const [extensionHistory, setExtensionHistory] = useState<ExtensionLog[]>([]);
  const [alertTriggered, setAlertTriggered] = useState<boolean>(false);

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const hasNotifiedRef = useRef<boolean>(false);
  const onExpiryWarningRef = useRef(onExpiryWarning);
  onExpiryWarningRef.current = onExpiryWarning;

  // Live 1-second ticker (pauses once checked out)
  useEffect(() => {
    if (isCheckedOut) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isCheckedOut]);

  const effectiveNow = isCheckedOut && checkedOutAtMs ? checkedOutAtMs : nowMs;
  const elapsedSeconds = Math.max(0, Math.floor((effectiveNow - startMs) / 1000));
  const totalSeconds = Math.max(1, Math.floor((endMs - startMs) / 1000));
  const remainingSeconds =
    mode === 'unlimited' ? 0 : Math.max(0, Math.floor((endMs - effectiveNow) / 1000));
  const progressPercent =
    mode === 'unlimited' ? 100 : Math.min(100, Math.max(0, (remainingSeconds / totalSeconds) * 100));

  // Per-minute metered billing for Unlimited mode (minimum ₹5 entry meter once started)
  const rawRunningCost = (elapsedSeconds / 3600) * ratePerHour;
  const runningCost = Number(Math.max(elapsedSeconds > 0 ? 5 : 0, rawRunningCost).toFixed(2));

  const isExpired = mode === 'fixed' && remainingSeconds === 0;
  const isExpiringSoon =
    mode === 'fixed' && remainingSeconds > 0 && remainingSeconds <= FIFTEEN_MINUTES_SEC;

  const fireExpiryNotification = useCallback(
    (minsLeft: number) => {
      const title = `SpotIQ: Parking expires in ${minsLeft} min`;
      const body = `Slot ${slotCode} (Level ${level}) expires at ${formatClockTime(
        endMs
      )}. Tap +30m, +1h, or switch to Unlimited in SpotIQ.`;

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, {
            body,
            icon: '/icon.svg',
            tag: 'spotiq-expiry-warning',
          });
        } catch {
          // Fallback to in-app warning banner if browser blocks constructor
        }
      }

      onExpiryWarningRef.current?.(
        `Expiry Alert: Slot ${slotCode} has ${minsLeft}m left! Extend by +30m/+1h or switch to Unlimited.`
      );
    },
    [slotCode, level, endMs]
  );

  // Trigger browser + in-app notification once when crossing <= 15 minutes remaining (Fixed mode only)
  useEffect(() => {
    if (mode !== 'fixed') return;
    if (isExpiringSoon && !hasNotifiedRef.current) {
      hasNotifiedRef.current = true;
      setAlertTriggered(true);
      const minsLeft = Math.max(1, Math.ceil(remainingSeconds / 60));
      fireExpiryNotification(minsLeft);
    } else if (remainingSeconds > FIFTEEN_MINUTES_SEC && hasNotifiedRef.current) {
      hasNotifiedRef.current = false;
      setAlertTriggered(false);
    }
  }, [mode, isExpiringSoon, remainingSeconds, fireExpiryNotification]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
    } catch {
      // Ignore permission dialog errors
    }
  }, []);

  const extendSession = useCallback(
    (minutes: number, hourlyRate: number) => {
      const baseMs = Math.max(Date.now(), endMs);
      const nextEndMs = baseMs + minutes * 60 * 1000;
      const extraCost = Number(((hourlyRate / 60) * minutes).toFixed(2));
      const newEndTime = formatClockTime(nextEndMs);

      setMode('fixed');
      setIsCheckedOut(false);
      setCheckedOutAtMs(null);
      setEndMs(nextEndMs);
      setNowMs(Date.now());
      setTotalExtendedMinutes((prev) => prev + minutes);
      setExtensionHistory((prev) => [
        {
          id: `ext-${Date.now()}`,
          minutesAdded: minutes,
          extraCost,
          timestamp: formatClockTime(Date.now()),
        },
        ...prev,
      ]);

      if (nextEndMs - Date.now() > FIFTEEN_MINUTES_SEC * 1000) {
        hasNotifiedRef.current = false;
        setAlertTriggered(false);
      }

      return { extraCost, newEndTime };
    },
    [endMs]
  );

  const resetSessionForBooking = useCallback(
    (durationHours: number, nextMode: ParkingMode = 'fixed', hourlyRate?: number) => {
      const now = Date.now();
      setMode(nextMode);
      if (hourlyRate) setRatePerHour(hourlyRate);
      setStartMs(now);
      setEndMs(now + durationHours * 60 * 60 * 1000);
      setNowMs(now);
      setIsCheckedOut(false);
      setCheckedOutAtMs(null);
      setTotalExtendedMinutes(0);
      setExtensionHistory([]);
      hasNotifiedRef.current = false;
      setAlertTriggered(false);
    },
    []
  );

  const switchToUnlimited = useCallback(() => {
    setMode('unlimited');
    setIsCheckedOut(false);
    setCheckedOutAtMs(null);
    hasNotifiedRef.current = false;
    setAlertTriggered(false);
    setNowMs(Date.now());
  }, []);

  const endUnlimitedSession = useCallback(() => {
    const exitMs = Date.now();
    const finalElapsedSec = Math.max(0, Math.floor((exitMs - startMs) / 1000));
    const finalCost = Number(
      Math.max(finalElapsedSec > 0 ? 5 : 0, (finalElapsedSec / 3600) * ratePerHour).toFixed(2)
    );
    setIsCheckedOut(true);
    setCheckedOutAtMs(exitMs);
    return {
      finalCost,
      elapsedLabel: formatHMS(finalElapsedSec),
      exitTime: formatClockTime(exitMs),
    };
  }, [startMs, ratePerHour]);

  // Demo helper: jump remaining time to 14m 55s to preview the 15-minute expiry alert live
  const simulateNearExpiry = useCallback(() => {
    const now = Date.now();
    setMode('fixed');
    setIsCheckedOut(false);
    setCheckedOutAtMs(null);
    hasNotifiedRef.current = false;
    setAlertTriggered(false);
    setStartMs(now - 105 * 60 * 1000);
    setEndMs(now + (14 * 60 + 55) * 1000);
    setNowMs(now);
  }, []);

  // Demo helper: fast-forward elapsed time in Unlimited mode so you can watch the live meter climb
  const simulateElapsedBoost = useCallback((minutes: number = 30) => {
    setStartMs((prev) => prev - minutes * 60 * 1000);
    setNowMs(Date.now());
  }, []);

  return {
    mode,
    startMs,
    endMs,
    remainingSeconds,
    elapsedSeconds,
    totalSeconds,
    progressPercent,
    formattedCountdown: formatHMS(remainingSeconds),
    formattedElapsed: formatHMS(elapsedSeconds),
    formattedShortCountdown:
      mode === 'unlimited' ? `∞ ${formatHMS(elapsedSeconds)}` : formatShortHM(remainingSeconds),
    formattedStartTime: formatClockTime(startMs),
    formattedEndTime: mode === 'unlimited' ? 'Open (Pay on Exit)' : formatClockTime(endMs),
    runningCost,
    ratePerHour,
    isExpiringSoon,
    isExpired,
    isCheckedOut,
    totalExtendedMinutes,
    extensionHistory,
    notificationPermission,
    alertTriggered,
    requestNotificationPermission,
    extendSession,
    resetSessionForBooking,
    switchToUnlimited,
    endUnlimitedSession,
    simulateNearExpiry,
    simulateElapsedBoost,
  };
}
