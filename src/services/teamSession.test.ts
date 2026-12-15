import { describe, expect, it } from "vitest";
import { addTeamRound, createRematch, createTeamSession, getActivePlayer, getActiveTeam, getSessionStandings, isTeamSessionComplete } from "./teamSession";
import type { RoundResult } from "../types";

function result(teamName: string, score: number, teamId?: string): RoundResult {
  const cards = Array.from({ length: score }, (_, index) => ({ id: `${teamName}-${index}`, prompt: `${index}` }));
  return { id: `${teamName}-${score}`, completedAt: new Date().toISOString(), deckId: "deck", deckName: "Deck", durationSeconds: 60, gameMode: "teams", teamId, teamName, outcomes: cards.map((card) => ({ card, outcome: "correct" })), correctCards: cards, passedCards: [] };
}

describe("teamSession", () => {
  it("rotates teams, accumulates scores, and completes at the target", () => {
    let session = createTeamSession(["Red", "Blue"], 6, 3);
    expect(getActiveTeam(session).name).toBe("Red");
    session = addTeamRound(session, result("Red", 2));
    expect(getActiveTeam(session).name).toBe("Blue");
    session = addTeamRound(session, result("Blue", 1));
    session = addTeamRound(session, result("Red", 1));
    expect(getSessionStandings(session)[0]).toMatchObject({ team: { name: "Red" }, score: 3 });
    expect(isTeamSessionComplete(session)).toBe(true);
  });

  it("rotates optional players within each team", () => {
    let session = createTeamSession(
      [
        { name: "Red", players: ["Rae", "Rin"] },
        { name: "Blue", players: ["Bea", "Bo"] },
      ],
      6,
      null,
    );
    expect(getActivePlayer(session)).toBe("Rae");
    session = addTeamRound(session, result("Red", 1));
    expect(getActivePlayer(session)).toBe("Bea");
    session = addTeamRound(session, result("Blue", 1));
    expect(getActivePlayer(session)).toBe("Rin");
  });

  it("uses the team name as the active player when no roster is provided", () => {
    const session = createTeamSession(["Red", "Blue"], 6, null);

    expect(getActivePlayer(session)).toBe("Red");
  });

  it("keeps scores separate when teams use the same display name", () => {
    let session = createTeamSession(["Same", "Same"], 2, null);
    session = addTeamRound(session, result("Same", 2, session.teams[0].id));
    expect(getSessionStandings(session)).toEqual([
      { team: session.teams[0], score: 2, turns: 1, rank: 1 },
      { team: session.teams[1], score: 0, turns: 0, rank: 2 },
    ]);
  });
});

describe("team rotation and rematches", () => {
  it("starts with the next team after an early finish and rotates each roster by actual turns", () => {
    const session = createTeamSession([
      { name: "Red", players: ["A", "B"] }, { name: "Blue", players: ["C", "D"] },
      { name: "Gold", players: ["E", "F"] },
    ], 9, 10);
    const played = addTeamRound(addTeamRound(session, result("Red", 2)), result("Blue", 10));
    const before = JSON.stringify(played);
    const next = createRematch(played);
    expect(next).toMatchObject({ totalRounds: 9, targetScore: 10, rounds: [] });
    expect(next.id).not.toBe(played.id);
    expect(JSON.stringify(played)).toEqual(before);
    expect(next.teams.map((team) => team.players)).toEqual([["E", "F"], ["B", "A"], ["D", "C"]]);
    expect(getSessionStandings(next).every((entry) => entry.score === 0 && entry.turns === 0)).toBe(true);
  });

  it("gives every team and guesser equal opportunities over repeated two-, three- and four-team games", () => {
    for (let count = 2; count <= 4; count++) {
      const teams = Array.from({ length: count }, (_, i) => ({ name: String(i), players: [i + "a", i + "b", i + "c"] }));
      let session = createTeamSession(teams, count, null);
      const starts = new Map<string, number>();
      const turns = new Map<string, number>();
      for (let game = 0; game < count * 3; game++) {
        const first = getActiveTeam(session).name;
        starts.set(first, (starts.get(first) ?? 0) + 1);
        for (let turn = 0; turn < count; turn++) {
          expect(isTeamSessionComplete(session)).toBe(false);
          const player = getActivePlayer(session);
          turns.set(player, (turns.get(player) ?? 0) + 1);
          session = addTeamRound(session, result(getActiveTeam(session).name, 1));
        }
        expect(isTeamSessionComplete(session)).toBe(true);
        expect(getSessionStandings(session).every((entry) => entry.rank === 1 && entry.turns === 1)).toBe(true);
        session = createRematch(session);
      }
      expect([...starts.values()]).toEqual(Array(count).fill(3));
      expect([...turns.values()]).toEqual(Array(count * 3).fill(count));
    }
  });
});
