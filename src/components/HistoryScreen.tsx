import { useState, type ReactNode } from "react";
import type { Deck, RoundResult } from "../types";
import { downloadText } from "../services/download";
import { originalDeckId } from "../services/practice";
import { exportHistoryCsv } from "../services/roundHistory";
import { ConfirmDialog } from "./ConfirmDialog";
import { ScreenLayout } from "./ScreenLayout";
import { PracticeButton, ResultList } from "./EndRoundScreen";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface HistoryScreenProps {
  history: RoundResult[];
  notice?: ReactNode;
  onClear: () => void;
  onPractice?: (deck: Deck) => void;
  allowedPracticeIds?: Set<string>;
  onBack: () => void;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function HistoryCard({ round, onPractice }: { round: RoundResult; onPractice?: (deck: Deck) => void }) {
  const [expanded, setExpanded] = useState(false);
  const date = new Date(round.completedAt);
  const dateLabel = Number.isNaN(date.getTime()) ? "Date unavailable" : dateFormat.format(date);
  return (
    <article className="history-card">
      <div className="history-card__overview">
        <div className="history-card__score"><strong>{round.correctCards.length}</strong><span>correct</span></div>
        <div className="history-card__description">
          <span className="history-card__mode">{round.gameMode === "teams" ? "Team game" : "Quick round"} · {round.durationSeconds}s</span>
          <h2>{round.deckName}</h2>
          <time dateTime={Number.isNaN(date.getTime()) ? undefined : date.toISOString()}>{dateLabel}</time>
        </div>
        <span className="history-card__passed">{round.passedCards.length} passed</span>
      </div>
      <button className="history-card__expand" type="button" aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Review"} cards from ${round.deckName}, ${dateLabel}`} onClick={() => setExpanded((current) => !current)}>
        <Icon name="book" />{expanded ? "Hide cards" : "Review cards"}<Icon name={expanded ? "less" : "add"} />
      </button>
      {expanded && <div className="result-columns history-card__review">
        {onPractice && <PracticeButton result={round} onPractice={onPractice} />}
        <ResultList title="Correct cards" cards={round.correctCards} outcome="correct" />
        <ResultList title="Passed cards" cards={round.passedCards} outcome="pass" />
      </div>}
    </article>
  );
}

export function HistoryScreen({ history, notice, onClear, onBack, onPractice, allowedPracticeIds }: HistoryScreenProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const totalCorrect = history.reduce((total, round) => total + round.correctCards.length, 0);
  const decksPlayed = new Set(history.map(({ deckId }) => deckId)).size;
  return (
    <ScreenLayout title="Round History" eyebrow="Your recent games" className="history-screen" actions={<button className="button button--ghost" type="button" onClick={onBack}><Icon name="back" />Home</button>}>
      {notice}
      {history.length > 0 && <dl className="history-summary" aria-label="Round totals">
        <div><dt>{history.length === 1 ? "Round" : "Rounds"}</dt><dd>{history.length}</dd></div>
        <div><dt>{totalCorrect === 1 ? "Correct guess" : "Correct guesses"}</dt><dd>{totalCorrect}</dd></div>
        <div><dt>{decksPlayed === 1 ? "Deck played" : "Decks played"}</dt><dd>{decksPlayed}</dd></div>
      </dl>}
      <div className="button-row history-actions">
        <p className="recap-privacy"><Icon name="history" />Up to 100 rounds on this browser. New scores omit team and player names.</p>
        <div className="button-row">
          <button className="button button--small button--secondary" type="button" disabled={history.length === 0} onClick={() => downloadText(exportHistoryCsv(history), "tilted-round-history.csv", "text/csv")}>Export anonymous CSV</button>
          <button className="button button--small button--danger" type="button" disabled={!notice && history.length === 0} onClick={() => setConfirmClear(true)}>Clear history</button>
        </div>
      </div>
      {history.length === 0 ? !notice && <section className="history-empty"><div className="history-empty__illustration"><Icon name="history" /></div><h2>Your next great round starts here.</h2><p>No rounds played yet. Finish a round to save its score and review the cards.</p><button className="button button--primary" type="button" onClick={onBack}>Back to games<Icon name="arrow" /></button></section> : (
        <section className="history-list" aria-label="Round history">
          {history.map((round) => <HistoryCard key={round.id} round={round}
            onPractice={!allowedPracticeIds || allowedPracticeIds.has(originalDeckId(round.deckId)) ? onPractice : undefined} />)}
        </section>
      )}
      {confirmClear && <ConfirmDialog title="Clear all round history?" description="This removes saved rounds from this browser and unsaved scores in this tab. Your decks and settings are kept." confirmLabel="Clear History" destructive onConfirm={() => { setConfirmClear(false); onClear(); }} onCancel={() => setConfirmClear(false)} />}
    </ScreenLayout>
  );
}
