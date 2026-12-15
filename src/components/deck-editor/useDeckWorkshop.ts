import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { builtInDecks } from "../../data/builtInDecks";
import {
  cardsFromCsv,
  cardsFromLines,
  DeckStorageConflict,
  copyDeck,
  createDeck,
  exportDeck,
  exportDeckCsv,
  exportDeckLibrary,
  openDeckStorage,
  MAX_CARDS_PER_DECK,
  MAX_CUSTOM_DECKS,
  importDeck,
  importDeckLibrary,
} from "../../services/deckStorage";
import { createDeckShareUrl } from "../../services/deckSharing";
import { downloadText } from "../../services/download";
import type { Card, Deck } from "../../types";
import { createId } from "../../utils/id";

const ALL_CATEGORIES = "All";
export const CARD_PAGE_SIZE = 30;

export type WorkshopFocus = { cardId: string } | { deckName: true };

export interface DeletedCardBatch {
  deckId: string;
  cards: Array<{
    card: Card;
    index: number;
  }>;
}

interface UseDeckWorkshopOptions {
  customDecks: Deck[];
  onDecksChange: (decks: Deck[]) => void;
  onBack: () => void;
  initialDeckId?: string;
  onPlay?: (deckId: string) => void;
}

function deckFileBaseName(deck: Deck): string {
  return deck.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "tilted-deck";
}

function downloadJson(deck: Deck): void {
  downloadText(exportDeck(deck), `${deckFileBaseName(deck)}.json`, "application/json");
}

