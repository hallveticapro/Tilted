import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_IMPORT_BYTES } from "./deckStorage";
import { createDeckShareUrl, MAX_SHARE_URL_LENGTH, readSharedDeckFromLocation } from "./deckSharing";
import type { Deck } from "../types";

function encode(text: string): string {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("deckSharing", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("reads a valid shared deck result", () => {
    const deck: Deck = {
      id: "deck-a",
      name: "Shared Review",
      cards: [{ id: "card-a", prompt: "Prompt" }],
    };
    window.history.replaceState(null, "", createDeckShareUrl(deck));

    expect(readSharedDeckFromLocation()).toEqual({
      status: "ok",
      deck: expect.objectContaining({ name: "Shared Review Imported" }),
    });
  });

  it("returns a readable error for malformed shared links", () => {
    window.history.replaceState(null, "", "/#deck=%");

    expect(readSharedDeckFromLocation()).toEqual({
      status: "error",
      message: "That shared deck link could not be read.",
    });
  });

  it("surfaces the size-limit error for oversized shared links", () => {
    expect(readSharedDeckFromLocation(`#deck=${encode("x".repeat(MAX_IMPORT_BYTES + 1))}`)).toEqual({
      status: "error",
      message: "That JSON deck is too large to import.",
    });
  });
});

describe("share boundaries", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("round trips Unicode in a compact payload", () => {
    const deck: Deck = { id: "unicode", name: "日本語 🧠", cards: [{ id: "card", prompt: "안녕하세요", clue: "Crème brûlée" }] };
    const url = createDeckShareUrl(deck);
    window.history.replaceState(null, "", url);

    expect(readSharedDeckFromLocation()).toMatchObject({ status: "ok", deck: { name: "日本語 🧠 Imported", cards: [{ prompt: "안녕하세요", clue: "Crème brûlée" }] } });
    expect(atob(new URL(url).hash.slice(6).replace(/-/g, "+").replace(/_/g, "/"))).not.toContain("\n");
  });

  it("accepts existing Unicode links within the decoded character limit", () => {
    const card = { prompt: "山".repeat(200), answer: "海".repeat(500), clue: "風".repeat(500) };
    const cards = Array.from({ length: 300 }, (_, index) => ({ ...card, id: `card-${index}` }));
    const bytes = new TextEncoder().encode(JSON.stringify({ name: "Unicode legacy", cards }));
    const binary = Array.from(bytes, (value) => String.fromCharCode(value)).join("");
    const result = readSharedDeckFromLocation(`#deck=${encode(binary)}`);
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.deck.cards).toHaveLength(cards.length);
      expect(result.deck.cards.map(({ prompt, answer, clue }) => ({ prompt, answer, clue })))
        .toEqual(cards.map(() => card));
    }
  });

  it("rejects encoded payloads before decoding when over the import boundary", () => {
    const decode = vi.spyOn(globalThis, "atob");

    expect(readSharedDeckFromLocation(`#deck=${"A".repeat(MAX_IMPORT_BYTES * 4 + 5)}`)).toEqual({ status: "error", message: "That JSON deck is too large to import." });
    expect(decode).not.toHaveBeenCalled();
  });

  it("rejects impractically long new share URLs and accepts previous links", () => {
    const deck: Deck = { id: "large", name: "Legacy shared deck", cards: Array.from({ length: 200 }, (_, index) => ({ id: `card-${index}`, prompt: `${index} ${"x".repeat(230)}` })) };
    expect(() => createDeckShareUrl(deck)).toThrow("Export it as JSON");
    const previousUrl = `/#deck=${encode(JSON.stringify(deck, null, 2))}`;
    expect(previousUrl.length).toBeGreaterThan(MAX_SHARE_URL_LENGTH);
    const result = readSharedDeckFromLocation(previousUrl.slice(1));
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.deck.cards.map(({ prompt }) => prompt)).toEqual(deck.cards.map(({ prompt }) => prompt));
    }
  });
});
