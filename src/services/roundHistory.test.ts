import { describe, expect, it, vi } from "vitest";
import {
  updateRoundHistory,
  clearRoundHistory,
  repairRoundHistory,
  exportHistoryCsv,
  loadRoundHistory,
  ROUND_HISTORY_KEY,
} from "./roundHistory";
import type { RoundResult } from "../types";

const result: RoundResult = { id: "round-1", completedAt: "2026-06-02T12:00:00.000Z", deckId: "deck", deckName: "Review, Deck", durationSeconds: 60, gameMode: "quick", outcomes: [], correctCards: [], passedCards: [] };

describe("roundHistory", () => {
  it("persists, exports, and clears local round history", () => {
    updateRoundHistory(loadRoundHistory(), result);
    expect(loadRoundHistory().rounds).toEqual([result]);
    expect(exportHistoryCsv([result])).toContain('"Review, Deck"');
    expect(exportHistoryCsv([{ ...result, teamName: "Class 1", playerName: "Student 1" }])).not.toContain("Student 1");
    expect(exportHistoryCsv([{ ...result, teamName: "Class 1", playerName: "Student 1" }], { includeNames: true })).toContain("Student 1");
    clearRoundHistory(loadRoundHistory());
    expect(loadRoundHistory().rounds).toEqual([]);
  });

  it("stores team rounds without local player or team identifiers", () => {
    const teamRound = {
      ...result,
      gameMode: "teams" as const,
      teamId: "team-1",
      teamName: "Period 3",
      playerName: "Student 1",
    };

    localStorage.setItem("tilted.roundHistory.v1", JSON.stringify([teamRound]));

    expect(loadRoundHistory().rounds).toEqual([
      expect.not.objectContaining({
        teamId: "team-1",
        teamName: "Period 3",
        playerName: "Student 1",
      }),
    ]);
    expect(localStorage.getItem("tilted.roundHistory.v1")).not.toContain("Student 1");
    updateRoundHistory(loadRoundHistory(), teamRound);
    expect(localStorage.getItem("tilted.roundHistory.v1")).not.toContain("Period 3");
    expect(exportHistoryCsv([teamRound], { includeNames: true })).toContain("Student 1");
  });

  it("shows only valid cards and keeps the source until the user confirms a repair", () => {
    const storedRound = {
      ...result,
      correctCards: [
        { id: "valid", prompt: "Valid prompt" },
        { id: "bad", prompt: 42 },
      ],
      passedCards: [
        { id: "passed", prompt: "Passed prompt" },
        { id: "bad-passed", prompt: null },
      ],
    };
    const raw = JSON.stringify([storedRound], null, 2);
    localStorage.setItem(ROUND_HISTORY_KEY, raw);
    const history = loadRoundHistory();
    expect(history).toMatchObject({ issue: "damaged", original: raw });
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBe(raw);
    expect(history.rounds).toEqual([
      expect.objectContaining({
        correctCards: [{ id: "valid", prompt: "Valid prompt" }],
        passedCards: [{ id: "passed", prompt: "Passed prompt" }],
      }),
    ]);
    expect(repairRoundHistory(history, raw)).toEqual({ rounds: history.rounds, pending: 0 });
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("\"prompt\":42");
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("\"prompt\":null");
  });

  it("isolates malformed outcomes without overwriting the recovered source", () => {
    const storedRound = {
      ...result,
      outcomes: [
        { card: { id: "valid", prompt: "Valid prompt" }, outcome: "correct" },
        { card: { id: "bad-card", prompt: 42 }, outcome: "correct" },
        { card: { id: "bad-outcome", prompt: "Wrong result" }, outcome: "skip" },
      ],
    };
    const raw = JSON.stringify([storedRound], null, 2);
    localStorage.setItem(ROUND_HISTORY_KEY, raw);
    const history = loadRoundHistory();
    expect(history).toMatchObject({ issue: "damaged", original: raw });
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBe(raw);
    expect(history.rounds).toEqual([
      expect.objectContaining({
        outcomes: [
          { card: { id: "valid", prompt: "Valid prompt" }, outcome: "correct" },
        ],
      }),
    ]);
    expect(repairRoundHistory(history, raw)).toEqual({ rounds: history.rounds, pending: 0 });
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("bad-card");
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("bad-outcome");
  });
  it.each(["answer", "clue", "category", "difficulty"])("salvages a readable prompt when %s is damaged", (field) => {
    const valid = { id: "recoverable", prompt: "Friction" };
    const card = { ...valid, [field]: 42, playerName: "Private" };
    const raw = JSON.stringify([{ ...result, outcomes: [{ outcome: "pass", card }], passedCards: [card] }]);
    localStorage.setItem(ROUND_HISTORY_KEY, raw);
    const next = updateRoundHistory(loadRoundHistory(), { ...result, id: "next" });

    expect(next).toMatchObject({ issue: "damaged", original: raw, pending: 1 });
    expect(next.rounds[1].passedCards).toEqual([valid]);
    expect(next.rounds[1].outcomes).toEqual([{ card: valid, outcome: "pass" }]);
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBe(raw);
    const repaired = repairRoundHistory(next, raw);
    expect(repaired.pending).toBe(0);
    expect(loadRoundHistory()).toEqual(repaired);
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("Private");
  });
});


