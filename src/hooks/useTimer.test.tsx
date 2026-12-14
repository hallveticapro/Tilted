import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTimer } from "./useTimer";

describe("useTimer", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("counts down, pauses, resumes, and expires once", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useTimer({ durationSeconds: 2, onExpire }));
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingSeconds).toBe(1);
    act(() => result.current.pause());
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.remainingSeconds).toBe(1);
    expect(result.current.canScore()).toBe(false);
    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingSeconds).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(result.current.canScore()).toBe(false);
    act(() => vi.advanceTimersByTime(2000));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("catches up after delayed callbacks and refuses scoring at the live deadline", () => {
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const onExpire = vi.fn();
    const { result } = renderHook(() => useTimer({ durationSeconds: 3, onExpire }));
    expect(result.current.canScore()).toBe(true);
    now = 4000;
    expect(result.current.canScore()).toBe(false);
    expect(onExpire).not.toHaveBeenCalled();
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.remainingSeconds).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("expires instead of pausing after the live deadline", () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const onExpire = vi.fn();
    const { result } = renderHook(() => useTimer({ durationSeconds: 1, onExpire }));
    now = 1001;
    act(() => result.current.pause());
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(result.current.isPaused).toBe(false);
    expect(result.current.remainingSeconds).toBe(0);
    act(() => result.current.pause());
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("waits for the display boundary even when the elapsed time includes fractions of a millisecond", () => {
    const start = Date.now();
    let fraction = 0;
    vi.spyOn(performance, "now").mockImplementation(() => Date.now() - start + fraction);
    const scheduled = vi.spyOn(window, "setTimeout");
    const onExpire = vi.fn();
    const { result } = renderHook(() => useTimer({ durationSeconds: 3, onExpire }));
    fraction = .35;
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    scheduled.mockClear();
    act(() => vi.advanceTimersByTime(999));
    expect(result.current.remainingSeconds).toBe(3);
    expect(scheduled).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(2001));
    expect(scheduled).toHaveBeenCalledTimes(2);
    expect(onExpire).toHaveBeenCalledOnce();
  });

  it("ignores wall-clock corrections", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useTimer({ durationSeconds: 3, onExpire }));
    vi.setSystemTime(new Date("2030-01-01"));
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.remainingSeconds).toBe(3);
    expect(result.current.canScore()).toBe(true);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingSeconds).toBe(2);
  });

  it("keeps repeated pause and resume calls idempotent", () => {
    const { result } = renderHook(() => useTimer({ durationSeconds: 5 }));
    act(() => vi.advanceTimersByTime(1250));
    act(() => result.current.pause());
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.pause());
    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingSeconds).toBe(2);
  });

  it("freezes when running is false and resumes its remaining duration", () => {
    const { result, rerender } = renderHook(({ running }) => useTimer({ durationSeconds: 3, running }), { initialProps: { running: false } });
    act(() => vi.advanceTimersByTime(10_000));
    expect(result.current.remainingSeconds).toBe(3);
    expect(result.current.canScore()).toBe(false);
    rerender({ running: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingSeconds).toBe(2);
    rerender({ running: false });
    act(() => vi.advanceTimersByTime(10_000));
    rerender({ running: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingSeconds).toBe(1);
  });

  it("restarts an expired timer and updates the expiry callback", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(({ onExpire }) => useTimer({ durationSeconds: 1, onExpire }), { initialProps: { onExpire: first } });
    act(() => vi.advanceTimersByTime(1000));
    expect(first).toHaveBeenCalledTimes(1);
    rerender({ onExpire: second });
    act(() => result.current.reset(2));
    expect(result.current.canScore()).toBe(true);
    act(() => vi.advanceTimersByTime(2000));
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it("does no hidden-page ticking and catches up when visible again", () => {
    let visibility: DocumentVisibilityState = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
    const onExpire = vi.fn();
    const { result } = renderHook(() => useTimer({ durationSeconds: 3, onExpire }));
    visibility = "hidden";
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(4000));
    expect(result.current.canScore()).toBe(false);
    visibility = "visible";
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.remainingSeconds).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});
