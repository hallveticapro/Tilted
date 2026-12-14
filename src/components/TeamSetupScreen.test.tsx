import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TeamSetupScreen } from "./TeamSetupScreen";

describe("TeamSetupScreen", () => {
  it("disables deck selection and warns for duplicate trimmed team names", () => {
    render(<TeamSetupScreen onStart={vi.fn()} onBack={vi.fn()} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Team 1 name" }), {
      target: { value: "Red" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Team 2 name" }), {
      target: { value: " red " },
    });

    expect(screen.getByRole("button", { name: "Choose a Deck" })).toBeDisabled();
    expect(screen.getByText("Team names must be unique so scores and turns stay separate.")).toBeVisible();
  });

  it("enables deck selection for two unique trimmed team names", () => {
    render(<TeamSetupScreen onStart={vi.fn()} onBack={vi.fn()} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Team 1 name" }), {
      target: { value: " Red " },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Team 2 name" }), {
      target: { value: "Blue" },
    });

    expect(screen.getByRole("button", { name: "Choose a Deck" })).toBeEnabled();
    expect(screen.queryByText("Team names must be unique so scores and turns stay separate.")).not.toBeInTheDocument();
  });

  it("accepts comma-separated players when team names are unique", () => {
    const onStart = vi.fn();
    render(<TeamSetupScreen onStart={onStart} onBack={vi.fn()} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Team 1 players" }), {
      target: { value: "Rae, Rin" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Team 2 players" }), {
      target: { value: "Bea, Bo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Choose a Deck" }));

    expect(onStart).toHaveBeenCalledWith(
      expect.objectContaining({
        teams: [
          expect.objectContaining({ name: "Team 1", players: ["Rae", "Rin"] }),
          expect.objectContaining({ name: "Team 2", players: ["Bea", "Bo"] }),
        ],
      }),
    );
  });

  it("keeps equal turns when adding a third team", () => {
    const onStart = vi.fn();
    render(<TeamSetupScreen onStart={onStart} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add team" }));
    expect(screen.getByLabelText("Total rounds")).toHaveValue("9");
    fireEvent.click(screen.getByRole("button", { name: "Choose a Deck" }));
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ totalRounds: 9, teams: expect.arrayContaining([
      expect.objectContaining({ name: "Team 1" }), expect.objectContaining({ name: "Team 2" }), expect.objectContaining({ name: "Team 3" }),
    ]) }));
  });

  it("preserves the chosen turns per team when removing a team", () => {
    render(<TeamSetupScreen onStart={vi.fn()} onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Total rounds"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Add team" }));
    expect(screen.getByLabelText("Total rounds")).toHaveValue("6");
    fireEvent.click(screen.getByRole("button", { name: "Remove team 2" }));
    expect(screen.getByLabelText("Total rounds")).toHaveValue("4");
    fireEvent.click(screen.getByRole("button", { name: "Add team" }));
    expect(screen.getByRole("textbox", { name: "Team 3 name" })).toHaveValue("Team 4");
    expect(screen.getByRole("button", { name: "Choose a Deck" })).toBeEnabled();
  });

  it("requires a name for every configured team", () => {
    const onStart = vi.fn();
    render(<TeamSetupScreen onStart={onStart} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add team" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Team 3 name" }), { target: { value: " " } });
    expect(screen.getByRole("button", { name: "Choose a Deck" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Choose a Deck" }));
    expect(onStart).not.toHaveBeenCalled();
  });
});
