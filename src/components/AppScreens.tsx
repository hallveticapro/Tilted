import { useState, type ReactNode } from "react";
import { builtInDecks } from "../data/builtInDecks";
import type { useMotionControls } from "../hooks/useMotionControls";
import type { NavigationScreen, Screen } from "../services/appFlow";
import { getBestScore } from "../services/roundHistory";
import { getActivePlayer, getActiveTeam } from "../services/teamSession";
import type { Deck, GameMode, RoundResult, RoundSettings, TeamSession } from "../types";
import { CountdownScreen } from "./CountdownScreen";
import { DeckEditor } from "./DeckEditor";
import { DeckSelectScreen, type DeckView } from "./DeckSelectScreen";
import { EndRoundScreen } from "./EndRoundScreen";
import { ForeheadSetupScreen } from "./ForeheadSetupScreen";
import { GameScreen } from "./GameScreen";
import type { useRoundHistory } from "../hooks/useRoundHistory";
import { HistoryNotice } from "./HistoryNotice";
import { HistoryScreen } from "./HistoryScreen";
import { HomeScreen } from "./HomeScreen";
import { HowToPlayScreen } from "./HowToPlayScreen";
import { LandscapeGateScreen } from "./LandscapeGateScreen";
import { MotionDiagnosticScreen } from "./MotionDiagnosticScreen";
import { RoundSetupScreen } from "./RoundSetupScreen";
import { TeamResultsScreen } from "./TeamResultsScreen";
import { TeamSetupScreen } from "./TeamSetupScreen";
import { TeamTurnScreen } from "./TeamTurnScreen";

interface AppScreensProps {
  screen: Screen;
  customDecks: Deck[];
  importedDeckId?: string;
  selectedDeck: Deck;
  settings: RoundSettings;
  motion: ReturnType<typeof useMotionControls>;
  tiltModeEnabled: boolean;
  gameMode: GameMode;
  teamSession: TeamSession | null;
  roundResult: RoundResult | null;
  history: ReturnType<typeof useRoundHistory>;
  favoriteDeckIds: string[];
  classroomOnly: boolean;
  gameNotice: string | null;
  frame: (content: ReactNode, showBanner?: boolean) => ReactNode;
  onGoToScreen: (screen: NavigationScreen) => void;
  onHomePlay: () => void;
  onTeamStart: (session: TeamSession) => void;
  onTeamQuit: () => void;
  onRematch: () => void;
  onMotionReset: () => void;
  onMotionBack: () => void;
  onChooseDeck: (deckId: string) => void;
  onPractice: (deck: Deck) => void;
  onChooseMixedDeck: (decks: Deck[], label: string) => void;
  onToggleFavorite: (deckId: string) => void;
  onClassroomOnlyChange: (value: boolean) => void;
  onSettingsChange: (settings: RoundSettings) => void;
  onStartRound: () => void;
  onContinueWithoutMotion: () => void;
  onAdvanceStart: () => void;
  onCancelPreGame: () => void;
  onFinishCountdown: () => void;
  onRoundEnd: (result: RoundResult) => void;
  onQuitRound: () => void;
  onPlayAgain: () => void;
  onNextTeamRound: () => void;
  onDecksChange: (decks: Deck[]) => void;
}

