import { escapeCsv } from "./csv";
import type { Card, RoundCardResult, RoundResult } from "../types";
import { getBrowserStorage, readStorageEntry, removeStoredValue, writeStoredValue } from "./safeStorage";

export const ROUND_HISTORY_KEY = "tilted.roundHistory.v1";
const MAX_HISTORY_ITEMS = 100;

function isStoredCard(value: unknown): value is Card {
  if (!value || typeof value !== "object") {
    return false;
  }
  const card = value as Partial<Card>;
  return (
    typeof card.id === "string" &&
    typeof card.prompt === "string" &&
    (card.clue === undefined || typeof card.clue === "string") &&
    (card.answer === undefined || typeof card.answer === "string") &&
    (card.category === undefined || typeof card.category === "string") &&
    (card.difficulty === undefined ||
      card.difficulty === "easy" ||
      card.difficulty === "medium" ||
      card.difficulty === "hard")
  );
}

function historyCard({ id, prompt, answer, clue, category, difficulty }: Card): Card {
  return { id, prompt, answer, clue, category, difficulty };
}

function isStoredOutcome(value: unknown): value is RoundCardResult {
  if (!value || typeof value !== "object") {
    return false;
  }
  const result = value as Partial<RoundCardResult>;
  return (
    (result.outcome === "correct" || result.outcome === "pass") &&
    isStoredCard(result.card)
  );
}

function isRoundResult(value: unknown): value is RoundResult {
  if (!value || typeof value !== "object") {
    return false;
  }
  const result = value as Partial<RoundResult>;
  return (
    typeof result.id === "string" &&
    typeof result.completedAt === "string" &&
    typeof result.deckId === "string" &&
    typeof result.deckName === "string" &&
    Number.isFinite(result.durationSeconds) &&
    (result.gameMode === "quick" || result.gameMode === "teams") &&
    Array.isArray(result.outcomes) &&
    Array.isArray(result.correctCards) &&
    Array.isArray(result.passedCards)
  );
}

function anonymousRound(result: RoundResult): RoundResult {
  const { id, completedAt, deckId, deckName, durationSeconds, gameMode } = result;
  return {
    id, completedAt, deckId, deckName, durationSeconds, gameMode,
    outcomes: result.outcomes.filter(isStoredOutcome).map(({ card, outcome }) => ({ card: historyCard(card), outcome })),
    correctCards: result.correctCards.filter(isStoredCard).map(historyCard),
    passedCards: result.passedCards.filter(isStoredCard).map(historyCard),
  };
}

export interface RoundHistory {
  rounds: RoundResult[];
  pending: number;
  issue?: "damaged" | "unavailable" | "write" | "clear" | "cleanup" | "changed" | "repair";
  original?: string;
}

export function loadRoundHistory(storage?: Storage): RoundHistory {
  const target = getBrowserStorage(storage);
  const entry = readStorageEntry(target, ROUND_HISTORY_KEY);
  if (!entry.ok) return { rounds: [], pending: 0, issue: "unavailable" };
  if (entry.value === null) return { rounds: [], pending: 0 };
  const damaged: RoundHistory = { rounds: [], pending: 0, issue: "damaged", original: entry.value };
  let parsed: unknown;
  try {
    parsed = JSON.parse(entry.value);
  } catch {
    return damaged;
  }
  if (!Array.isArray(parsed)) return damaged;

  const readable = parsed.filter(isRoundResult);
  const rounds = readable.slice(0, MAX_HISTORY_ITEMS).map(anonymousRound);
  if (readable.length !== parsed.length) return { ...damaged, rounds };
  const cleaned = JSON.stringify(rounds);
  if (cleaned !== entry.value && !writeStoredValue(target, ROUND_HISTORY_KEY, cleaned)) {
    return { rounds, pending: 0, issue: "cleanup" };
  }
  return { rounds, pending: 0 };
}

export function refreshRoundHistory(previous: RoundHistory, storage?: Storage): RoundHistory {
  const latest = loadRoundHistory(storage);
  if (latest.issue === "unavailable") return { ...previous, issue: "unavailable" };
  if (!previous.pending) return latest;

  const pending = previous.rounds.slice(0, previous.pending);
  const pendingIds = new Set(pending.map(({ id }) => id));
  return {
    ...latest,
    rounds: [...pending, ...latest.rounds.filter(({ id }) => !pendingIds.has(id))].slice(0, MAX_HISTORY_ITEMS),
    pending: pending.length,
    issue: latest.issue ?? "write",
  };
}

export function updateRoundHistory(previous: RoundHistory, result?: RoundResult, storage?: Storage): RoundHistory {
  const latest = refreshRoundHistory(previous, storage);
  if (!result && !latest.pending) return latest;
  const rounds = result ? [anonymousRound(result), ...latest.rounds].slice(0, MAX_HISTORY_ITEMS) : latest.rounds;
  const pending = Math.min(MAX_HISTORY_ITEMS, latest.pending + Number(Boolean(result)));
  if (latest.issue === "unavailable" || latest.issue === "damaged") return { ...latest, rounds, pending };
  if (!writeStoredValue(getBrowserStorage(storage), ROUND_HISTORY_KEY, JSON.stringify(rounds))) {
    return { rounds, pending, issue: "write" };
  }
  return { rounds, pending: 0 };
}

export function repairRoundHistory(previous: RoundHistory, original: string, storage?: Storage): RoundHistory {
  const latest = refreshRoundHistory(previous, storage);
  if (latest.issue === "unavailable") return latest;
  if (latest.original !== original) return { ...latest, issue: "changed" };
  if (!latest.rounds.length) return latest;
  return writeStoredValue(getBrowserStorage(storage), ROUND_HISTORY_KEY, JSON.stringify(latest.rounds))
    ? { rounds: latest.rounds, pending: 0 }
    : { ...latest, issue: "repair" };
}

export function clearRoundHistory(previous: RoundHistory, storage?: Storage): RoundHistory {
  return removeStoredValue(getBrowserStorage(storage), ROUND_HISTORY_KEY)
    ? { rounds: [], pending: 0 }
    : { ...previous, issue: "clear" };
}

export function exportHistoryCsv(
  history: RoundResult[],
  { includeNames = false }: { includeNames?: boolean } = {},
): string {
  const columns = includeNames
    ? ["completed_at", "mode", "team", "player", "deck", "duration_seconds", "correct", "passed"]
    : ["completed_at", "mode", "deck", "duration_seconds", "correct", "passed"];
  return [
    columns,
    ...history.map((result) =>
      includeNames
        ? [
            result.completedAt,
            result.gameMode,
            result.teamName ?? "",
            result.playerName ?? "",
            result.deckName,
            result.durationSeconds,
            result.correctCards.length,
            result.passedCards.length,
          ]
        : [
            result.completedAt,
            result.gameMode,
            result.deckName,
            result.durationSeconds,
            result.correctCards.length,
            result.passedCards.length,
          ],
    ),
  ]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\n");
}

export function getBestScore(history: RoundResult[], deckId: string): number {
  return history.reduce(
    (best, result) =>
      result.deckId === deckId ? Math.max(best, result.correctCards.length) : best,
    0,
  );
}
