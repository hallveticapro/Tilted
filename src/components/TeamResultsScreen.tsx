import type { ReactNode } from "react";
import type { TeamSession } from "../types";
import { getSessionStandings } from "../services/teamSession";
import { ScreenLayout } from "./ScreenLayout";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface TeamResultsScreenProps {
  notice?: ReactNode;
  session: TeamSession;
  onHome: () => void;
  onPlayAgain: () => void;
}

export function TeamResultsScreen({ notice, session, onHome, onPlayAgain }: TeamResultsScreenProps) {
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
        {standings.map(({ team, score }) => {
          const rank = standings.findIndex((standing) => standing.score === score) + 1;
          const turns = session.rounds.filter((round) => round.teamId === team.id || (!round.teamId && round.teamName === team.name)).length;
          return <li key={team.id} className={hasPlayed && score === topScore ? "is-leading" : ""}>
            <span className="standings-list__rank" aria-label={`Place ${rank}`}>{rank}</span>
            <span className="standings-list__team"><strong>{team.name}</strong><small>{turns} {turns === 1 ? "turn" : "turns"}</small></span>
            <strong className="standings-list__score" aria-label={`${score} points`}>{score}</strong>
          </li>;
        })}
      </ol>
      <div className="button-row team-finale-actions">
        <button className="button button--primary" type="button" onClick={onPlayAgain}><Icon name="team" />New Team Game</button>
        <button className="button button--ghost" type="button" onClick={onHome}>Home</button>
      </div>
      <p className="recap-privacy">Team names stay in this game. Saved round history is anonymous.</p>
    </ScreenLayout>
  );
}
