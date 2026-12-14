import { useCallback, useEffect, useRef, useState } from "react";

interface UseTimerOptions {
  durationSeconds: number;
  running?: boolean;
  onExpire?: () => void;
}

export function useTimer({ durationSeconds, running = true, onExpire }: UseTimerOptions) {
  const [remainingSeconds, setRemainingSeconds] = useState(durationSeconds);
  const [isPaused, setIsPaused] = useState(false);
  const [revision, setRevision] = useState(0);
  const onExpireRef = useRef(onExpire);
  const hasExpiredRef = useRef(false);
  const pausedRef = useRef(false);
  const runningRef = useRef(running);
  const deadlineRef = useRef(performance.now() + durationSeconds * 1000);
  const remainingMsRef = useRef(durationSeconds * 1000);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const expire = useCallback(() => {
    if (!hasExpiredRef.current) {
      hasExpiredRef.current = true;
      setRemainingSeconds(0);
      onExpireRef.current?.();
    }
  }, []);

  const pause = useCallback(() => {
    if (pausedRef.current || hasExpiredRef.current) {
      return;
    }
    if (runningRef.current) {
      remainingMsRef.current = Math.max(0, deadlineRef.current - performance.now());
      if (remainingMsRef.current === 0) {
        expire();
        return;
      }
    }
    pausedRef.current = true;
    setIsPaused(true);
  }, [expire]);

  const resume = useCallback(() => {
    if (!pausedRef.current || hasExpiredRef.current) {
      return;
    }
    deadlineRef.current = performance.now() + remainingMsRef.current;
    pausedRef.current = false;
    setIsPaused(false);
  }, []);

  const togglePause = useCallback(() => {
    if (pausedRef.current) {
      resume();
    } else {
      pause();
    }
  }, [pause, resume]);

  const reset = useCallback((seconds = durationSeconds) => {
    hasExpiredRef.current = false;
    remainingMsRef.current = seconds * 1000;
    deadlineRef.current = performance.now() + remainingMsRef.current;
    pausedRef.current = false;
    setRemainingSeconds(seconds);
    setIsPaused(false);
    setRevision((current) => current + 1);
  }, [durationSeconds]);

  useEffect(() => {
    if (runningRef.current !== running) {
      if (running) {
        deadlineRef.current = performance.now() + remainingMsRef.current;
      } else if (!pausedRef.current) {
        remainingMsRef.current = Math.max(0, deadlineRef.current - performance.now());
      }
      runningRef.current = running;
    }
    if (!running || isPaused || hasExpiredRef.current) {
      return;
    }
    let timeoutId: number | undefined;
    const update = () => {
      window.clearTimeout(timeoutId);
      remainingMsRef.current = Math.max(0, deadlineRef.current - performance.now());
      setRemainingSeconds(Math.ceil(remainingMsRef.current / 1000));
      if (remainingMsRef.current === 0) {
        expire();
      } else if (document.visibilityState !== "hidden") {
        timeoutId = window.setTimeout(update, Math.ceil(remainingMsRef.current % 1000 || 1000));
      }
    };
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", update);
    };
  }, [expire, isPaused, revision, running]);

  const canScore = useCallback(() =>
    runningRef.current && !pausedRef.current && !hasExpiredRef.current && performance.now() < deadlineRef.current,
  []);

  return { remainingSeconds, isPaused, pause, resume, togglePause, reset, canScore };
}