describe("history export boundaries", () => {
  it.each(["=HYPERLINK(A1)", "+SUM(A1)", "-SUM(A1)", "@SUM(A1)", "\t=SUM(A1)"])("neutralizes untrusted names starting with %j", (value) => {
    const csv = exportHistoryCsv([{ ...result, deckName: value, teamName: value, playerName: value }], { includeNames: true });
    expect(csv.split("\n")[1]).toContain(`'${value}`);
  });

  it("strips team and player identities for arbitrary round names", () => {
    for (let index = 0; index < 40; index += 1) {
      const teamName = `PrivateTeam-🧠-${index}`;
      const playerName = `PrivatePlayer-山-${index}`;
      const round = { ...result, id: `round-${index}`, teamId: `private-id-${index}`, teamName, playerName };
      const { rounds: saved } = updateRoundHistory(loadRoundHistory(), round);
      const serialized = localStorage.getItem("tilted.roundHistory.v1")!;
      expect(serialized).not.toContain(teamName);
      expect(serialized).not.toContain(playerName);
      expect(serialized).not.toContain(round.teamId);
      expect(exportHistoryCsv(saved)).not.toContain(playerName);
      expect(loadRoundHistory().rounds).toEqual(saved);
    }
  });
});

describe("history failures and recovery", () => {
  it("allows only game and card fields in stored records, including nested outcomes", () => {
    const card = { id: "c", prompt: "Triangle", answer: "Three sides", clue: "Polygon",
      category: "Math", difficulty: "easy" as const, roster: ["private-student"] };
    const round = { ...result, teacher: "private-teacher", privateMetadata: { id: "private-id" },
      correctCards: [card], outcomes: [{ card, outcome: "correct" as const, owner: "private-player" }] };
    localStorage.setItem(ROUND_HISTORY_KEY, JSON.stringify([round]));
    const history = loadRoundHistory();
    expect(history.rounds[0].correctCards[0]).toEqual({
      id: "c", prompt: "Triangle", answer: "Three sides", clue: "Polygon", category: "Math", difficulty: "easy",
    });
    expect(JSON.stringify(history)).not.toContain("private");
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("private");
    updateRoundHistory(history, { ...round, id: "second" });
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).not.toContain("private");
  });

  it("keeps failed scores exportable and merges newer saved rounds on retry", () => {
    const storage = { getItem: vi.fn(() => null as string | null), setItem: vi.fn(() => { throw new Error("quota"); }) } as unknown as Storage;
    const first = updateRoundHistory(loadRoundHistory(storage), result, storage);
    const next = updateRoundHistory(first, { ...result, id: "two", teamName: "Secret" }, storage);
    expect(next.rounds.map(({ id }) => id)).toEqual(["two", "round-1"]);
    expect(next.pending).toBe(2);
    expect(JSON.stringify(next)).not.toContain("Secret");
    expect(exportHistoryCsv(next.rounds).split("\n")).toHaveLength(3);
    localStorage.setItem(ROUND_HISTORY_KEY, JSON.stringify([{ ...result, id: "other-tab" }]));
    const saved = updateRoundHistory(next);
    expect(saved.pending).toBe(0);
    expect(loadRoundHistory().rounds.map(({ id }) => id)).toEqual(["two", "round-1", "other-tab"]);
    expect(updateRoundHistory(saved).rounds).toEqual(saved.rounds);
  });

  it.each(["{", "{}", "null"])("preserves unreadable original data %s across new rounds", (raw) => {
    localStorage.setItem(ROUND_HISTORY_KEY, raw);
    const first = updateRoundHistory(loadRoundHistory(), result);
    expect(first.issue).toBe("damaged");
    expect(first.original).toBe(raw);
    expect(first.pending).toBe(1);
    expect(first.rounds).toEqual([result]);
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBe(raw);
  });

  it("never overwrites after a failed read or reports a failed deletion as successful", () => {
    const previous = updateRoundHistory(loadRoundHistory(), result);
    const fail = () => { throw new Error("blocked"); };
    const storage = { getItem: fail, setItem: vi.fn(), removeItem: fail } as unknown as Storage;
    const failed = updateRoundHistory(previous, { ...result, id: "new" }, storage);
    expect(failed.rounds).toHaveLength(2);
    expect(failed.pending).toBe(1);
    expect(failed.issue).toBe("unavailable");
    expect(storage.setItem).not.toHaveBeenCalled();
    const cleared = clearRoundHistory(failed, storage);
    expect(cleared.issue).toBe("clear");
    expect(cleared.rounds).toEqual(failed.rounds);
    expect(clearRoundHistory(cleared).rounds).toEqual([]);
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBeNull();
  });

  it("keeps exactly the newest 100 results and never resurrects earlier cleared scores", () => {
    const rounds = Array.from({ length: 100 }, (_, id) => ({ ...result, id: String(id) }));
    localStorage.setItem(ROUND_HISTORY_KEY, JSON.stringify(rounds));
    const saved = updateRoundHistory(loadRoundHistory(), result);
    expect(saved.rounds).toEqual([result, ...rounds.slice(0, 99)]);
    localStorage.removeItem(ROUND_HISTORY_KEY);
    expect(updateRoundHistory(saved, { ...result, id: "latest" }).rounds.map(({ id }) => id)).toEqual(["latest"]);
  });
});

