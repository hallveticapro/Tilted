import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRoundDisplay } from "./useRoundDisplay";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((complete) => { resolve = complete; });
  return { promise, resolve };
}

function sentinel() {
  let releaseListener: (() => void) | undefined;
  const lock = {
    released: false,
    release: vi.fn(async () => { lock.released = true; releaseListener?.(); }),
    addEventListener: vi.fn((_type: string, listener: () => void) => { releaseListener = listener; }),
  };
  return lock;
}

describe("useRoundDisplay", () => {
  let fullscreen: Element | null;
  let wake: ReturnType<typeof sentinel>;
  let requestWakeLock: ReturnType<typeof vi.fn>;
  let lockOrientation: ReturnType<typeof vi.fn>;
  let unlockOrientation: ReturnType<typeof vi.fn>;
  let requestFullscreen: ReturnType<typeof vi.fn>;
  let exitFullscreen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fullscreen = null;
    wake = sentinel();
    requestWakeLock = vi.fn().mockResolvedValue(wake);
    lockOrientation = vi.fn().mockResolvedValue(undefined);
    unlockOrientation = vi.fn();
    requestFullscreen = vi.fn(async () => { fullscreen = document.documentElement; });
    exitFullscreen = vi.fn(async () => { fullscreen = null; });
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: requestWakeLock } });
    Object.defineProperty(window.screen, "orientation", { configurable: true, value: { lock: lockOrientation, unlock: unlockOrientation } });
    Object.defineProperty(document.documentElement, "requestFullscreen", { configurable: true, value: requestFullscreen });
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => fullscreen });
    Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exitFullscreen });
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  });

  afterEach(() => vi.restoreAllMocks());

  it("uses display enhancements and releases its own fullscreen and locks", async () => {
    const { result } = renderHook(() => useRoundDisplay());
    await act(async () => { await result.current.engage(true); });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(requestWakeLock).toHaveBeenCalledTimes(1);
    expect(lockOrientation).toHaveBeenCalledWith("landscape");
    await act(async () => { await result.current.release(); });
    expect(wake.release).toHaveBeenCalledTimes(1);
    expect(unlockOrientation).toHaveBeenCalledTimes(1);
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current.release(); });
    expect(wake.release).toHaveBeenCalledTimes(1);
  });

  it("still exits its own fullscreen when the document cannot unlock orientation", async () => {
    unlockOrientation.mockImplementationOnce(() => { throw new DOMException("Inactive", "InvalidStateError"); });
    const { result } = renderHook(() => useRoundDisplay());
    await act(async () => { await result.current.engage(true); });
    await act(async () => { await result.current.release(); });
    expect(unlockOrientation).toHaveBeenCalledTimes(1);
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    expect(wake.release).toHaveBeenCalledTimes(1);
    expect(fullscreen).toBeNull();
  });

  it("keeps fullscreen entered by the player", async () => {
    fullscreen = document.documentElement;
    const { result } = renderHook(() => useRoundDisplay());
    await act(async () => { await result.current.engage(true); await result.current.release(); });
    expect(requestFullscreen).not.toHaveBeenCalled();
    expect(exitFullscreen).not.toHaveBeenCalled();
    expect(fullscreen).toBe(document.documentElement);
  });

  it("releases a wake lock that arrives after cancellation", async () => {
    const pending = deferred<ReturnType<typeof sentinel>>();
    requestWakeLock.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useRoundDisplay());
    let engagement!: Promise<void>;
    await act(async () => { engagement = result.current.engage(false); });
    await act(async () => { await result.current.release(); pending.resolve(wake); await engagement; });
    expect(wake.release).toHaveBeenCalledTimes(1);
    expect(lockOrientation).not.toHaveBeenCalled();
  });

  it("releases a fullscreen request that completes after unmount", async () => {
    const pending = deferred<void>();
    requestFullscreen.mockImplementation(async () => { await pending.promise; fullscreen = document.documentElement; });
    const { result, unmount } = renderHook(() => useRoundDisplay());
    let engagement!: Promise<void>;
    act(() => { engagement = result.current.engage(true); });
    unmount();
    await act(async () => { pending.resolve(); await engagement; });
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    expect(requestWakeLock).not.toHaveBeenCalled();
  });

  it("unlocks orientation that arrives after cancellation", async () => {
    const pending = deferred<void>();
    lockOrientation.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useRoundDisplay());
    let engagement!: Promise<void>;
    await act(async () => { engagement = result.current.engage(false); });
    await act(async () => { await result.current.release(); pending.resolve(); await engagement; });
    expect(unlockOrientation).toHaveBeenCalledTimes(1);
  });

  it("shares concurrent engagement and visibility requests", async () => {
    const pending = deferred<ReturnType<typeof sentinel>>();
    requestWakeLock.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useRoundDisplay());
    let first!: Promise<void>;
    let second!: Promise<void>;
    await act(async () => {
      first = result.current.engage(false);
      second = result.current.engage(false);
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(requestWakeLock).toHaveBeenCalledTimes(1);
    await act(async () => { pending.resolve(wake); await Promise.all([first, second]); });
    expect(lockOrientation).toHaveBeenCalledTimes(1);
  });

  it("does not let an old wake request replace a new round's lock", async () => {
    const pending = deferred<ReturnType<typeof sentinel>>();
    const freshWake = sentinel();
    requestWakeLock.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(freshWake);
    const { result } = renderHook(() => useRoundDisplay());
    let oldEngagement!: Promise<void>;
    await act(async () => { oldEngagement = result.current.engage(false); });
    await act(async () => { await result.current.release(); await result.current.engage(false); });
    await act(async () => { pending.resolve(wake); await oldEngagement; });
    expect(wake.release).toHaveBeenCalledTimes(1);
    expect(freshWake.release).not.toHaveBeenCalled();
    expect(unlockOrientation).not.toHaveBeenCalled();
    await act(async () => { await result.current.release(); });
    expect(freshWake.release).toHaveBeenCalledTimes(1);
  });

  it("reacquires a released lock when visible and tolerates denied enhancements", async () => {
    const freshWake = sentinel();
    requestWakeLock.mockResolvedValueOnce(wake).mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce(freshWake);
    requestFullscreen.mockRejectedValue(new Error("denied"));
    lockOrientation.mockRejectedValue(new Error("denied"));
    const { result } = renderHook(() => useRoundDisplay());
    await act(async () => { await result.current.engage(true); await wake.release(); });
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    expect(requestWakeLock).toHaveBeenCalledTimes(3);
    await act(async () => { await result.current.release(); });
    expect(freshWake.release).toHaveBeenCalledTimes(1);
    expect(exitFullscreen).not.toHaveBeenCalled();
  });

  it("can reacquire the wake lock after a synchronous browser failure", async () => {
    requestWakeLock.mockImplementationOnce(() => { throw new Error("not active"); });
    const { result } = renderHook(() => useRoundDisplay());
    await act(async () => { await result.current.engage(false); });
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    expect(requestWakeLock).toHaveBeenCalledTimes(2);
    await act(async () => { await result.current.release(); });
    expect(wake.release).toHaveBeenCalledOnce();
  });

  it("can enter fullscreen next round even if the browser previously threw before returning a promise", async () => {
    requestFullscreen.mockImplementationOnce(() => { throw new Error("no permission"); });
    const { result } = renderHook(() => useRoundDisplay());
    await act(async () => { await result.current.engage(true); await result.current.release(); });
    await act(async () => { await result.current.engage(true); });
    expect(requestFullscreen).toHaveBeenCalledTimes(2);
    await act(async () => { await result.current.release(); });
    expect(exitFullscreen).toHaveBeenCalledOnce();
  });
});
