import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { HomeScreen } from "./components/HomeScreen";
import { PwaBanner } from "./components/PwaBanner";
import { SharedDeckNotice } from "./components/SharedDeckNotice";
import { getIsPortrait, useLandscapeOrientation } from "./hooks/useLandscapeOrientation";
import { useMotionControls } from "./hooks/useMotionControls";
import { useRoundDisplay } from "./hooks/useRoundDisplay";
import { usePwaStatus } from "./hooks/usePwaStatus";
import { tiltThresholds } from "./services/roundSettings";
import { playCue, primeAudio, setVolume } from "./services/audio";
import {
  appFlowReducer,
  initialAppFlowState,
  type RoundStartDestination,
  type NavigationScreen,
} from "./services/appFlow";
import { CUSTOM_DECKS_KEY, loadCustomDecks, openDeckStorage } from "./services/deckStorage";
import { readSharedDeckFromLocation } from "./services/deckSharing";
import { useRoundHistory } from "./hooks/useRoundHistory";
import { addTeamRound, createRematch, isTeamSessionComplete } from "./services/teamSession";
import { canUseBrowserStorage } from "./services/safeStorage";
import {
  loadTiltEnabled,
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
  saveTiltEnabled,
  saveReverseTilt,
  saveClassroomOnly,
  saveFavoriteDecks,
  saveSensitivity,
  saveSoundEffects,
  saveVibration,
} from "./services/preferences";
import type { Deck, RoundResult, RoundSettings, TeamSession } from "./types";

function LoadFailure({ onGoToScreen }: { onGoToScreen: (screen: NavigationScreen) => void }) {
  return (
    <main className="screen screen--compact stack">
      <h1>Tilted couldn’t load the game</h1>
      <p>Connect to the internet and reload to finish downloading the game files.</p>
      <button type="button" className="button button--primary" onClick={() => window.location.reload()}>Reload Tilted</button>
      <button type="button" className="button" onClick={() => onGoToScreen("home")}>Home</button>
    </main>
  );
}

