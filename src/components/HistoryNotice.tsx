import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { downloadText } from "../services/download";
import { exportHistoryCsv, type RoundHistory } from "../services/roundHistory";

const messages = {
  unavailable: "This browser won’t let Tilted read round history.",
  damaged: "Saved history is unreadable. The original is still in this browser.",
  changed: "History changed in another tab. Check the latest scores before trying again.",
  repair: "This browser couldn’t save the readable rounds. The original is unchanged.",
  write: "This browser couldn’t save the latest scores.",
  clear: "This browser couldn’t clear history. Your scores are still here.",
  cleanup: "Tilted couldn’t remove extra details from an older history file. It may still contain names.",
};

export function HistoryNotice({ history, onRetry, onRepair }: {
  history: RoundHistory;
  onRetry: () => void;
  onRepair?: (source: string) => void;
}) {
  const [source, setSource] = useState<string>();
  if (!history.issue) return null;
  const original = onRepair ? history.original : undefined;
  const partial = history.issue === "damaged" && history.rounds.length > history.pending;
  return (
    <>
      <section className="notice notice--warning history-notice" role="alert">
        <div>
          <p>{partial ? "Some saved rounds or cards are damaged. We kept the original history in this browser." : messages[history.issue]}</p>
          {history.pending > 0 && <p>
            {history.pending} {history.pending === 1 ? "round is" : "rounds are"} only in this tab. Export before closing it.
          </p>}
          {original !== undefined && <p>Download a copy first if you need it. It may include names.</p>}
        </div>
        {original !== undefined && <button type="button" className="button button--small" onClick={() =>
          downloadText(original, "tilted-history-recovery.txt")}>Download original history</button>}
        {original !== undefined && history.rounds.length > 0 && (
          <button type="button" className="button button--small button--secondary" onClick={() => setSource(original)}>
            Keep readable rounds
          </button>
        )}
        {history.issue !== "clear" && history.issue !== "damaged" && history.issue !== "repair" && (
          <button type="button" className="button button--small" onClick={onRetry}>Try again</button>
        )}
        {!onRepair && history.pending > 0 && (
          <button type="button" className="button button--small button--secondary" onClick={() =>
            downloadText(exportHistoryCsv(history.rounds.slice(0, history.pending)), "tilted-unsaved-scores.csv", "text/csv")}>
            Export unsaved CSV
          </button>
        )}
      </section>
      {source !== undefined && onRepair && (
        <ConfirmDialog title="Replace damaged history?"
          description="Keep the readable rounds and any unsaved scores in this tab. Unreadable entries will be lost."
          confirmLabel="Replace history" destructive onConfirm={() => { setSource(undefined); onRepair(source); }}
          onCancel={() => setSource(undefined)} />
      )}
    </>
  );
}
