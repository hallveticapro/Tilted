import type { Deck } from "../types";
import { importDeck, MAX_IMPORT_BYTES, validateDeck } from "./deckStorage";

export const MAX_SHARE_URL_LENGTH = 64_000;
const MAX_ENCODED_SHARE_LENGTH = MAX_IMPORT_BYTES * 4 + 4;

export type SharedDeckReadResult =
  | { status: "none" }
  | { status: "ok"; deck: Deck }
  | { status: "error"; message: string };

function encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(text: string): string {
  const normalized = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized);
  return new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
}

export function createDeckShareUrl(deck: Deck): string {
  const url = new URL(window.location.href);
  const json = JSON.stringify(validateDeck(deck));
  if (json.length > MAX_IMPORT_BYTES) {
    throw new Error("This deck is too large for a share link. Export a JSON library backup instead.");
  }
  url.hash = `deck=${encode(json)}`;
  const sharedUrl = url.toString();
  if (sharedUrl.length > MAX_SHARE_URL_LENGTH) {
    throw new Error("This deck is too large for a share link. Export it as JSON instead.");
  }
  return sharedUrl;
}

export function readSharedDeckFromLocation(hash = window.location.hash): SharedDeckReadResult {
  if (!hash.startsWith("#deck=")) {
    return { status: "none" };
  }
  const encoded = hash.slice(6);
  if (encoded.length > MAX_ENCODED_SHARE_LENGTH) {
    return { status: "error", message: "That JSON deck is too large to import." };
  }
  let json: string;
  try {
    json = decode(encoded);
  } catch {
    return {
      status: "error",
      message: "That shared deck link could not be read.",
    };
  }
  try {
    return { status: "ok", deck: importDeck(json) };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error
        ? error.message
        : "That shared deck link could not be read.",
    };
  }
}
