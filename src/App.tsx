import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { AppScreens } from "./components/AppScreens";
import { PwaBanner } from "./components/PwaBanner";
import { SharedDeckNotice } from "./components/SharedDeckNotice";
import { builtInDecks } from "./data/builtInDecks";
import { getIsPortrait, useLandscapeOrientation } from "./hooks/useLandscapeOrientation";
import { useMotionControls } from "./hooks/useMotionControls";
import { useRoundDisplay } from "./hooks/useRoundDisplay";
import { usePwaStatus } from "./hooks/usePwaStatus";
import { tiltThresholds } from "./services/roundSettings";
import { primeAudio, setVolume } from "./services/audio";
import {
  appFlowReducer,
  initialAppFlowState,
  type RoundStartDestination,
  type Screen,
} from "./services/appFlow";
import { CUSTOM_DECKS_KEY, loadCustomDecks, saveCustomDecks } from "./services/deckStorage";
import { readSharedDeckFromLocation } from "./services/deckSharing";
import { addRoundToHistory, clearRoundHistory, loadRoundHistory } from "./services/roundHistory";
import { addTeamRound, isTeamSessionComplete } from "./services/teamSession";
import { canUseBrowserStorage } from "./services/safeStorage";
import {
  loadReverseTilt,
  loadClassroomOnly,
  loadFavoriteDecks,
  loadSensitivity,
  loadSoundEffects,
  loadVibration,
  loadMusic,
  loadVolume,
  saveMusic,
  saveVolume,
  saveReverseTilt,
  saveClassroomOnly,
  saveFavoriteDecks,
  saveSensitivity,
  saveSoundEffects,
  saveVibration,
} from "./services/preferences";
import type { Deck, GameMode, RoundResult, RoundSettings, TeamSession } from "./types";

