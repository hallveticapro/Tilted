import { useState, type ReactNode } from "react";
import type { TeamSession } from "../types";
import { getSessionStandings } from "../services/teamSession";
import { ScreenLayout } from "./ScreenLayout";
import { ResultList } from "./EndRoundScreen";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface TeamResultsScreenProps {
  notice?: ReactNode;
  session: TeamSession;
  onHome: () => void;
  onPlayAgain: () => void;
  onRematch?: () => void;
}

export function TeamResultsScreen({ notice, session, onHome, onPlayAgain, onRematch }: TeamResultsScreenProps) {
  const [review, setReview] = useState<number | null>(null);
  const standings = getSessionStandings(session);
  const topScore = standings[0]?.score ?? 0;
  const leaders = standings.filter(({ score }) => score === topScore);
  const hasPlayed = session.rounds.length > 0;
  const tied = leaders.length > 1;
  const winningNames = leaders.map(({ team }) => team.name).join(" & ");
  return (
    <ScreenLayout title="Game Complete!" eyebrow={`${session.rounds.length} ${session.rounds.length === 1 ? "round" : "rounds"} played`} className="team-results-screen" compact>
      {notice}
      <section className="team-finale" aria-label="Game result">
        <div className="team-finale__icon"><Icon name={tied || !hasPlayed ? "team" : "trophy"} /></div>
        <p>{!hasPlayed ? "No rounds played" : tied ? "It's a tie!" : "The winners"}</p>
        {hasPlayed && <h2>{winningNames}</h2>}
        <strong className="team-finale__score">{topScore}<span>{topScore === 1 ? "point" : "points"}{tied && hasPlayed ? " each" : ""}</span></strong>
        <small>{!hasPlayed ? "Start another game when everyone is ready." : tied ? "A shared finish. Time for a rematch?" : "Good clues. Great teamwork."}</small>
      </section>
      <h2 className="standings-heading">Final standings</h2>
      <ol className="standings-list" aria-label="Final standings">
        {standings.map(({ team, score, rank, turns }) => (
          <li key={team.id} className={hasPlayed && score === topScore ? "is-leading" : ""}>
            <span className="standings-list__rank" aria-label={`Place ${rank}`}>{rank}</span>
            <span className="standings-list__team"><strong>{team.name}</strong><small>{turns} {turns === 1 ? "turn" : "turns"}</small></span>
            <strong className="standings-list__score" aria-label={`${score} ${score === 1 ? "point" : "points"}`}>{score}</strong>
          </li>
        ))}
      </ol>
      <div className="team-finale-actions">
        {hasPlayed && onRematch && <>
          <button className="button button--primary button--large" type="button" onClick={onRematch}>
            <Icon name="play" />Rematch
          </button>
          <p className="muted">Same teams and deck. The starting team rotates.</p>
        </>}
        <div className="button-row">
          <button className="button button--secondary" type="button" onClick={onPlayAgain}><Icon name="team" />New Team Game</button>
          <button className="button button--ghost" type="button" onClick={onHome}>Home</button>
        </div>
      </div>
      {hasPlayed && (
        <section className="team-review" aria-label="Review turns">
          <h2>Round by round</h2>
          {session.rounds.map((round, index) => {
            const expanded = review === index;
            const name = round.playerName && round.playerName !== round.teamName
              ? `${round.teamName} · ${round.playerName}` : round.teamName;
            return (
              <article key={round.id} className="history-card">
                <button className="turn-review" type="button" aria-expanded={expanded}
                  onClick={() => setReview(expanded ? null : index)}>
                  <span className="team-number">{index + 1}</span>
                  <span><strong>{name}</strong><small>{round.deckName}</small></span>
                  <span><strong>{round.correctCards.length} correct</strong><small>{round.passedCards.length} passed</small></span>
                  <Icon name={expanded ? "less" : "add"} />
                </button>
                {expanded && <div className="result-columns history-card__review">
                  <ResultList title="Correct cards" cards={round.correctCards} outcome="correct" />
                  <ResultList title="Passed cards" cards={round.passedCards} outcome="pass" />
                </div>}
              </article>
            );
          })}
        </section>
      )}
      <p className="recap-privacy">Rosters stay in this game. Saved scores omit team and player names.</p>
    </ScreenLayout>
  );
}
