import { useState } from "react";
import "../styles/workshop.css";
import { Icon } from "./Icon";
import type { Deck } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";
import { ScreenLayout } from "./ScreenLayout";
import { CardListSection } from "./deck-editor/CardListSection";
import { DeckDetailsPanel } from "./deck-editor/DeckDetailsPanel";
import { DeckSidebar } from "./deck-editor/DeckSidebar";
import { ImportPanels } from "./deck-editor/ImportPanels";
import { RecoveryNotice } from "./deck-editor/RecoveryNotice";
import { useDeckWorkshop } from "./deck-editor/useDeckWorkshop";

interface DeckEditorProps {
  customDecks: Deck[];
  onDecksChange: (decks: Deck[]) => void;
  onBack: () => void;
  initialDeckId?: string;
  onPlay?: (deckId: string) => void;
}

export function DeckEditor({ customDecks, onDecksChange, onBack, initialDeckId, onPlay }: DeckEditorProps) {
  const workshop = useDeckWorkshop({ customDecks, onDecksChange, onBack, initialDeckId, onPlay });
  const pendingDeckDelete = workshop.deckPendingDelete;
  const [confirmation, setConfirmation] = useState<"reload" | "discard" | "backup" | null>(null);

  const saved = !workshop.storageReadable ? "Storage unavailable"
    : workshop.original !== null ? "Check your recovery options"
    : workshop.workingDecks.length === 0 ? "Your decks stay in this browser" : "Saved in this browser";
  const statusLabel = {
    saved,
    pending: "Saving your changes…",
    error: "Changes are waiting to be saved",
    conflict: "Newer changes in another tab",
  }[workshop.saveStatus];

  return (
    <ScreenLayout
      title="Deck Workshop"
      eyebrow="Make review your own"
      actions={
        <button className="button button--ghost" type="button" onClick={workshop.done}>
          Done
        </button>
      }
    >
      <div className="workshop-save">
        <p className={`workshop-save__state workshop-save__state--${workshop.saveStatus}`} role="status">
          <Icon name={workshop.saveStatus === "saved" && workshop.storageReadable && workshop.original === null ? "check" : "cards"} />
          {statusLabel}
        </p>
        {workshop.saveStatus === "pending" && <button className="button button--small button--secondary" type="button" onClick={workshop.flushDecks}>Save Now</button>}
        {onPlay && workshop.selectedDeck && <button className="button button--small button--primary" type="button" onClick={workshop.playDeck}><Icon name="play" />Play Deck</button>}
      </div>
      {workshop.error && <section className="notice notice--warning workshop-error" role="alert">
        <p>{workshop.error}</p>
        {workshop.showInvalidField && <button type="button" className="button button--small button--primary"
          onClick={workshop.showInvalidField}>Go to missing field</button>}
        {(workshop.saveStatus === "error" || workshop.saveStatus === "conflict") && <>
          <p>{workshop.saveStatus === "conflict"
            ? "Your draft is still here. Export it before loading the latest saved decks."
            : "Your changes are still here. Retry saving or export a draft before closing this page."}</p>
          <div className="button-row">{workshop.saveStatus === "conflict"
            ? <button className="button button--small button--secondary" type="button" onClick={() => setConfirmation("reload")}>Load Saved Decks</button>
            : <button className="button button--small button--secondary" type="button" onClick={workshop.flushDecks}>Retry Save</button>}
            <button className="button button--small button--ghost" type="button" onClick={workshop.exportDraft}>Export Draft</button>
            <button className="button button--small button--danger" type="button" onClick={() => setConfirmation("discard")}>Discard Draft</button>
          </div>
        </>}
      </section>}
      <RecoveryNotice backup={workshop.backup} original={workshop.original}
        onDiscardRecovery={() => setConfirmation("backup")} />
      <section className={`editor-layout${workshop.selectedDeck ? "" : " editor-layout--empty"}`}>
        <DeckSidebar
          allCategories={workshop.allCategories}
          workingDecks={workshop.workingDecks}
          selectedDeckId={workshop.selectedDeckId}
          seedCategories={workshop.seedCategories}
          seedCategory={workshop.seedCategory}
          visibleSeedDecks={workshop.visibleSeedDecks}
          onAddDeck={workshop.addDeck}
          onCopyDeck={workshop.addCopy}
          onExportLibrary={workshop.exportLibrary}
          onRestore={workshop.restoreDecks}
          onSelectDeck={workshop.selectDeck}
          onSelectSeedCategory={workshop.setSeedCategory}
        />

        <section className="editor-main">
          {workshop.selectedDeck && (
            <>
              <DeckDetailsPanel
                focus={workshop.focus}
                selectedDeck={workshop.selectedDeck}
                shareMessage={workshop.shareMessage}
                onDeleteDeck={workshop.setDeckPendingDelete}
                onExportCsv={workshop.exportSelectedDeckCsv}
                onExportJson={workshop.exportSelectedDeckJson}
                onShareDeck={workshop.shareDeck}
                onUpdateDeck={workshop.updateSelectedDeck}
              />
              <CardListSection
                bulkCategory={workshop.bulkCategory}
                cardPage={workshop.cardPage}
                deletedCards={workshop.deletedCards}
                focus={workshop.focus}
                onJump={workshop.jumpToCard}
                pageCount={workshop.pageCount}
                selectedCardIds={workshop.selectedCardIds}
                selectedDeck={workshop.selectedDeck}
                visibleCards={workshop.visibleCards}
                onAddCard={workshop.addCard}
                onBulkAssignCategory={workshop.bulkAssignCategory}
                onBulkDelete={workshop.bulkDelete}
                onDeleteCard={workshop.deleteCard}
                onMoveCard={workshop.moveCard}
                onSetBulkCategory={workshop.setBulkCategory}
                onSetCardPage={workshop.setCardPage}
                onToggleSelectedCard={workshop.toggleSelectedCard}
                onUndoDeleteCard={workshop.undoDeleteCard}
                onUpdateCard={workshop.updateCard}
              />
            </>
          )}
          <ImportPanels
            csvImport={workshop.csvImport}
            jsonImport={workshop.jsonImport}
            libraryImport={workshop.libraryImport}
            lineImport={workshop.lineImport}
            selectedDeck={workshop.selectedDeck}
            onCsvImportChange={workshop.setCsvImport}
            onImportCsv={workshop.importCsv}
            onImportJson={workshop.importJson}
            onImportLibrary={workshop.importLibrary}
            onImportLines={workshop.importLines}
            onJsonImportChange={workshop.setJsonImport}
            onLibraryImportChange={workshop.setLibraryImport}
            onLineImportChange={workshop.setLineImport}
          />
        </section>
      </section>
      {confirmation === "discard" && <ConfirmDialog title="Leave without saving?"
        description="This discards only the unsaved changes in this tab. Saved decks will stay in this browser."
        confirmLabel="Discard Draft" destructive
        onConfirm={workshop.discardDraft} onCancel={() => setConfirmation(null)} />}
      {confirmation === "backup" && <ConfirmDialog title="Discard recovery backup?"
        description="Download the recovery backup first if you may need it. This removes the preserved backup from this browser."
        confirmLabel="Discard Backup" destructive
        onConfirm={() => { workshop.discardRecovery(); setConfirmation(null); }}
        onCancel={() => setConfirmation(null)} />}
      {confirmation === "reload" && <ConfirmDialog title="Load saved decks?"
        description="This replaces the unsaved draft in this tab with the latest saved library. Export a draft first if you want to keep these changes."
        confirmLabel="Load Saved Decks" destructive
        onConfirm={() => { workshop.reloadSavedDecks(); setConfirmation(null); }}
        onCancel={() => setConfirmation(null)} />}
      {pendingDeckDelete && (
        <ConfirmDialog
          title={`Delete "${pendingDeckDelete.name}"?`}
          description="This removes the custom deck from this browser."
          confirmLabel="Delete Deck"
          destructive
          onConfirm={() => workshop.deleteDeck(pendingDeckDelete)}
          onCancel={() => workshop.setDeckPendingDelete(null)}
        />
      )}
    </ScreenLayout>
  );
}
