import { useRef, useState } from "react";
import { importDeckBackup, MAX_LIBRARY_IMPORT_BYTES } from "../../services/deckStorage";
import type { Deck } from "../../types";
import { ConfirmDialog } from "../ConfirmDialog";

export function BackupFile({ onRestore }: { onRestore: (decks: Deck[]) => boolean }) {
  const picker = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  const [preview, setPreview] = useState<Deck[]>([]);

  const readFile = async (file: File) => {
    setProblem("");
    setReading(true);
    try {
      if (file.size > MAX_LIBRARY_IMPORT_BYTES) throw new Error("Choose a JSON backup of 16 MB or less.");
      const decks = importDeckBackup(await file.text());
      if (!decks.length) throw new Error("This backup contains no decks.");
      setPreview(decks);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "This file could not be read.");
    } finally {
      setReading(false);
    }
  };

  return (
    <>
      <input type="file" accept=".json,application/json" ref={picker} hidden aria-label="Choose a deck or library file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void readFile(file);
        }} />
      <button type="button" className="button button--small button--secondary" disabled={reading}
        onClick={() => picker.current?.click()}>{reading ? "Reading…" : "Open JSON File"}</button>
      {problem && <p className="notice notice--warning" role="alert">{problem}</p>}
      {preview.length > 0 && <ConfirmDialog
        title={preview.length === 1 ? `Add “${preview[0].name}”?` : `Add ${preview.length} decks?`}
        description="This imports a copy of each deck. Your existing decks will stay as they are."
        confirmLabel={preview.length === 1 ? "Import Deck" : "Import Decks"}
        onCancel={() => setPreview([])}
        onConfirm={() => { onRestore(preview); setPreview([]); }} />}
    </>
  );
}
