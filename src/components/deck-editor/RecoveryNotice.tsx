import { downloadText } from "../../services/download";

interface RecoveryNoticeProps {
  backup: string | null;
  original: string | null;
  onDiscardRecovery: () => void;
}

export function RecoveryNotice({ backup, original, onDiscardRecovery }: RecoveryNoticeProps) {
  if (backup === null && original === null) return null;
  return (
    <section className="notice notice--warning recovery-notice">
      {original !== null && <p>Some decks could not be read. The original data is still in this browser. Download it before making changes.</p>}
      {backup !== null && backup !== original && <p>A recovery backup is available. Download it before discarding it.</p>}
      <div className="button-row">
        {original !== null && <button className="button button--secondary button--small" type="button"
          onClick={() => downloadText(original, "tilted-original-data.json", "application/json")}>Download Original Data</button>}
        {backup !== null && backup !== original && <>
          <button className="button button--secondary button--small" type="button"
            onClick={() => downloadText(backup, "tilted-custom-decks-recovery.json", "application/json")}>Download Recovery Backup</button>
          <button className="button button--ghost button--small" type="button" onClick={onDiscardRecovery}>Discard Backup</button>
        </>}
      </div>
    </section>
  );
}
