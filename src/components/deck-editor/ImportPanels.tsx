import type { Deck } from "../../types";

interface ImportPanelsProps {
  csvImport: string;
  jsonImport: string;
  libraryImport: string;
  lineImport: string;
  selectedDeck: Deck | undefined;
  onCsvImportChange: (value: string) => void;
  onImportCsv: () => void;
  onImportJson: () => void;
  onImportLibrary: () => void;
  onImportLines: () => void;
  onJsonImportChange: (value: string) => void;
  onLibraryImportChange: (value: string) => void;
  onLineImportChange: (value: string) => void;
}

export function ImportPanels({
  csvImport, jsonImport, libraryImport, lineImport, selectedDeck, onCsvImportChange,
  onImportCsv, onImportJson, onImportLibrary, onImportLines, onJsonImportChange,
  onLibraryImportChange, onLineImportChange,
}: ImportPanelsProps) {
  return (
    <section className="workshop-imports" aria-label="Import cards and decks">
      <h2>Add something new</h2>
      {selectedDeck && <>
        <details className="panel import-panel">
          <summary>Paste Cards<small>Add prompts to this deck, one per line.</small></summary>
          <div className="import-panel__body">
            <label><span className="field-label">Prompts, one per line</span>
              <textarea value={lineImport} maxLength={500_000} placeholder={"Mount Fuji\nGreat Barrier Reef\nThe Grand Canyon"}
                onChange={(event) => onLineImportChange(event.target.value)} /></label>
            <p className="muted">Duplicate prompts are skipped. Each deck can hold up to 500 cards.</p>
            <button className="button button--secondary" type="button" onClick={onImportLines}>Add Pasted Cards</button>
          </div>
        </details>
        <details className="panel import-panel">
          <summary>Paste Card CSV<small>Bring prompts, clues, categories, and difficulty from a spreadsheet.</small></summary>
          <div className="import-panel__body">
            <p className="muted">Use the column order <code>prompt,hint,category,difficulty,clue</code>. A header row is optional.</p>
            <label><span className="field-label">Card CSV</span>
              <textarea value={csvImport} maxLength={500_000} spellCheck={false}
                onChange={(event) => onCsvImportChange(event.target.value)} /></label>
            <button className="button button--secondary" type="button" onClick={onImportCsv}>Add CSV Cards</button>
          </div>
        </details>
      </>}
      <details className="panel import-panel" open={!selectedDeck}>
        <summary>Import Deck JSON<small>Create an editable copy of an exported deck.</small></summary>
        <div className="import-panel__body">
          <label><span className="field-label">Deck JSON</span>
            <textarea value={jsonImport} maxLength={500_000} spellCheck={false}
              onChange={(event) => onJsonImportChange(event.target.value)} /></label>
          <button className="button button--secondary" type="button" onClick={onImportJson}>Import JSON</button>
        </div>
      </details>
      <details className="panel import-panel">
        <summary>Restore Deck Library<small>Add a whole-library JSON backup alongside your existing decks.</small></summary>
        <div className="import-panel__body">
          <label><span className="field-label">Deck library JSON backup</span>
            <textarea value={libraryImport} maxLength={16 * 1024 * 1024} spellCheck={false}
              onChange={(event) => onLibraryImportChange(event.target.value)} /></label>
          <p className="muted">Your existing decks are kept. Restored decks receive new IDs.</p>
          <button className="button button--secondary" type="button" onClick={onImportLibrary}>Import Library Backup</button>
        </div>
      </details>
    </section>
  );
}
