import { downloadText } from "../services/download";
import { exportHistoryCsv, type RoundHistory } from "../services/roundHistory";

const messages = {
  unavailable: "This browser won’t let Tilted read round history.",
  damaged: "Saved history is unreadable. The original is still in this browser.",
  write: "This browser couldn’t save the latest scores.",
  clear: "This browser couldn’t clear history. Your scores are still here.",
  cleanup: "Tilted couldn’t remove extra details from an older history file. It may still contain names.",
};

export function HistoryNotice({ history, onRetry, canRecover }: {
  history: RoundHistory;
  onRetry: () => void;
  canRecover?: boolean;
}) {
  if (!history.issue) return null;
  const original = canRecover ? history.original : undefined;
  return (
    <section className="notice notice--warning history-notice" role="alert">
      <div>
        <p>{messages[history.issue]}</p>
        {history.pending > 0 && <p>
          {history.pending} {history.pending === 1 ? "round is" : "rounds are"} only in this tab. Export before closing it.
        </p>}
        {original !== undefined && <p>Save a copy before clearing history. The original may include names.</p>}
      </div>
      {original !== undefined && <button type="button" className="button button--small" onClick={() =>
        downloadText(original, "tilted-history-recovery.txt")}>Download original history</button>}
      {history.issue !== "clear" && history.issue !== "damaged" && (
        <button type="button" className="button button--small" onClick={onRetry}>Try again</button>
      )}
      {!canRecover && history.pending > 0 && (
        <button type="button" className="button button--small button--secondary" onClick={() =>
          downloadText(exportHistoryCsv(history.rounds.slice(0, history.pending)), "tilted-unsaved-scores.csv", "text/csv")}>
          Export unsaved CSV
        </button>
      )}
    </section>
  );
}
