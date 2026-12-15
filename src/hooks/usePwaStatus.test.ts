import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { usePwaStatus } from "./usePwaStatus";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each(["register", "statechange"])("ignores the first worker during %s but offers a replacement", async (phase) => {
  vi.stubEnv("PROD", true);
  const worker = Object.assign(new EventTarget(), { state: "installing" });
  const registration = Object.assign(new EventTarget(), {
    installing: phase === "statechange" ? worker : null,
    waiting: phase === "register" ? worker : null,
    active: null as typeof worker | null,
  });
  const registered = Promise.resolve(registration);
  const serviceWorker = Object.assign(new EventTarget(), {
    register: () => registered,
    controller: null as typeof worker | null,
  });
  vi.stubGlobal("navigator", { serviceWorker, onLine: true, userAgent: "" });
  if (phase === "register") worker.state = "installed";
  const { result } = renderHook(() => usePwaStatus(true));
  await act(async () => { await registered; });
  act(() => {
    serviceWorker.controller = worker;
    registration.waiting = worker;
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
    registration.active = worker;
    registration.waiting = null;
    worker.state = "activated";
    serviceWorker.dispatchEvent(new Event("controllerchange"));
  });
  expect(result.current.offlineReady).toBe(true);
  expect(result.current.updateReady).toBe(false);

  act(() => {
    const next = Object.assign(new EventTarget(), { state: "installing" });
    registration.installing = next;
    registration.dispatchEvent(new Event("updatefound"));
    registration.waiting = next;
    next.state = "installed";
    next.dispatchEvent(new Event("statechange"));
  });
  expect(result.current.updateReady).toBe(true);
});
