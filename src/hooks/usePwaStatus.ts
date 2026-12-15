import { useEffect, useEffectEvent, useRef, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function serviceWorkers() {
  try {
    return import.meta.env.PROD ? navigator.serviceWorker : undefined;
  } catch {
    return undefined;
  }
}

export function usePwaStatus(canReload: boolean) {
  const [workers] = useState(serviceWorkers);
  const [offlineReady, setOfflineReady] = useState(() => Boolean(workers?.controller));
  const applyingUpdate = useRef(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [updateWorker, setUpdateWorker] = useState<ServiceWorker | "activated" | null>(null);
  const [showIosInstallHint, setShowIosInstallHint] = useState(
    () =>
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      (typeof window.matchMedia !== "function" ||
        !window.matchMedia("(display-mode: standalone)").matches),
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
    };
  }, []);

  const controllerChanged = useEffectEvent((wasControlled: boolean) => {
    const reload = applyingUpdate.current && canReload;
    applyingUpdate.current = false;
    if (reload) window.location.reload();
    else if (wasControlled) setUpdateWorker("activated");
  });

  useEffect(() => {
    if (!workers) return;
    const listeners = new AbortController();
    let controlled = Boolean(workers.controller);
    const onControllerChange = () => {
      controllerChanged(controlled);
      controlled = Boolean(workers.controller);
      setOfflineReady(controlled);
    };
    const { signal } = listeners;
    workers.addEventListener("controllerchange", onControllerChange, { signal });
    void workers.register("./sw.js").then((registration) => {
      if (signal.aborted) return;
      const watch = (worker: ServiceWorker | null) => {
        if (!worker) {
          return;
        }
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && workers.controller) {
            setUpdateWorker(registration.waiting ?? worker);
          }
        }, { signal });
      };
      if (registration.waiting) {
        setUpdateWorker(registration.waiting);
      }
      watch(registration.installing);
      registration.addEventListener("updatefound", () => watch(registration.installing), { signal });
    }).catch(() => undefined);
    return () => listeners.abort();
  }, [workers]);

  const install = async () => {
    setInstallPrompt(null);
    await installPrompt?.prompt().catch(() => undefined);
  };
  const update = () => {
    if (!canReload || !updateWorker) return;
    if (updateWorker === "activated" || updateWorker.state === "activated") {
      window.location.reload();
      return;
    }
    applyingUpdate.current = true;
    updateWorker.postMessage({ type: "SKIP_WAITING" });
  };

  return {
    online,
    offlineReady,
    canInstall: installPrompt !== null,
    updateReady: canReload && updateWorker !== null,
    showIosInstallHint,
    install,
    update,
    dismissIosInstallHint: () => setShowIosInstallHint(false),
  };
}