describe("history recovery", () => {
  it("keeps the exact source if only part of the history can be read", () => {
    const raw = JSON.stringify([null, { ...result, playerName: "Private" }, { id: "partial" }], null, 2);
    localStorage.setItem(ROUND_HISTORY_KEY, raw);
    const loaded = loadRoundHistory();
    expect(loaded.rounds).toEqual([result]);
    expect(loaded.original).toBe(raw);
    expect(loaded.issue).toBe("damaged");
    const next = updateRoundHistory(loaded, { ...result, id: "new", teamId: "Private team" });
    expect(next.rounds.map(({ id }) => id)).toEqual(["new", result.id]);
    expect(next.pending).toBe(1);
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBe(raw);
    expect(JSON.stringify(next.rounds)).not.toContain("Private");
  });

  it("replaces a damaged source only when confirmed, unchanged and writable", () => {
    const raw = JSON.stringify([{ ...result, playerName: "Private" }, null]);
    localStorage.setItem(ROUND_HISTORY_KEY, raw);
    const pending = updateRoundHistory(loadRoundHistory(), { ...result, id: "new" });
    const full = {
      getItem: () => raw,
      setItem: () => { throw new DOMException("Full"); },
    } as unknown as Storage;
    const failed = repairRoundHistory(pending, raw, full);
    expect(failed).toMatchObject({ issue: "repair", pending: 1, original: raw });
    expect(failed.rounds).toEqual(pending.rounds);

    const other = JSON.stringify([null, { ...result, id: "other" }]);
    localStorage.setItem(ROUND_HISTORY_KEY, other);
    const changed = repairRoundHistory(failed, raw);
    expect(changed).toMatchObject({ issue: "changed", pending: 1, original: other });
    expect(localStorage.getItem(ROUND_HISTORY_KEY)).toBe(other);
    const repaired = repairRoundHistory(changed, other);
    expect(repaired.rounds.map(({ id }) => id)).toEqual(["new", "other"]);
    expect(repaired.pending).toBe(0);
    expect(loadRoundHistory()).toEqual(repaired);
  });
});
