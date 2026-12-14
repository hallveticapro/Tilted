import { describe, expect, it } from "vitest";
import { appFlowReducer, initialAppFlowState, type AppFlowState } from "./appFlow";

describe("appFlowReducer", () => {
  for (const screen of ["setup", "results"] as const) {
    for (const destination of ["countdown", "forehead-setup"] as const) {
      it.each([true, false])(`returns to ${screen} when starting ${destination}, portrait = %s`, (isPortrait) => {
        const origin: AppFlowState = { screen, pendingStart: null };
        let state = appFlowReducer(origin, { type: "request-round-start", destination, isPortrait });
        const stages = [
          ...(isPortrait ? ["landscape-gate"] : []),
          ...(destination === "forehead-setup" ? ["forehead-setup"] : []),
          "countdown",
        ];
        for (const stage of stages) {
          expect(state.screen).toBe(stage);
          const canceled = appFlowReducer(state, { type: "cancel-pre-game" });
          expect(canceled).toEqual(origin);
          expect(appFlowReducer(canceled, { type: "advance-start" })).toBe(canceled);
          expect(appFlowReducer(canceled, { type: "start-game" })).toBe(canceled);
          state = appFlowReducer(state, { type: "advance-start" });
        }
        const game = appFlowReducer(state, { type: "start-game" });
        expect(game).toEqual({ screen: "game", pendingStart: null });
        expect(appFlowReducer(game, { type: "cancel-pre-game" })).toBe(game);
      });
    }
  }

  it("opens setup for a quick round and the handoff for a team turn", () => {
    expect(appFlowReducer(initialAppFlowState, { type: "choose-deck", teamActive: false }).screen).toBe("setup");
    expect(appFlowReducer(initialAppFlowState, { type: "choose-deck", teamActive: true }).screen).toBe("team-turn");
  });

  it("goes to the next phone holder between rounds and the standings after the final round", () => {
    const game: AppFlowState = { screen: "game", pendingStart: null };
    const results = appFlowReducer(game, { type: "round-ended", teamComplete: false });
    expect(results.screen).toBe("results");
    expect(appFlowReducer(results, { type: "team-next-round" }).screen).toBe("team-turn");
    const finale = appFlowReducer(game, { type: "round-ended", teamComplete: true });
    expect(finale.screen).toBe("team-results");
    expect(appFlowReducer(finale, { type: "team-next-round" })).toBe(finale);
  });
});