function App() {
  const [AppScreens, setAppScreens] = useState<typeof import("./components/AppScreens").default>();
  useEffect(() => {
    async function loadScreens() {
      try {
        const screens = await import("./components/AppScreens");
        setAppScreens(() => screens.default);
      } catch {
        setAppScreens(() => LoadFailure);
      }
    }
    void loadScreens();
  }, []);
  const [flow, dispatchFlow] = useReducer(appFlowReducer, initialAppFlowState);
  const { screen } = flow;
  const visibleScreen = screen === "home" || AppScreens ? screen : "loading";
  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
    document.scrollingElement?.scrollTo?.(0, 0);
  }, [visibleScreen]);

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
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const history = useRoundHistory();
  const [confirmTeamExit, setConfirmTeamExit] = useState(false);
  const [teamSession, setTeamSession] = useState<TeamSession | null>(null);
  const [gameNotice, setGameNotice] = useState<string | null>(null);
  const [sharedDeckImport, setSharedDeckImport] = useState(() => readSharedDeckFromLocation());
  const [settings, setSettings] = useState<RoundSettings>(() => {
    const motionEnabled = loadTiltEnabled();
    const sensitivityPreset = loadSensitivity();
    return {
      deckId: "",
      durationSeconds: 60,
      motionEnabled,
      reverseTilt: loadReverseTilt(),
      tiltThreshold: tiltThresholds[sensitivityPreset],
      sensitivityPreset,
      soundEnabled: loadSoundEffects(),
      soundVolume: loadVolume(),
      musicEnabled: loadMusic(),
      vibrationEnabled: loadVibration(),
      gameplayStyle: motionEnabled ? "forehead" : "review",
      difficultyFilter: "all",
      subcategoryFilter: "",
      cycleDeck: false,
      passLimit: null,
      fullscreenEnabled: false,
    };
  });
  const tiltModeEnabled = settings.gameplayStyle === "forehead" && settings.motionEnabled;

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
    const onHashChange = () => setSharedDeckImport(readSharedDeckFromLocation());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  const matchInProgress = Boolean(teamSession?.rounds.length && screen !== "team-results");
  const unsaved = screen === "game" || matchInProgress || history.pending > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const pwa = usePwaStatus(screen === "home" && history.pending === 0);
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
  const returnHome = () => {
    setConfirmTeamExit(false);
    setVirtualDeck(null);
    setRoundResult(null);
    setTeamSession(null);
    setImportedDeckId(undefined);
    dispatchFlow({ type: "go", screen: "home" });
  };
  const goToScreen = (nextScreen: NavigationScreen) => {
    cancelPermission();
    if (nextScreen === "home") {
      if (matchInProgress) setConfirmTeamExit(true);
      else returnHome();
      return;
    }
    if (nextScreen === "team-setup") {
      setTeamSession(null);
      setRoundResult(null);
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
      const library = openDeckStorage();
      const saved = library.save([...(library.initialDecks ?? []), sharedDeckImport.deck]);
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
      {confirmTeamExit && (
        <ConfirmDialog title="End this team game?" description="You’ll lose the current standings and roster. Completed rounds stay in Round History."
          confirmLabel="End Game" cancelLabel="Keep Playing" destructive onConfirm={returnHome} onCancel={() => setConfirmTeamExit(false)} />
      )}
      {showBanner && (screen !== "editor" || !storageAvailable) ? pwaBanner : null}
    </>
  );

  const updateSettings = (nextSettings: RoundSettings) => {
    cancelPermission();
    if (nextSettings.motionEnabled !== settings.motionEnabled) saveTiltEnabled(nextSettings.motionEnabled);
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

  const advanceStart = useCallback(() => dispatchFlow({ type: "advance-start" }), []);
  useEffect(() => {
    if (screen === "landscape-gate" && !isPortrait) advanceStart();
  }, [screen, isPortrait, advanceStart]);
  useEffect(() => {
    if (screen === "forehead-setup") beginForeheadSetup();
    if (screen === "countdown" && tiltModeEnabled && permission === "granted") startCalibration();
  }, [screen, beginForeheadSetup, startCalibration, permission, tiltModeEnabled]);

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

  const startWhenLandscape = (destination: RoundStartDestination) => {
    dispatchFlow({ type: "request-round-start", destination, isPortrait: getIsPortrait() });
  };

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
      startWhenLandscape("countdown");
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
    startWhenLandscape("forehead-setup");
  };

  const continueWithoutMotion = () => {
    cancelPermission();
    setSettings({ ...settings, gameplayStyle: "review", motionEnabled: false });
    prepareRound();
    startWhenLandscape("countdown");
  };

  const chooseDeck = (choice: string | Deck, practice = false) => {
    setImportedDeckId(undefined);
    setVirtualDeck(typeof choice === "string" ? null : choice);
    setSettings({
      ...settings,
      deckId: typeof choice === "string" ? choice : choice.id,
      difficultyFilter: "all",
      subcategoryFilter: "",
      ...(practice ? { cycleDeck: false, passLimit: null } : {}),
    });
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
    chooseDeck(deck);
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
    startWhenLandscape(tiltModeEnabled && permission === "granted" ? "forehead-setup" : "countdown");
  };

  const startQuickGame = () => {
    setTeamSession(null);
    goToScreen("decks");
  };

  const startTeamGame = (session: TeamSession) => {
    setTeamSession(session);
    goToScreen("decks");
  };

  const rematch = () => {
    if (!teamSession) return;
    setTeamSession(createRematch(teamSession));
    setRoundResult(null);
    dispatchFlow({ type: "choose-deck", teamActive: true });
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

  const finishRound = (result: RoundResult) => {
    void release();
    history.record(result);
    setRoundResult(result);
    const nextSession = teamSession && addTeamRound(teamSession, result);
    const teamComplete = Boolean(nextSession && isTeamSessionComplete(nextSession));
    if (nextSession) setTeamSession(nextSession);
    if (settings.soundEnabled) playCue(teamComplete ? "finale" : "finish");
    dispatchFlow({ type: "round-ended", teamComplete });
  };

  const quitRound = () => {
    void release();
    resetActions();
    setRoundResult(null);
    goToScreen("setup");
  };

  if (screen === "home") {
    return withPwaBanner(
      <HomeScreen
        offlineReady={pwa.offlineReady}
        onPlay={startQuickGame}
        soundEnabled={settings.soundEnabled}
        onToggleSound={() => updateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
        onTeamGame={() => goToScreen("team-setup")}
        onHistory={() => goToScreen("history")}
        onEditDecks={() => goToScreen("editor")}
        onHowToPlay={() => goToScreen("how-to-play")}
      />,
    );
  }

  if (!AppScreens) {
    return (
      <main className="screen screen--compact stack">
        <p role="status">Loading the game…</p>
        <button type="button" className="button" onClick={returnHome}>Back to menu</button>
      </main>
    );
  }

  return (
    <AppScreens
      screen={screen}
      customDecks={customDecks}
      importedDeckId={importedDeckId}
      virtualDeck={virtualDeck}
      settings={settings}
      motion={motion}
      tiltModeEnabled={tiltModeEnabled}
      gameMode={teamSession ? "teams" : "quick"}
      teamSession={teamSession}
      roundResult={roundResult}
      history={history}
      favoriteDeckIds={favoriteDeckIds}
      classroomOnly={classroomOnly}
      gameNotice={gameNotice}
      frame={withPwaBanner}
      onGoToScreen={goToScreen}
      onTeamStart={startTeamGame}
      onRematch={rematch}
      onTeamQuit={quitTeamGame}
      onMotionReset={resetMotionDiagnostics}
      onMotionBack={closeMotionDiagnostics}
      onChooseDeck={chooseDeck}
      onChooseMixedDeck={chooseMixedDeck}
      onPractice={(deck) => chooseDeck(deck, true)}
      onToggleFavorite={toggleFavoriteDeck}
      onClassroomOnlyChange={updateClassroomOnly}
      onSettingsChange={updateSettings}
      onStartRound={startRound}
      onContinueWithoutMotion={continueWithoutMotion}
      onAdvanceStart={advanceStart}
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