function App() {
  const [flow, dispatchFlow] = useReducer(appFlowReducer, initialAppFlowState);
  const { screen, pendingStart } = flow;
  const [customDecks, setCustomDecks] = useState<Deck[]>(() => loadCustomDecks());
  const [importedDeckId, setImportedDeckId] = useState<string>();
  const libraryChanged = useRef(false);
  useEffect(() => {
    const refresh = () => {
      if (screen === "home" || screen === "decks") {
        libraryChanged.current = false;
        setCustomDecks(loadCustomDecks());
      } else {
        libraryChanged.current = true;
      }
    };
    if (libraryChanged.current) refresh();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === CUSTOM_DECKS_KEY || event.key === null) refresh();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [screen]);
  const [virtualDeck, setVirtualDeck] = useState<Deck | null>(null);
  const [favoriteDeckIds, setFavoriteDeckIds] = useState<string[]>(() => loadFavoriteDecks());
  const [classroomOnly, setClassroomOnly] = useState(() => loadClassroomOnly());
  const [storageAvailable] = useState(() => canUseBrowserStorage());
  const [selectedDeckId, setSelectedDeckId] = useState(builtInDecks[0].id);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [history, setHistory] = useState<RoundResult[]>(() => loadRoundHistory());
  const [gameMode, setGameMode] = useState<GameMode>("quick");
  const [teamSession, setTeamSession] = useState<TeamSession | null>(null);
  const [gameNotice, setGameNotice] = useState<string | null>(null);
  const [sharedDeckImport, setSharedDeckImport] = useState(() => readSharedDeckFromLocation());
  const [settings, setSettings] = useState<RoundSettings>(() => {
    const sensitivityPreset = loadSensitivity();
    return {
      deckId: builtInDecks[0].id,
      durationSeconds: 60,
      motionEnabled: true,
      reverseTilt: loadReverseTilt(),
      tiltThreshold: tiltThresholds[sensitivityPreset],
      sensitivityPreset,
      soundEnabled: loadSoundEffects(),
      soundVolume: loadVolume(),
      musicEnabled: loadMusic(),
      vibrationEnabled: loadVibration(),
      gameplayStyle: "forehead",
      difficultyFilter: "all",
      subcategoryFilter: "",
      cycleDeck: false,
      passLimit: null,
      fullscreenEnabled: false,
    };
  });
  const tiltModeEnabled = settings.gameplayStyle === "forehead" && settings.motionEnabled;

  const decks = useMemo(
    () => [...builtInDecks, ...customDecks, ...(virtualDeck ? [virtualDeck] : [])],
    [customDecks, virtualDeck],
  );
  const selectedDeck = decks.find((deck) => deck.id === selectedDeckId) ?? builtInDecks[0];
  const isPortrait = useLandscapeOrientation();
  const motion = useMotionControls({
    enabled: tiltModeEnabled,
    listening: ["motion-test", "forehead-setup", "countdown", "game"].includes(screen),
    reverseTilt: settings.reverseTilt,
    threshold: settings.tiltThreshold,
    publishSamples: screen === "motion-test",
  });
  const { release, engage } = useRoundDisplay();
  const { beginForeheadSetup, startCalibration, finishCalibration, resetActions, resetCalibration, permission } = motion;
  const pendingPermission = useRef<symbol | null>(null);
  const cancelPermission = () => {
    if (pendingPermission.current) {
      pendingPermission.current = null;
      void release();
    }
  };
  useEffect(() => {
    const main = document.querySelector("main");
    if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      document.scrollingElement?.scrollTo?.(0, 0);
    }
  }, [screen]);
  useEffect(() => {
    const onHashChange = () => setSharedDeckImport(readSharedDeckFromLocation());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  const pwa = usePwaStatus();
  const pwaBanner = (
    <PwaBanner
      online={pwa.online}
      canInstall={pwa.canInstall}
      updateReady={pwa.updateReady}
      showIosInstallHint={pwa.showIosInstallHint}
      onInstall={() => void pwa.install()}
      onUpdate={pwa.update}
      onDismissIosInstallHint={pwa.dismissIosInstallHint}
      storageAvailable={storageAvailable}
    />
  );
  const clearSharedDeckHash = () => {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  };
  const goToScreen = (nextScreen: Screen) => {
    cancelPermission();
    if (nextScreen === "home") {
      setGameMode("quick");
      setTeamSession(null);
    }
    if (screen === "editor") setImportedDeckId(undefined);
    dispatchFlow({ type: "go", screen: nextScreen });
  };
  const dismissSharedDeckImport = () => {
    clearSharedDeckHash();
    setSharedDeckImport({ status: "none" });
  };
  const importSharedDeck = () => {
    if (sharedDeckImport.status !== "ok") {
      return;
    }
    try {
      const saved = saveCustomDecks([...loadCustomDecks(), sharedDeckImport.deck]);
      setImportedDeckId(sharedDeckImport.deck.id);
      setCustomDecks(saved);
      clearSharedDeckHash();
      setSharedDeckImport({ status: "none" });
      goToScreen("editor");
    } catch (error) {
      setSharedDeckImport({
        status: "error",
        message: error instanceof Error
          ? error.message
          : "That shared deck could not be saved in this browser.",
      });
    }
  };
  const withPwaBanner = (content: ReactNode, showBanner = true) => (
    <>
      {screen === "home" && <SharedDeckNotice
        importResult={sharedDeckImport}
        onImport={importSharedDeck}
        onDismiss={dismissSharedDeckImport}
      />}
      {content}
      {showBanner && (screen !== "editor" || !storageAvailable) ? pwaBanner : null}
    </>
  );

  const updateSettings = (nextSettings: RoundSettings) => {
    cancelPermission();
    if (nextSettings.reverseTilt !== settings.reverseTilt) saveReverseTilt(nextSettings.reverseTilt);
    if (nextSettings.sensitivityPreset !== settings.sensitivityPreset) saveSensitivity(nextSettings.sensitivityPreset);
    if (nextSettings.soundEnabled !== settings.soundEnabled) saveSoundEffects(nextSettings.soundEnabled);
    if (nextSettings.musicEnabled !== settings.musicEnabled) saveMusic(Boolean(nextSettings.musicEnabled));
    if (nextSettings.soundVolume !== settings.soundVolume) saveVolume(nextSettings.soundVolume ?? 75);
    setVolume(nextSettings.soundEnabled ? nextSettings.soundVolume ?? 75 : 0);
    if (nextSettings.soundEnabled && !settings.soundEnabled) void primeAudio();
    if (nextSettings.vibrationEnabled !== settings.vibrationEnabled) saveVibration(nextSettings.vibrationEnabled);
    setSettings(nextSettings);
  };

  const startGame = useCallback(() => {
    resetActions();
    setRoundResult(null);
    dispatchFlow({ type: "start-game" });
  }, [resetActions]);

  const continueToRound = useCallback(
    (destination: RoundStartDestination) => {
      if (destination === "forehead-setup") {
        beginForeheadSetup();
        dispatchFlow({ type: "continue-to-round", destination: "forehead-setup" });
      } else {
        if (
          tiltModeEnabled &&
          permission === "granted"
        ) {
          startCalibration();
        }
        dispatchFlow({ type: "continue-to-round", destination: "countdown" });
      }
    },
    [
      beginForeheadSetup,
      permission,
      startCalibration,
      tiltModeEnabled,
    ],
  );
  const beginCountdown = useCallback(() => continueToRound("countdown"), [continueToRound]);
  const cancelPreGame = useCallback(() => {
    void release();
    resetCalibration();
    dispatchFlow({ type: "cancel-pre-game" });
  }, [resetCalibration, release]);
  const finishCountdown = useCallback(() => {
    if (
      tiltModeEnabled &&
      permission === "granted"
    ) {
      const calibrated = finishCalibration();
      setGameNotice(
        calibrated
          ? null
          : "Motion samples did not arrive, so fallback buttons are visible for this round.",
      );
    } else {
      setGameNotice(null);
    }
    startGame();
  }, [
    finishCalibration,
    permission,
    tiltModeEnabled,
    startGame,
  ]);

  const startWhenLandscape = (destination: RoundStartDestination, cancelScreen: Screen) => {
    if (getIsPortrait()) {
      dispatchFlow({ type: "request-round-start", destination, cancelScreen, isPortrait: true });
    } else {
      continueToRound(destination);
    }
  };

  useEffect(() => {
    if (screen !== "landscape-gate" || isPortrait || !pendingStart) {
      return;
    }

    const { destination } = pendingStart;
    continueToRound(destination);
  }, [continueToRound, isPortrait, pendingStart, screen]);

  const prepareRound = () => {
    if (settings.soundEnabled) {
      setVolume(settings.soundVolume ?? 75);
      void primeAudio();
    }
    void engage(settings.fullscreenEnabled);
    resetCalibration();
  };

  const startRound = async () => {
    if (pendingPermission.current) return;
    const permissionRequest = tiltModeEnabled && permission !== "granted" ? motion.requestPermission() : null;
    prepareRound();
    if (!tiltModeEnabled) {
      startWhenLandscape("countdown", "setup");
      return;
    }

    if (permissionRequest) {
      const request = Symbol();
      pendingPermission.current = request;
      const granted = await permissionRequest;
      if (pendingPermission.current !== request) return;
      pendingPermission.current = null;
      if (!granted) {
        void release();
        return;
      }
    }
    startWhenLandscape("forehead-setup", "setup");
  };

  const continueWithoutMotion = () => {
    updateSettings({ ...settings, gameplayStyle: "review", motionEnabled: false });
    prepareRound();
    startWhenLandscape("countdown", "setup");
  };

  const chooseDeck = (deckId: string) => {
    setImportedDeckId(undefined);
    if (virtualDeck?.id !== deckId) {
      setVirtualDeck(null);
    }
    setSelectedDeckId(deckId);
    setSettings({ ...settings, deckId, difficultyFilter: "all", subcategoryFilter: "" });
    dispatchFlow({ type: "choose-deck", teamActive: Boolean(teamSession) });
  };

  const chooseMixedDeck = (sourceDecks: Deck[], label: string) => {
    const deck: Deck = {
      id: `mixed-${label.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-") || "all"}`,
      name: `${label} Mix`,
      description: `A shuffled mix of ${label.toLocaleLowerCase()} decks.`,
      category: label,
      builtIn: true,
      classroomSafe: sourceDecks.every((source) => source.classroomSafe !== false),
      cards: sourceDecks.flatMap((source) => source.cards.map((card) => ({ ...card, id: `${source.id}-${card.id}` }))),
    };
    setVirtualDeck(deck);
    setSelectedDeckId(deck.id);
    setSettings({ ...settings, deckId: deck.id, difficultyFilter: "all", subcategoryFilter: "" });
    dispatchFlow({ type: "choose-deck", teamActive: Boolean(teamSession) });
  };

  const toggleFavoriteDeck = (deckId: string) => {
    const next = favoriteDeckIds.includes(deckId)
      ? favoriteDeckIds.filter((id) => id !== deckId)
      : [...favoriteDeckIds, deckId];
    setFavoriteDeckIds(next);
    saveFavoriteDecks(next);
  };

  const updateClassroomOnly = (value: boolean) => {
    setClassroomOnly(value);
    saveClassroomOnly(value);
  };

  const playAgain = () => {
    prepareRound();
    startWhenLandscape(tiltModeEnabled && permission === "granted" ? "forehead-setup" : "countdown", "results");
  };

  const clearHistory = () => {
    clearRoundHistory();
    setHistory([]);
  };

  const startQuickGame = () => {
    setGameMode("quick");
    setTeamSession(null);
    goToScreen("decks");
  };

  const startTeamGame = (session: TeamSession) => {
    setGameMode("teams");
    setTeamSession(session);
    goToScreen("decks");
  };

  const quitTeamGame = () => goToScreen("home");

  const resetMotionDiagnostics = () => {
    resetCalibration();
    resetActions();
  };

  const closeMotionDiagnostics = () => {
    resetMotionDiagnostics();
    goToScreen("setup");
  };

  const cancelLandscapeGate = () => {
    void release();
    resetCalibration();
    dispatchFlow({ type: "cancel-landscape" });
  };

  const finishRound = (result: RoundResult) => {
    void release();
    const nextHistory = addRoundToHistory(result);
    setHistory(nextHistory);
    setRoundResult(result);
    if (teamSession) {
      const nextSession = addTeamRound(teamSession, result);
      setTeamSession(nextSession);
      dispatchFlow({ type: "round-ended", teamComplete: isTeamSessionComplete(nextSession) });
    } else {
      dispatchFlow({ type: "round-ended", teamComplete: false });
    }
  };

  const quitRound = () => {
    void release();
    resetActions();
    setRoundResult(null);
    goToScreen("setup");
  };

  return (
    <AppScreens
      screen={screen}
      customDecks={customDecks}
      importedDeckId={importedDeckId}
      selectedDeck={selectedDeck}
      settings={settings}
      motion={motion}
      tiltModeEnabled={tiltModeEnabled}
      gameMode={gameMode}
      teamSession={teamSession}
      roundResult={roundResult}
      history={history}
      favoriteDeckIds={favoriteDeckIds}
      classroomOnly={classroomOnly}
      gameNotice={gameNotice}
      frame={withPwaBanner}
      onClearHistory={clearHistory}
      onGoToScreen={goToScreen}
      onHomePlay={startQuickGame}
      onTeamStart={startTeamGame}
      onTeamQuit={quitTeamGame}
      onMotionReset={resetMotionDiagnostics}
      onMotionBack={closeMotionDiagnostics}
      onChooseDeck={chooseDeck}
      onChooseMixedDeck={chooseMixedDeck}
      onToggleFavorite={toggleFavoriteDeck}
      onClassroomOnlyChange={updateClassroomOnly}
      onSettingsChange={updateSettings}
      onStartRound={startRound}
      onContinueWithoutMotion={continueWithoutMotion}
      onCancelLandscape={cancelLandscapeGate}
      onBeginCountdown={beginCountdown}
      onCancelPreGame={cancelPreGame}
      onFinishCountdown={finishCountdown}
      onRoundEnd={finishRound}
      onQuitRound={quitRound}
      onPlayAgain={playAgain}
      onNextTeamRound={() => dispatchFlow({ type: "team-next-round" })}
      onDecksChange={setCustomDecks}
    />
  );
}

export default App;
