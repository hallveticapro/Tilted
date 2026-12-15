import type { TeamSession } from "../types";
import { getActivePlayer, getActiveTeam, getSessionStandings } from "../services/teamSession";
import { ScreenLayout } from "./ScreenLayout";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface TeamTurnScreenProps {
  session: TeamSession;
  onReady: () => void;
  onQuit: () => void;
}

export function TeamTurnScreen({ session, onReady, onQuit }: TeamTurnScreenProps) {
  const team = getActiveTeam(session);
  const player = getActivePlayer(session);
  const hasRoster = team.players.length > 1 || team.players[0] !== team.name;
  const possessive = /s$/i.test(team.name) ? "'" : "'s";
  const teamNumber = session.teams.findIndex(({ id }) => id === team.id) + 1;
  const turnNumber = Math.floor(session.rounds.length / session.teams.length) + 1;
  return (
    <ScreenLayout title={`${team.name}${possessive} turn`} eyebrow={`Round ${session.rounds.length + 1} of ${session.totalRounds}`} compact className="team-turn-screen">
      <section className="panel stack team-turn-card">
        <div className="team-turn-card__badge"><Icon name="phone" /><span>Team {teamNumber} · Turn {turnNumber}</span></div>
        <p className="team-turn-card__handoff">Hand the phone to <strong>{hasRoster ? player : team.name}</strong>{hasRoster && <> from <strong>{team.name}</strong></>}.</p>
        <p className="team-turn-card__hint">{hasRoster ? "Everyone else on the team gives clues." : "Choose a guesser. The rest of the team gives clues."}</p>
        <button className="button button--primary button--large" type="button" onClick={onReady}>Set Up Round<Icon name="arrow" /></button>
        <div className="section-heading team-turn-card__standings"><h2>Score so far</h2>{session.targetScore !== null && <span className="team-target">First to {session.targetScore}</span>}</div>
        <ol className="standings-list" aria-label="Current standings">
          {getSessionStandings(session).map(({ team: standingTeam, score }) => <li key={standingTeam.id} className={standingTeam.id === team.id ? "is-current" : ""}>
            <span className="standings-list__team"><strong>{standingTeam.name}</strong>{standingTeam.id === team.id && <small>Up next</small>}</span>
            <strong className="standings-list__score" aria-label={`${score} ${score === 1 ? "point" : "points"}`}>{score}</strong>
          </li>)}
        </ol>
        <button className="team-quit" type="button" onClick={onQuit}>Quit Team Game</button>
      </section>
    </ScreenLayout>
  );
}
