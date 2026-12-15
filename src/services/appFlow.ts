export type NavigationScreen =
  | "home"
  | "decks"
  | "setup"
  | "editor"
  | "how-to-play"
  | "history"
  | "team-setup"
  | "motion-test";

export type RoundStartDestination = "forehead-setup" | "countdown";

export type AppFlowState =
  | {
      screen: "landscape-gate" | RoundStartDestination;
      pendingStart: { destination: RoundStartDestination; cancelScreen: "setup" | "results" };
    }
  | {
      screen: NavigationScreen | "game" | "results" | "team-turn" | "team-results";
      pendingStart: null;
    };

export type Screen = AppFlowState["screen"];

export type AppFlowEvent =
  | { type: "go"; screen: NavigationScreen }
  | { type: "request-round-start"; destination: RoundStartDestination; isPortrait: boolean }
  | { type: "advance-start" }
  | { type: "start-game" }
  | { type: "cancel-pre-game" }
  | { type: "choose-deck"; teamActive: boolean }
  | { type: "round-ended"; teamComplete: boolean }
  | { type: "team-next-round" };

export const initialAppFlowState: AppFlowState = {
  screen: "home",
  pendingStart: null,
};

export function appFlowReducer(state: AppFlowState, event: AppFlowEvent): AppFlowState {
  switch (event.type) {
    case "go":
      return { screen: event.screen, pendingStart: null };
    case "request-round-start":
      if (state.screen !== "setup" && state.screen !== "results") return state;
      return {
        screen: event.isPortrait ? "landscape-gate" : event.destination,
        pendingStart: { destination: event.destination, cancelScreen: state.screen },
      };
    case "advance-start":
      if (state.screen === "landscape-gate") {
        return { ...state, screen: state.pendingStart.destination };
      }
      return state.screen === "forehead-setup" ? { ...state, screen: "countdown" } : state;
    case "start-game":
      return state.screen === "countdown" ? { screen: "game", pendingStart: null } : state;
    case "cancel-pre-game":
      return state.pendingStart ? { screen: state.pendingStart.cancelScreen, pendingStart: null } : state;
    case "choose-deck":
      return { screen: event.teamActive ? "team-turn" : "setup", pendingStart: null };
    case "round-ended":
      return state.screen === "game"
        ? { screen: event.teamComplete ? "team-results" : "results", pendingStart: null }
        : state;
    case "team-next-round":
      return state.screen === "results" ? { screen: "team-turn", pendingStart: null } : state;
  }
}
