import { useState } from "react";
import type { TeamSession } from "../types";
import { createTeamSession } from "../services/teamSession";
import { ScreenLayout } from "./ScreenLayout";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface TeamSetupScreenProps {
  onStart: (session: TeamSession) => void;
  onBack: () => void;
}

export function TeamSetupScreen({ onStart, onBack }: TeamSetupScreenProps) {
  const [teams, setTeams] = useState([
    { name: "Team 1", players: "" },
    { name: "Team 2", players: "" },
  ]);
  const [turnsPerTeam, setTurnsPerTeam] = useState(3);
  const [targetScore, setTargetScore] = useState<number | null>(null);
  const trimmedNames = teams.map(({ name }) => name.trim());
  const nonBlankNames = trimmedNames.filter(Boolean);
  const uniqueNameCount = new Set(nonBlankNames.map((name) => name.toLocaleLowerCase())).size;
  const hasDuplicateNames = nonBlankNames.length !== uniqueNameCount;
  const hasBlankName = nonBlankNames.length !== teams.length;
  const canChooseDeck = !hasBlankName && !hasDuplicateNames;
  const totalRounds = turnsPerTeam * teams.length;

  const updateTeam = (index: number, field: "name" | "players", value: string) =>
    setTeams((current) => current.map((team, candidate) => candidate === index ? { ...team, [field]: value } : team));

  return (
    <ScreenLayout title="Team Game" eyebrow="Local multiplayer" compact className="team-setup-screen"
      actions={<button className="button button--ghost" type="button" onClick={onBack}><Icon name="back" />Home</button>}>
      <p className="team-setup-intro">One phone. Your people. A little friendly competition.</p>
      <section className="panel stack team-setup-panel">
        <div className="section-heading">
          <h2>Your teams</h2>
          <button className="button button--small button--secondary" type="button" onClick={() => setTeams((current) => {
            let nextNumber = current.length + 1;
            while (current.some(({ name }) => name.trim().toLocaleLowerCase() === `team ${nextNumber}`)) nextNumber += 1;
            return [...current, { name: `Team ${nextNumber}`, players: "" }];
          })}><Icon name="add" />Add team</button>
        </div>
        <p className="muted team-setup-hint">Teams take turns automatically. Add players to rotate the guesser, too.</p>
        <div className="team-roster">
          {teams.map((team, index) => (
            <fieldset className="team-name-row" key={index}>
              <legend><span className="team-number">{index + 1}</span>Team {index + 1}</legend>
              <label><span className="field-label">Team name</span><input aria-label={`Team ${index + 1} name`} maxLength={80} value={team.name} onChange={(event) => updateTeam(index, "name", event.target.value)} /></label>
              <label className="team-name-row__players"><span className="field-label">Players <span className="optional-label">optional</span></span>
                <input aria-label={`${team.name || `Team ${index + 1}`} players`} maxLength={1000} placeholder="Alex, Sam, Morgan" value={team.players} onChange={(event) => updateTeam(index, "players", event.target.value)} />
              </label>
              {teams.length > 2 && <button className="team-remove" type="button" aria-label={`Remove team ${index + 1}`} onClick={() => setTeams((current) => current.filter((_, candidate) => candidate !== index))}><Icon name="close" />Remove</button>}
            </fieldset>
          ))}
        </div>
        {hasDuplicateNames && <p className="notice notice--warning" role="alert">Team names must be unique so scores and turns stay separate.</p>}
        {hasBlankName && <p className="notice notice--warning" role="alert">Give every team a name before choosing a deck.</p>}
        <div className="team-game-options">
          <label><span className="field-label">Total rounds</span>
            <select value={totalRounds} onChange={(event) => setTurnsPerTeam(Number(event.target.value) / teams.length)}>
              {[1, 2, 3, 4, 5].map((turns) => <option key={turns} value={turns * teams.length}>{turns * teams.length} rounds · {turns} per team</option>)}
            </select>
          </label>
          <label><span className="field-label">Optional target score</span>
            <select value={targetScore ?? ""} onChange={(event) => setTargetScore(event.target.value ? Number(event.target.value) : null)}>
              <option value="">Play every round</option><option value="10">First to 10</option><option value="20">First to 20</option><option value="30">First to 30</option>
            </select>
          </label>
        </div>
        <p className="team-turns-note"><Icon name="team" />{targetScore === null ? `${teams.length} teams · ${turnsPerTeam} ${turnsPerTeam === 1 ? "turn" : "turns"} each · ${totalRounds} rounds total.` : `First to ${targetScore} points, or ${totalRounds} rounds. The game can end before every team has an equal number of turns.`}</p>
        <button className="button button--primary button--large" type="button" disabled={!canChooseDeck} onClick={() => onStart(createTeamSession(teams.map(({ name, players }) => ({ name, players: players.split(",") })), totalRounds, targetScore))}>Choose a Deck<Icon name="arrow" /></button>
      </section>
      <p className="recap-privacy">No accounts. No player tracking. Names are used only for this game.</p>
    </ScreenLayout>
  );
}
