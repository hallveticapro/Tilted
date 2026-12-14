import { afterEach, describe, expect, it, vi } from "vitest";
import { playCue, primeAudio, vibrate } from "./audio";

afterEach(() => vi.unstubAllGlobals());

describe("optional device feedback", () => {
  it("ignores blocked audio until the browser can create a context", async () => {
    const attempts = vi.fn();
    vi.stubGlobal("AudioContext", class {
      constructor() {
        attempts();
        throw new DOMException("Audio blocked", "NotAllowedError");
      }
    });
    playCue("correct");
    expect(attempts).not.toHaveBeenCalled();
    await expect(primeAudio()).resolves.toBe(false);
    expect(() => playCue("pass")).not.toThrow();
    expect(attempts).toHaveBeenCalledOnce();
  });

  it("survives a browser that advertises vibration but forbids it", () => {
    vi.stubGlobal("navigator", { vibrate: () => { throw new DOMException("Not permitted"); } });
    expect(() => vibrate([20, 30, 20])).not.toThrow();
  });
});
