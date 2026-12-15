import { useId, useState } from "react";
import { MAX_IMPORT_BYTES, MAX_LIBRARY_IMPORT_BYTES } from "../../services/deckStorage";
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

function PasteArea({ label, value, onChange, placeholder, library = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  library?: boolean;
}) {
  const id = useId();
  const [overflow, setOverflow] = useState(false);
  const limit = library ? MAX_LIBRARY_IMPORT_BYTES : MAX_IMPORT_BYTES;
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <textarea id={id} value={value} placeholder={placeholder} spellCheck={Boolean(placeholder)} maxLength={limit}
        onPaste={(event) => {
          const { selectionEnd, selectionStart } = event.currentTarget;
          const pasted = event.clipboardData.getData("text/plain");
          if (value.length + pasted.length - (selectionEnd - selectionStart) > limit) {
            event.preventDefault();
            setOverflow(true);
          }
        }}
        onChange={(event) => { setOverflow(false); onChange(event.target.value); }} />
      {overflow && <span role="alert" className="workshop-field-error">
        Nothing pasted. Split the text into smaller parts or use Open JSON File for a deck backup.
      </span>}
    </div>
  );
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
            <PasteArea label="Prompts, one per line" value={lineImport} placeholder={"Mount Fuji\nGreat Barrier Reef\nThe Grand Canyon"} onChange={onLineImportChange} />
            <p className="muted">Duplicate prompts are skipped. Each deck can hold up to 500 cards.</p>
            <button className="button button--secondary" type="button" onClick={onImportLines}>Add Pasted Cards</button>
          </div>
        </details>
        <details className="panel import-panel">
          <summary>Paste Card CSV<small>Bring prompts, clues, categories, and difficulty from a spreadsheet.</small></summary>
          <div className="import-panel__body">
            <p className="muted">Use the column order <code>prompt,hint,category,difficulty,clue</code>. A header row is optional.</p>
            <PasteArea label="Card CSV" value={csvImport} onChange={onCsvImportChange} />
            <button className="button button--secondary" type="button" onClick={onImportCsv}>Add CSV Cards</button>
          </div>
        </details>
      </>}
      <details className="panel import-panel" open={!selectedDeck}>
        <summary>Import Deck JSON<small>Create an editable copy of an exported deck.</small></summary>
        <div className="import-panel__body">
          <PasteArea label="Deck JSON" value={jsonImport} onChange={onJsonImportChange} />
          <button className="button button--secondary" type="button" onClick={onImportJson}>Import JSON</button>
        </div>
      </details>
      <details className="panel import-panel">
        <summary>Restore Deck Library<small>Add a whole-library JSON backup alongside your existing decks.</small></summary>
        <div className="import-panel__body">
          <PasteArea label="Deck library JSON backup" value={libraryImport} onChange={onLibraryImportChange} library />
          <p className="muted">Your existing decks are kept. Restored decks receive new IDs.</p>
          <button className="button button--secondary" type="button" onClick={onImportLibrary}>Import Library Backup</button>
        </div>
      </details>
    </section>
  );
}
