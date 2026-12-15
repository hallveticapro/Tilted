import type { ReactNode } from "react";
import type { CardOutcome, RoundResult } from "../types";
import { downloadText } from "../services/download";
import { exportHistoryCsv } from "../services/roundHistory";
import { ScreenLayout } from "./ScreenLayout";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface EndRoundScreenProps {
  notice?: ReactNode;
  result: RoundResult;
  onPlayAgain: () => void;
  onChooseDeck: () => void;
  onHome: () => void;
  onNextRound?: () => void;
  teamName?: string;
  bestScore?: number;
}

export function ResultList({ title, cards, outcome }: {
  title: string;
  cards: RoundResult["correctCards"];
  outcome: CardOutcome;
}) {
  return (
    <section className={`result-list result-list--${outcome}`}>
      <h2><Icon name={outcome === "correct" ? "check" : "pass"} />{title}<span className="result-list__count">{cards.length}</span></h2>
      {cards.length > 0 ? (
        <ul>
          {cards.map((card, index) => (
            <li key={`${card.id}-${index}`}>
              <strong>{card.prompt}</strong>
              {card.answer && card.answer !== card.prompt && <small><b>Answer</b> {card.answer}</small>}
              {card.clue && card.clue !== card.prompt && <small>{card.clue}</small>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">None this round.</p>
      )}
    </section>
  );
}

export function EndRoundScreen({
  result,
  notice,
  onPlayAgain,
  onChooseDeck,
  onHome,
  onNextRound,
  teamName,
  bestScore,
}: EndRoundScreenProps) {
  const score = result.correctCards.length;
  const attempted = score + result.passedCards.length;
  return (
    <ScreenLayout title="Round Complete!" eyebrow={result.deckName} className="recap-screen">
      {notice}
      <div className="round-recap">
        <section className="recap-score" aria-label="Round score">
          <div className="recap-score__mark"><Icon name={score > 0 ? "trophy" : "spark"} /></div>
          <div className="recap-score__total"><strong>{score}</strong><span>correct</span></div>
          <div className="recap-score__details">
            <p>{score > 0 ? "Nice teamwork!" : "Ready for another go?"}</p>
            <span>{result.passedCards.length} passed · {attempted} {attempted === 1 ? "card" : "cards"} played</span>
            {bestScore !== undefined && <small>Deck best: {bestScore} <span>across all round lengths</span></small>}
            {teamName && <small className="result-team-note">Scored for {teamName}.</small>}
          </div>
        </section>
        <div className="recap-actions">
          {onNextRound ? (
            <button className="button button--primary button--large" type="button" onClick={onNextRound}>Next Team<Icon name="arrow" /></button>
          ) : (
            <button className="button button--primary button--large" type="button" onClick={onPlayAgain}><Icon name="play" />Play Again</button>
          )}
          <div className="recap-actions__secondary">
            <button className="button button--secondary" type="button" onClick={onChooseDeck}><Icon name="cards" />Choose Deck</button>
            <button className="button button--ghost" type="button" onClick={onHome}>Home</button>
          </div>
          <button className="recap-export" type="button" onClick={() => downloadText(exportHistoryCsv([result]), "tilted-round-result.csv", "text/csv")}>
            Export result <span>Anonymous CSV</span>
          </button>
        </div>
      </div>
      <section className="result-columns" aria-label="Cards from this round">
        <ResultList title="Correct cards" cards={result.correctCards} outcome="correct" />
        <ResultList title="Passed cards" cards={result.passedCards} outcome="pass" />
      </section>
    </ScreenLayout>
  );
}
