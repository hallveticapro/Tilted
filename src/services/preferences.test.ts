import { describe, expect, it, vi } from "vitest";
import {
  loadReverseTilt,
  loadClassroomOnly,
  loadSoundEffects,
  loadVibration,
  loadMusic, loadVolume, saveMusic, saveVolume,
  CLASSROOM_ONLY_KEY,
  REVERSE_TILT_KEY,
  saveReverseTilt,
  saveClassroomOnly,
  saveSoundEffects,
  saveVibration,
} from "./preferences";

describe("preferences", () => {
  it("round trips the reverse tilt preference", () => {
    saveReverseTilt(true);

    expect(loadReverseTilt()).toBe(true);
  });

  it("moves the saved preference from the previous app namespace", () => {
    const previousKey = ["tilt", "frenzy.reverseTilt.v1"].join("");
    localStorage.setItem(previousKey, "true");

    expect(loadReverseTilt()).toBe(true);
    expect(localStorage.getItem(REVERSE_TILT_KEY)).toBe("true");
    expect(localStorage.getItem(previousKey)).toBeNull();
  });

  it("defaults feedback preferences on and persists changes", () => {
    expect(loadSoundEffects()).toBe(true);
    expect(loadVibration()).toBe(true);

    saveSoundEffects(false);
    saveVibration(false);

    expect(loadSoundEffects()).toBe(false);
    expect(loadVibration()).toBe(false);
  });

  it("defaults classroom-safe filtering off and persists changes", () => {
    expect(loadClassroomOnly()).toBe(false);

    saveClassroomOnly(true);

    expect(loadClassroomOnly()).toBe(true);
    expect(localStorage.getItem(CLASSROOM_ONLY_KEY)).toBe("true");
  });
});

it("keeps the previous namespace when preference migration runs out of storage", () => {
  const previous = ["tilt", "frenzy.reverseTilt.v1"].join("");
  const storage = {
    getItem: (key: string) => key === previous ? "true" : null,
    setItem: () => { throw new DOMException("Storage full", "QuotaExceededError"); },
    removeItem: vi.fn(),
  } as unknown as Storage;
  expect(loadReverseTilt(storage)).toBe(true);
  expect(storage.removeItem).not.toHaveBeenCalled();
});

it("keeps music opt-in and bounds persisted volume even with corrupt data", () => {
  expect(loadMusic()).toBe(false);
  expect(loadVolume()).toBe(75);
  saveMusic(true);
  saveVolume(45);
  saveSoundEffects(false);
  expect(loadMusic()).toBe(true);
  expect(loadVolume()).toBe(45);
  for (const invalid of ["-10", "Infinity", "120", "incorrect", "0"]) {
    localStorage.setItem("tilted.volume.v1", invalid);
    expect(loadVolume()).toBe(75);
  }
});
