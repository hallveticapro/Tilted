import { useCallback, useEffect, useRef } from "react";

interface WakeLockSentinel {
  released?: boolean;
  addEventListener?: (type: "release", listener: () => void) => void;
  release: () => Promise<void>;
}

type WakeLockNavigator = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinel> };
};

type LockableScreen = Screen & {
  orientation?: ScreenOrientation & {
    lock?: (orientation: "landscape") => Promise<void>;
    unlock?: () => void;
  };
};

interface DisplaySession {
  active: boolean;
  wakeLock: WakeLockSentinel | null;
  wakeRequest: Promise<void> | null;
  engageRequest: Promise<void> | null;
}

async function releaseWakeLock(sentinel: WakeLockSentinel | null) {
  try {
    await sentinel?.release();
  } catch {
    return;
  }
}

export function useRoundDisplay() {
  const sessionRef = useRef<DisplaySession | null>(null);
  const fullscreenRequestRef = useRef<Promise<void> | null>(null);
  const ownsFullscreenRef = useRef(false);
  const ownsOrientationRef = useRef(false);

  const releaseDisplay = useCallback(async () => {
    if (sessionRef.current?.active) {
      return;
    }
    if (ownsOrientationRef.current) {
      ownsOrientationRef.current = false;
      try {
        (window.screen as LockableScreen).orientation?.unlock?.();
      } catch {
        // Browsers may reject orientation operations outside fullscreen.
      }
    }
    if (ownsFullscreenRef.current) {
      ownsFullscreenRef.current = false;
      if (document.fullscreenElement === document.documentElement) {
        try {
          await document.exitFullscreen?.();
        } catch {
          // The browser still provides its own fullscreen exit controls.
        }
      }
    }
  }, []);

  const requestWakeLock = useCallback((session: DisplaySession): Promise<void> => {
    if (!session.active || (session.wakeLock && !session.wakeLock.released)) {
      return Promise.resolve();
    }
    if (session.wakeRequest) {
      return session.wakeRequest;
    }
    session.wakeRequest = (async () => {
      try {
        const sentinel = await (navigator as WakeLockNavigator).wakeLock?.request("screen") ?? null;
        if (!session.active || sessionRef.current !== session) {
          await releaseWakeLock(sentinel);
          return;
        }
        session.wakeLock = sentinel;
        sentinel?.addEventListener?.("release", () => {
          if (session.wakeLock === sentinel) {
            session.wakeLock = null;
          }
        });
      } catch {
        return;
      }
    })().finally(() => {
      session.wakeRequest = null;
    });
    return session.wakeRequest;
  }, []);

  const engage = useCallback((fullscreen: boolean): Promise<void> => {
    const current = sessionRef.current;
    if (current?.active) {
      return current.engageRequest ?? requestWakeLock(current);
    }
    const session: DisplaySession = {
      active: true,
      wakeLock: null,
      wakeRequest: null,
      engageRequest: null,
    };
    sessionRef.current = session;
    session.engageRequest = (async () => {
      if (fullscreen && !document.fullscreenElement && !fullscreenRequestRef.current) {
        fullscreenRequestRef.current = (async () => {
          try {
            await document.documentElement.requestFullscreen?.();
            ownsFullscreenRef.current = document.fullscreenElement === document.documentElement;
          } catch {
            return;
          }
        })().finally(() => {
          fullscreenRequestRef.current = null;
        });
      }
      await fullscreenRequestRef.current;
      if (!session.active) {
        await releaseDisplay();
        return;
      }
      await requestWakeLock(session);
      if (!session.active) {
        return;
      }
      try {
        const orientation = (window.screen as LockableScreen).orientation;
        if (orientation?.lock) {
          await orientation.lock("landscape");
          ownsOrientationRef.current = true;
        }
      } catch {
        return;
      } finally {
        if (!session.active) {
          await releaseDisplay();
        }
      }
    })().finally(() => {
      session.engageRequest = null;
    });
    return session.engageRequest;
  }, [releaseDisplay, requestWakeLock]);

  const release = useCallback(async () => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      session.active = false;
      const sentinel = session.wakeLock;
      session.wakeLock = null;
      await releaseWakeLock(sentinel);
    }
    await releaseDisplay();
  }, [releaseDisplay]);

  useEffect(() => {
    const refresh = () => {
      const session = sessionRef.current;
      if (session?.active && document.visibilityState === "visible") {
        void requestWakeLock(session);
      }
    };
    document.addEventListener("visibilitychange", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      void release();
    };
  }, [release, requestWakeLock]);

  return { engage, release };
}
