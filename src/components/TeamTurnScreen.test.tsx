import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createTeamSession } from "../services/teamSession";
import { TeamTurnScreen } from "./TeamTurnScreen";

describe("TeamTurnScreen", () => {
  it("gives a clear handoff when a team has no named players", () => {
    render(<TeamTurnScreen session={createTeamSession(["Red", "Blue"], 6, null)} onReady={vi.fn()} onQuit={vi.fn()} />);
    expect(screen.getByText(/Hand the phone to/)).toHaveTextContent("Hand the phone to Red.");
    expect(screen.getByText(/Choose a guesser/)).toBeVisible();
  });

  it("identifies the player and their team when a roster is supplied", () => {
    const session = createTeamSession([{ name: "Red", players: ["Rae", "Rin"] }, { name: "Blue", players: ["Bo"] }], 6, null);
    render(<TeamTurnScreen session={session} onReady={vi.fn()} onQuit={vi.fn()} />);
    expect(screen.getByText(/Hand the phone to/)).toHaveTextContent("Hand the phone to Rae from Red.");
    expect(screen.getByText(/Everyone else on the team gives clues/)).toBeVisible();
  });
});

it("uses a single trailing apostrophe for team names that end in s", () => {
  render(<TeamTurnScreen session={createTeamSession(["Badgers", "Blue"], 6, null)} onReady={vi.fn()} onQuit={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "Badgers' turn" })).toBeVisible();
});
