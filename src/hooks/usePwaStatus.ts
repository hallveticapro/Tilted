import { useEffect, useRef, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export function usePwaStatus() {
  const applyingUpdate = useRef(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [updateWorker, setUpdateWorker] = useState<ServiceWorker | null>(null);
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

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) {
      return;
    }
    const listeners = new AbortController();
    const reloadOnControllerChange = () => {
      setUpdateWorker(null);
      if (applyingUpdate.current) {
        applyingUpdate.current = false;
        window.location.reload();
      }
    };
    const { signal } = listeners;
    navigator.serviceWorker.addEventListener("controllerchange", reloadOnControllerChange, { signal });
    void navigator.serviceWorker.register("./sw.js").then((registration) => {
      if (signal.aborted) return;
      const watch = (worker: ServiceWorker | null) => {
        if (!worker) {
          return;
        }
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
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
  }, []);

  const install = async () => {
    setInstallPrompt(null);
    await installPrompt?.prompt().catch(() => undefined);
  };
  const update = () => {
    if (!updateWorker) return;
    applyingUpdate.current = true;
    updateWorker.postMessage({ type: "SKIP_WAITING" });
  };

  return {
    online,
    canInstall: installPrompt !== null,
    updateReady: updateWorker !== null,
    showIosInstallHint,
    install,
    update,
    dismissIosInstallHint: () => setShowIosInstallHint(false),
  };
}
