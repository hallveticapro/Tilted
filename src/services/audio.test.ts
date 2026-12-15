import { afterEach, describe, expect, it, vi } from "vitest";
import { playCue, primeAudio, pulseForOutcome, vibrate } from "./audio";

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

it("distinguishes outcomes by touch and stops triggering pulses when hidden", () => {
  const motor = vi.fn();
  vi.stubGlobal("navigator", { vibrate: motor });
  pulseForOutcome("correct");
  pulseForOutcome("pass");
  expect(motor.mock.calls).toEqual([[55], [[30, 35, 30]]]);
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  try {
    pulseForOutcome("correct");
    expect(motor).toHaveBeenCalledTimes(2);
  } finally {
    hidden.mockRestore();
  }
});

it("keeps the game playable if audio resources fail after permission", async () => {
  let allowConnection = false;
  const closed = vi.fn();
  class FaultyAudio {
    state = "running";
    close = closed;
    currentTime = 1;
    hasOutput = false;
    createGain() {
      if (this.hasOutput) throw new DOMException("No resources for music");
      this.hasOutput = true;
      return {
        context: this,
        gain: { value: 0, setTargetAtTime: () => { throw new DOMException("Lost output"); } },
        connect() { if (!allowConnection) throw new DOMException("Output unavailable"); },
        disconnect: vi.fn(),
      };
    }
  }
  vi.stubGlobal("AudioContext", FaultyAudio);
  vi.resetModules();
  const audio = await import("./audio");
  await expect(audio.primeAudio()).resolves.toBe(false);
  await expect(audio.primeAudio()).resolves.toBe(false);
  expect(closed).toHaveBeenCalledTimes(2);

  allowConnection = true;
  await expect(audio.primeAudio()).resolves.toBe(true);
  expect(() => audio.startMusic()).not.toThrow();
  expect(() => audio.setVolume(0)).not.toThrow();
});
