import type { RoundResult, Team, TeamSession } from "../types";
import { createId } from "../utils/id";

export interface TeamSetupInput {
  name: string;
  players: string[];
}

export function createTeamSession(
  teamInputs: string[] | TeamSetupInput[],
  totalRounds: number,
  targetScore: number | null,
): TeamSession {
  const teams: Team[] = teamInputs
    .map((input) =>
      typeof input === "string"
        ? { name: input.trim(), players: [] }
        : {
            name: input.name.trim(),
            players: input.players.map((player) => player.trim()).filter(Boolean),
          },
    )
    .filter(({ name }) => Boolean(name))
    .map(({ name, players }) => ({
      id: createId("team"),
      name,
      players: players.length > 0 ? players : [name],
    }));
  return {
    id: createId("session"),
    teams,
    totalRounds,
    targetScore,
    rounds: [],
  };
}

export function getActiveTeam(session: TeamSession): Team {
  return session.teams[session.rounds.length % session.teams.length];
}

export function getActivePlayer(session: TeamSession): string {
  const team = getActiveTeam(session);
  const turnsCompletedByTeam = Math.floor(session.rounds.length / session.teams.length);
  return team.players[turnsCompletedByTeam % team.players.length] ?? team.name;
}

function teamTotals(session: TeamSession) {
  const totals = session.teams.map((team) => ({ team, score: 0, turns: 0 }));
  const byId = new Map(totals.map((entry) => [entry.team.id, entry]));
  const byName = new Map(totals.map((entry) => [entry.team.name, entry]));
  for (const round of session.rounds) {
    const entry = round.teamId ? byId.get(round.teamId) : byName.get(round.teamName ?? "");
    if (entry) {
      entry.score += round.correctCards.length;
      entry.turns++;
    }
  }
  return totals;
}

export function getSessionStandings(session: TeamSession) {
  const standings = teamTotals(session).sort((left, right) => right.score - left.score);
  let rank = 1;
  return standings.map((entry, index) => {
    if (index && entry.score !== standings[index - 1].score) rank = index + 1;
    return { ...entry, rank };
  });
}

export function createRematch(session: TeamSession): TeamSession {
  const roster = teamTotals(session).map(({ team, turns }) => {
    const next = turns % team.players.length;
    return { name: team.name, players: [...team.players.slice(next), ...team.players.slice(0, next)] };
  });
  const starter = session.rounds.length % roster.length || 1;
  return createTeamSession([...roster.slice(starter), ...roster.slice(0, starter)], session.totalRounds, session.targetScore);
}

export function addTeamRound(session: TeamSession, result: RoundResult): TeamSession {
  return { ...session, rounds: [...session.rounds, result] };
}

export function isTeamSessionComplete(session: TeamSession): boolean {
  const { targetScore } = session;
  return session.rounds.length >= session.totalRounds
    || (targetScore !== null && teamTotals(session).some(({ score }) => score >= targetScore));
}