export function useDeckWorkshop({ customDecks, onDecksChange, onBack, initialDeckId, onPlay }: UseDeckWorkshopOptions) {
  const [storage, setStorage] = useState(() => openDeckStorage());
  const [workingDecks, setWorkingDecks] = useState(storage.initialDecks ?? customDecks);
  const [selectedDeckId, setSelectedDeckId] = useState(() => workingDecks.find(({ id }) => id === initialDeckId)?.id ?? workingDecks[0]?.id ?? "");
  const workingDecksRef = useRef(workingDecks);
  const selectedDeckIdRef = useRef(selectedDeckId);
  const [backup, setBackup] = useState(storage.backup);
  const [saveStatus, setSaveStatus] = useState<"saved" | "pending" | "error" | "conflict">("saved");
  const [focus, setFocus] = useState<WorkshopFocus | null>(null);
  const [lineImport, setLineImport] = useState("");
  const [jsonImport, setJsonImport] = useState("");
  const [csvImport, setCsvImport] = useState("");
  const [libraryImport, setLibraryImport] = useState("");
  const [bulkCategory, setBulkCategory] = useState("");
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [cardPage, setCardPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [deckPendingDelete, setDeckPendingDelete] = useState<Deck | null>(null);
  const [deletedCards, setDeletedCards] = useState<DeletedCardBatch | null>(null);
  const persistTimeoutRef = useRef<number | null>(null);
  const pendingDecksRef = useRef<Deck[] | null>(null);
  const starterCategories = useMemo(
    () =>
      Array.from(
        new Set(
          builtInDecks
            .map((deck) => deck.category)
            .filter((category): category is string => Boolean(category)),
        ),
      ),
    [],
  );
  const [starterCategory, setStarterCategory] = useState(
    () => starterCategories[0] ?? ALL_CATEGORIES,
  );
  const visibleStarterDecks = useMemo(() =>
    starterCategory === ALL_CATEGORIES
      ? builtInDecks
      : builtInDecks.filter((deck) => deck.category === starterCategory),
    [starterCategory],
  );
  const selectedDeck = useMemo(
    () => workingDecks.find((deck) => deck.id === selectedDeckId),
    [selectedDeckId, workingDecks],
  );
  const pageCount = Math.max(1, Math.ceil((selectedDeck?.cards.length ?? 0) / CARD_PAGE_SIZE));
  const currentPage = Math.min(cardPage, pageCount - 1);
  const visibleCards =
    selectedDeck?.cards.slice(currentPage * CARD_PAGE_SIZE, (currentPage + 1) * CARD_PAGE_SIZE) ?? [];

  const clearPersistTimeout = useCallback(() => {
    if (persistTimeoutRef.current !== null) {
      window.clearTimeout(persistTimeoutRef.current);
      persistTimeoutRef.current = null;
    }
  }, []);

  const persistDecks = useCallback((decks: Deck[]): boolean => {
    try {
      const saved = storage.save(decks);
      setBackup(storage.backup);
      onDecksChange(saved);
      if (pendingDecksRef.current === decks) {
        pendingDecksRef.current = null;
        setSaveStatus("saved");
        setError(null);
      }
      return true;
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "This deck could not be saved.");
      setSaveStatus(nextError instanceof DeckStorageConflict ? "conflict" : "error");
      return false;
    }
  }, [onDecksChange, storage]);

  const commitDecks = useCallback((decks: Deck[], deferred = false): boolean => {
    clearPersistTimeout();
    workingDecksRef.current = decks;
    pendingDecksRef.current = decks;
    setWorkingDecks(decks);
    const selected = decks.find(({ id }) => id === selectedDeckIdRef.current);
    setCardPage((current) => Math.min(current, Math.max(0, Math.ceil((selected?.cards.length ?? 0) / CARD_PAGE_SIZE) - 1)));
    setSaveStatus("pending");
    if (deferred) {
      persistTimeoutRef.current = window.setTimeout(() => {
        persistTimeoutRef.current = null;
        persistDecks(decks);
      }, 350);
      return true;
    }
    return persistDecks(decks);
  }, [clearPersistTimeout, persistDecks]);

  const flushDecks = useCallback((): boolean => {
    clearPersistTimeout();
    return pendingDecksRef.current ? persistDecks(pendingDecksRef.current) : true;
  }, [clearPersistTimeout, persistDecks]);

  useEffect(() => {
    const savePending = () => {
      if (pendingDecksRef.current) {
        flushDecks();
      }
    };
    const saveWhenHidden = () => {
      if (document.hidden) {
        savePending();
      }
    };
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      if (pendingDecksRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("pagehide", savePending);
    document.addEventListener("visibilitychange", saveWhenHidden);
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => {
      window.removeEventListener("pagehide", savePending);
      document.removeEventListener("visibilitychange", saveWhenHidden);
      window.removeEventListener("beforeunload", warnBeforeLeaving);
      clearPersistTimeout();
      if (pendingDecksRef.current) {
        try {
          storage.save(pendingDecksRef.current);
        } catch {
          return;
        }
      }
    };
  }, [clearPersistTimeout, flushDecks, storage]);

  const updateSelectedDeck = useCallback((partial: Partial<Deck>, deferred = false) => {
    const decks = workingDecksRef.current;
    const selectedId = selectedDeckIdRef.current;
    if (!decks.some(({ id }) => id === selectedId)) {
      return;
    }
    return commitDecks(decks.map((deck) =>
      deck.id === selectedId ? { ...deck, ...partial } : deck,
    ), deferred);
  }, [commitDecks]);

  const selectDeck = (deckId: string) => {
    selectedDeckIdRef.current = deckId;
    setSelectedDeckId(deckId);
    setShareMessage(null);
    setFocus(null);
    setDeletedCards(null);
    setSelectedCardIds([]);
    setCardPage(0);
  };

  const jumpToCard = (index: number, deck = selectedDeck) => {
    if (!deck?.cards[index]) return;
    setCardPage(Math.floor(index / CARD_PAGE_SIZE));
    setFocus({ cardId: deck.cards[index].id });
  };

  const invalidDeck = saveStatus === "error"
    ? workingDecks.find((deck) => !deck.name.trim() || deck.cards.some((card) => !card.prompt.trim()))
    : undefined;

  const showInvalidField = invalidDeck && (() => {
    if (invalidDeck.id !== selectedDeckId) selectDeck(invalidDeck.id);
    if (!invalidDeck.name.trim()) setFocus({ deckName: true });
    else jumpToCard(invalidDeck.cards.findIndex((card) => !card.prompt.trim()), invalidDeck);
  });

  const reloadSavedDecks = () => {
    clearPersistTimeout();
    const latest = openDeckStorage();
    const decks = latest.initialDecks ?? [];
    if (!latest.available) {
      setError("Your decks could not be read. Your draft is still here.");
      return;
    }
    setStorage(latest);
    setBackup(latest.backup);
    workingDecksRef.current = decks;
    onDecksChange(decks);
    pendingDecksRef.current = null;
    setWorkingDecks(decks);
    selectDeck(decks.some(({ id }) => id === selectedDeckId) ? selectedDeckId : decks[0]?.id ?? "");
    setSaveStatus("saved");
    setError(null);
  };

  const canAddDeck = () => {
    if (workingDecksRef.current.length >= MAX_CUSTOM_DECKS) {
      setError(`You can store up to ${MAX_CUSTOM_DECKS} custom decks in this browser.`);
      return false;
    }
    return true;
  };

  const addDeck = () => {
    if (!canAddDeck()) return;
    const deck = createDeck();
    commitDecks([...workingDecks, deck]);
    selectDeck(deck.id);
  };

  const addCopy = (deck: Deck) => {
    if (!canAddDeck()) return;
    const copied = copyDeck(deck);
    commitDecks([...workingDecks, copied]);
    selectDeck(copied.id);
  };

  const deleteDeck = (deck: Deck) => {
    if (!selectedDeck || deck.id !== selectedDeck.id) {
      return;
    }
    const remaining = workingDecks.filter((candidate) => candidate.id !== selectedDeck.id);
    setDeckPendingDelete(null);
    commitDecks(remaining);
    selectDeck(remaining[0]?.id ?? "");
  };

  const updateCard = useCallback((cardId: string, partial: Partial<Card>, deferred = true) => {
    const deck = workingDecksRef.current.find(({ id }) => id === selectedDeckIdRef.current);
    if (!deck) return;
    updateSelectedDeck({
      cards: deck.cards.map((card) => (card.id === cardId ? { ...card, ...partial } : card)),
    }, deferred);
  }, [updateSelectedDeck]);

  const moveCard = useCallback((cardId: string, direction: -1 | 1) => {
    const deck = workingDecksRef.current.find(({ id }) => id === selectedDeckIdRef.current);
    if (!deck) return;
    const index = deck.cards.findIndex((card) => card.id === cardId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= deck.cards.length) return;
    const cards = [...deck.cards];
    [cards[index], cards[nextIndex]] = [cards[nextIndex], cards[index]];
    updateSelectedDeck({ cards });
    setCardPage(Math.floor(nextIndex / CARD_PAGE_SIZE));
    setFocus({ cardId });
  }, [updateSelectedDeck]);

  const toggleSelectedCard = useCallback((cardId: string) =>
    setSelectedCardIds((current) =>
      current.includes(cardId) ? current.filter((id) => id !== cardId) : [...current, cardId],
    ), []);

  const bulkDelete = () => {
    if (!selectedDeck || selectedCardIds.length === 0) {
      return;
    }
    const selectedIds = new Set(selectedCardIds);
    const deleted = selectedDeck.cards
      .map((card, index) => ({ card, index }))
      .filter(({ card }) => selectedIds.has(card.id));
    const cards = selectedDeck.cards.filter((card) => !selectedIds.has(card.id));
    if (cards.length === 0) {
      setError("Keep at least one card in the deck.");
      return;
    }
    setDeletedCards({ deckId: selectedDeck.id, cards: deleted });
    updateSelectedDeck({ cards });
    setSelectedCardIds([]);
  };

  const bulkAssignCategory = () => {
    if (!selectedDeck || selectedCardIds.length === 0) {
      return;
    }
    updateSelectedDeck({
      cards: selectedDeck.cards.map((card) =>
        selectedCardIds.includes(card.id) ? { ...card, category: bulkCategory } : card,
      ),
    });
    setSelectedCardIds([]);
    setBulkCategory("");
  };

  const deleteCard = useCallback((cardId: string) => {
    const deck = workingDecksRef.current.find(({ id }) => id === selectedDeckIdRef.current);
    if (!deck || deck.cards.length === 1) {
      setError("A deck needs at least one card.");
      return;
    }
    const index = deck.cards.findIndex((card) => card.id === cardId);
    const card = deck.cards[index];
    if (!card) return;
    setDeletedCards({ deckId: deck.id, cards: [{ card, index }] });
    updateSelectedDeck({ cards: deck.cards.filter((candidate) => candidate.id !== cardId) });
    setSelectedCardIds((current) => current.filter((id) => id !== cardId));
  }, [updateSelectedDeck]);

  const undoDeleteCard = () => {
    if (!deletedCards) {
      return;
    }
    const sourceDeck = workingDecks.find((deck) => deck.id === deletedCards.deckId);
    if (!sourceDeck || sourceDeck.id !== selectedDeckId) {
      setDeletedCards(null);
      return;
    }
    if (sourceDeck.cards.length + deletedCards.cards.length > MAX_CARDS_PER_DECK) {
      setError(`Make room for the deleted cards before undoing. A deck can include up to ${MAX_CARDS_PER_DECK} cards.`);
      return;
    }
    const cards = [...sourceDeck.cards];
    [...deletedCards.cards]
      .sort((left, right) => left.index - right.index)
      .forEach(({ card, index }) => {
        cards.splice(Math.min(index, cards.length), 0, card);
      });
    commitDecks(workingDecks.map((deck) => (deck.id === sourceDeck.id ? { ...deck, cards } : deck)));
    setCardPage(Math.floor(deletedCards.cards[0].index / CARD_PAGE_SIZE));
    setFocus({ cardId: deletedCards.cards[0].card.id });
    setDeletedCards(null);
  };

  const addCard = () => {
    if (!selectedDeck) return;
    if (selectedDeck.cards.length >= MAX_CARDS_PER_DECK) {
      setError(`A deck can include up to ${MAX_CARDS_PER_DECK} cards.`);
      return;
    }
    const card = { id: createId("card"), prompt: "New card" };
    updateSelectedDeck({ cards: [...selectedDeck.cards, card] });
    setCardPage(Math.floor(selectedDeck.cards.length / CARD_PAGE_SIZE));
    setFocus({ cardId: card.id });
  };

  const appendUniqueCards = (cards: Card[]) => {
    if (!selectedDeck) {
      return 0;
    }
    const prompts = new Set(
      selectedDeck.cards.map(({ prompt }) => prompt.trim().toLocaleLowerCase()),
    );
    const uniqueCards = cards.filter(({ prompt }) => {
      const key = prompt.trim().toLocaleLowerCase();
      if (prompts.has(key)) {
        return false;
      }
      prompts.add(key);
      return true;
    });
    if (selectedDeck.cards.length + uniqueCards.length > MAX_CARDS_PER_DECK) {
      const remaining = MAX_CARDS_PER_DECK - selectedDeck.cards.length;
      throw new Error(`This deck has room for ${remaining} more ${remaining === 1 ? "card" : "cards"}. Split the list before importing.`);
    }
    if (uniqueCards.length > 0) {
      const saved = updateSelectedDeck({ cards: [...selectedDeck.cards, ...uniqueCards] });
      if (!saved) return null;
    }
    return uniqueCards.length;
  };

  const importLines = () => {
    try {
      const cards = cardsFromLines(lineImport);
      if (!selectedDeck || cards.length === 0) {
        setError("Paste at least one non-empty line.");
        return;
      }
      const addedCardCount = appendUniqueCards(cards);
      if (addedCardCount === null) return;
      setLineImport("");
      if (addedCardCount < cards.length) {
        setError("Skipped duplicate prompts that were already in this deck.");
      }
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Those cards could not be imported.");
    }
  };

  const importCsv = () => {
    try {
      const cards = cardsFromCsv(csvImport);
      if (!selectedDeck || cards.length === 0) {
        setError("Paste at least one CSV card.");
        return;
      }
      const addedCardCount = appendUniqueCards(cards);
      if (addedCardCount === null) return;
      setCsvImport("");
      if (addedCardCount < cards.length) {
        setError("Skipped duplicate prompts that were already in this deck.");
      }
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "That CSV could not be imported.");
    }
  };

  const restoreDecks = (decks: Deck[]) => {
    if (decks.length === 0) {
      setError("This backup contains no decks.");
      return false;
    }
    if (workingDecks.length + decks.length > MAX_CUSTOM_DECKS) {
      setError(`You can store up to ${MAX_CUSTOM_DECKS} custom decks in this browser.`);
      return false;
    }
    const saved = commitDecks([...workingDecks, ...decks]);
    selectDeck(decks[0].id);
    return saved;
  };

  const importLibrary = () => {
    try {
      if (restoreDecks(importDeckLibrary(libraryImport))) setLibraryImport("");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "That deck library could not be imported.");
    }
  };

  const shareDeck = async () => {
    if (!selectedDeck) {
      return;
    }
    let url: string;
    try {
      url = createDeckShareUrl(selectedDeck);
    } catch (error) {
      setShareMessage(error instanceof Error ? error.message : "This deck could not be shared.");
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: `${selectedDeck.name} - Tilted`, url });
        setShareMessage("Share sheet opened.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          setShareMessage(null);
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareMessage("Share URL copied.");
    } catch {
      setShareMessage(url);
    }
  };

  const importJson = () => {
    try {
      if (!canAddDeck()) return;
      const deck = importDeck(jsonImport);
      const saved = commitDecks([...workingDecks, deck]);
      selectDeck(deck.id);
      if (saved) setJsonImport("");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "That deck could not be imported.");
    }
  };

  const discardRecovery = () => {
    if (!storage.discardBackup()) {
      setError("The backup could not be removed. Reopen the workshop to check for a newer copy.");
      return;
    }
    setBackup(null);
  };

  const discardDraft = () => {
    clearPersistTimeout();
    pendingDecksRef.current = null;
    onBack();
  };

  const done = () => {
    if (flushDecks()) {
      onBack();
    }
  };

  const playDeck = () => {
    if (selectedDeck && flushDecks()) {
      onPlay?.(selectedDeck.id);
    }
  };

  const exportDraft = () =>
    downloadText(JSON.stringify(workingDecks, null, 2), "tilted-deck-draft.json", "application/json");

  const exportLibrary = () => {
    try {
      downloadText(exportDeckLibrary(workingDecks), "tilted-deck-library.json", "application/json");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "The library could not be exported.");
    }
  };

  const exportSelectedDeckJson = () => {
    if (selectedDeck) {
      downloadJson(selectedDeck);
    }
  };

  const exportSelectedDeckCsv = () => {
    if (selectedDeck) {
      downloadText(exportDeckCsv(selectedDeck), `${deckFileBaseName(selectedDeck)}.csv`, "text/csv");
    }
  };

  return {
    allCategories: ALL_CATEGORIES,
    bulkAssignCategory,
    bulkCategory,
    bulkDelete,
    cardPage: currentPage,
    csvImport,
    deckPendingDelete,
    deleteCard,
    deleteDeck,
    deletedCards: deletedCards?.deckId === selectedDeckId ? deletedCards : null,
    discardRecovery,
    done,
    discardDraft,
    error,
    exportLibrary,
    exportDraft,
    flushDecks,
    focus,
    jumpToCard,
    showInvalidField,
    playDeck,
    saveStatus,
    reloadSavedDecks,
    exportSelectedDeckCsv,
    exportSelectedDeckJson,
    backup,
    original: storage.original,
    storageReadable: storage.available,
    restoreDecks,
    importCsv,
    importJson,
    importLibrary,
    importLines,
    jsonImport,
    libraryImport,
    lineImport,
    moveCard,
    pageCount,
    selectDeck,
    selectedCardIds,
    selectedDeck,
    selectedDeckId,
    setBulkCategory,
    setCardPage,
    setCsvImport,
    setDeckPendingDelete,
    setJsonImport,
    setLibraryImport,
    setLineImport,
    shareDeck,
    shareMessage,
    seedCategories: starterCategories,
    seedCategory: starterCategory,
    setSeedCategory: setStarterCategory,
    toggleSelectedCard,
    undoDeleteCard,
    updateCard,
    updateSelectedDeck,
    visibleCards,
    visibleSeedDecks: visibleStarterDecks,
    workingDecks,
    addCard,
    addCopy,
    addDeck,
  };
}