export function AppScreens({
  screen,
  customDecks,
  importedDeckId,
  selectedDeck,
  settings,
  motion,
  tiltModeEnabled,
  gameMode,
  teamSession,
  roundResult,
  history,
  favoriteDeckIds,
  classroomOnly,
  gameNotice,
  frame,
  onGoToScreen,
  onHomePlay,
  onTeamStart,
  onTeamQuit,
  onRematch,
  onMotionReset,
  onMotionBack,
  onChooseDeck,
  onPractice,
  onChooseMixedDeck,
  onToggleFavorite,
  onClassroomOnlyChange,
  onSettingsChange,
  onStartRound,
  onContinueWithoutMotion,
  onAdvanceStart,
  onCancelPreGame,
  onFinishCountdown,
  onRoundEnd,
  onQuitRound,
  onPlayAgain,
  onNextTeamRound,
  onDecksChange,
}: AppScreensProps) {
  const [lastView, setLastView] = useState<DeckView>();

  if (screen === "home") {
    return frame(
      <HomeScreen
        onPlay={() => { setLastView(undefined); onHomePlay(); }}
        soundEnabled={settings.soundEnabled}
        onToggleSound={() => onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })}
        onTeamGame={() => { setLastView(undefined); onGoToScreen("team-setup"); }}
        onHistory={() => onGoToScreen("history")}
        onEditDecks={() => { setLastView(undefined); onGoToScreen("editor"); }}
        onHowToPlay={() => onGoToScreen("how-to-play")}
      />,
    );
  }

  if (screen === "history") {
    const allowed = classroomOnly
      ? new Set([...builtInDecks.filter((deck) => deck.classroomSafe !== false), ...customDecks].map(({ id }) => id))
      : undefined;
    return frame(
      <HistoryScreen
        history={history.rounds}
        onPractice={onPractice}
        allowedPracticeIds={allowed}
        notice={history.issue && <HistoryNotice history={history} onRetry={history.retry} canRecover />}
        onClear={history.clear}
        onBack={() => onGoToScreen("home")}
      />,
    );
  }

  if (screen === "team-setup") {
    return frame(<TeamSetupScreen onStart={onTeamStart} onBack={() => onGoToScreen("home")} />);
  }

  if (screen === "team-turn" && teamSession) {
    return frame(
      <TeamTurnScreen
        session={teamSession}
        onReady={() => onGoToScreen("setup")}
        onQuit={onTeamQuit}
      />,
    );
  }

  if (screen === "team-results" && teamSession) {
    return frame(
      <TeamResultsScreen
        notice={<HistoryNotice history={history} onRetry={history.retry} />}
        session={teamSession}
        onHome={onTeamQuit}
        onRematch={onRematch}
        onPlayAgain={() => onGoToScreen("team-setup")}
      />,
    );
  }

  if (screen === "motion-test") {
    return frame(
      <MotionDiagnosticScreen
        settings={settings}
        permission={motion.permission}
        status={motion.status}
        sample={motion.currentSample}
        baseline={motion.baseline}
        action={motion.lastAction}
        error={motion.error}
        onEnable={motion.requestPermission}
        onStartCalibration={motion.startCalibration}
        onFinishCalibration={motion.finishCalibration}
        onReset={onMotionReset}
        onBack={onMotionBack}
      />,
    );
  }

  if (screen === "how-to-play") {
    return frame(<HowToPlayScreen onBack={() => onGoToScreen("home")} />);
  }

  if (screen === "decks") {
    return frame(
      <DeckSelectScreen
        builtInDecks={builtInDecks}
        teamGame={gameMode === "teams"}
        initialView={lastView}
        onRemember={setLastView}
        customDecks={customDecks}
        onSelect={onChooseDeck}
        onBack={() => onGoToScreen("home")}
        onEditDecks={() => onGoToScreen("editor")}
        favoriteDeckIds={favoriteDeckIds}
        classroomOnly={classroomOnly}
        recentDeckIds={[...new Set(history.rounds.map(({ deckId }) => deckId))]}
        onClassroomOnlyChange={onClassroomOnlyChange}
        onToggleFavorite={onToggleFavorite}
        onSelectMixed={onChooseMixedDeck}
      />,
    );
  }

  if (screen === "setup") {
    return frame(
      <RoundSetupScreen
        deck={selectedDeck}
        settings={settings}
        motionError={tiltModeEnabled ? motion.error : null}
        requestingPermission={motion.permission === "requesting" && tiltModeEnabled}
        onSettingsChange={onSettingsChange}
        onStartRound={onStartRound}
        onContinueWithoutMotion={onContinueWithoutMotion}
        onChooseDeck={() => onGoToScreen("decks")}
        onTestMotion={() => onGoToScreen("motion-test")}
      />,
    );
  }

  if (screen === "landscape-gate") {
    return frame(<LandscapeGateScreen onCancel={onCancelPreGame} onContinue={tiltModeEnabled ? undefined : onAdvanceStart} />, false);
  }

  if (screen === "forehead-setup") {
    return frame(
      <ForeheadSetupScreen
        movementDetected={motion.foreheadMovementDetected}
        soundEnabled={settings.soundEnabled}
        vibrationEnabled={settings.vibrationEnabled}
        onReady={onAdvanceStart}
        onCancel={onCancelPreGame}
      />,
      false,
    );
  }

  if (screen === "countdown") {
    return frame(
      <CountdownScreen
        soundEnabled={settings.soundEnabled}
        reverseTilt={settings.reverseTilt}
        showTiltHint={tiltModeEnabled}
        onComplete={onFinishCountdown}
        onCancel={onCancelPreGame}
      />,
      false,
    );
  }

  if (screen === "game") {
    return frame(
      <GameScreen
        deck={selectedDeck}
        settings={settings}
        motionStatus={motion.status}
        motionAction={motion.lastAction}
        gameMode={gameMode}
        teamId={teamSession ? getActiveTeam(teamSession).id : undefined}
        teamName={teamSession ? getActiveTeam(teamSession).name : undefined}
        playerName={teamSession ? getActivePlayer(teamSession) : undefined}
        onRoundEnd={onRoundEnd}
        onQuit={onQuitRound}
        onToggleSound={() => onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })}
        notice={gameNotice}
      />,
      false,
    );
  }

  if (screen === "results" && roundResult) {
    return frame(
      <EndRoundScreen
        notice={<HistoryNotice history={history} onRetry={history.retry} />}
        result={roundResult}
        onPractice={teamSession ? undefined : onPractice}
        onPlayAgain={onPlayAgain}
        onChooseDeck={() => onGoToScreen("decks")}
        onHome={() => onGoToScreen("home")}
        onNextRound={teamSession ? onNextTeamRound : undefined}
        teamName={roundResult.teamName}
        bestScore={getBestScore(history.rounds, roundResult.deckId)}
      />,
    );
  }

  if (screen === "editor") {
    return frame(
      <DeckEditor customDecks={customDecks} initialDeckId={importedDeckId} onDecksChange={onDecksChange}
        onPlay={onChooseDeck} onBack={() => onGoToScreen(lastView && !importedDeckId ? "decks" : "home")} />,
    );
  }

  return null;
}
