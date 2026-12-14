import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTimer } from "../hooks/useTimer";
import { getRoundCards } from "../services/roundSettings";
import { playCue, playOutcomeSound, startMusic, vibrate } from "../services/audio";
import type {
  Card,
  CardOutcome,
  Deck,
  MotionStatus,
  RoundCardResult,
  RoundResult,
  RoundSettings,
  TiltAction,
  GameMode,
} from "../types";
import { Icon } from "./Icon";
import { createId } from "../utils/id";

interface GameScreenProps {
  deck: Deck;
  settings: RoundSettings;
  motionStatus: MotionStatus;
  motionAction: TiltAction | null;
  onRoundEnd: (result: RoundResult) => void;
  onQuit: () => void;
  onToggleSound?: () => void;
  notice?: string | null;
  gameMode?: GameMode;
  teamId?: string;
  teamName?: string;
  playerName?: string;
}

const FEEDBACK_DURATION_MS = 500;

export function shuffleCards<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function buildRoundResult(
  deck: Deck,
  durationSeconds: number,
  outcomes: RoundCardResult[],
  context: { gameMode?: GameMode; teamId?: string; teamName?: string; playerName?: string } = {},
): RoundResult {
  return {
    id: createId("round"),
    completedAt: new Date().toISOString(),
    deckId: deck.id,
    deckName: deck.name,
    durationSeconds,
    gameMode: context.gameMode ?? "quick",
    teamId: context.teamId,
    teamName: context.teamName,
    playerName: context.playerName,
    outcomes,
    correctCards: outcomes.filter(({ outcome }) => outcome === "correct").map(({ card }) => card),
    passedCards: outcomes.filter(({ outcome }) => outcome === "pass").map(({ card }) => card),
  };
}

export function GameScreen({
  deck,
  settings,
  motionStatus,
  motionAction,
  onRoundEnd,
  onQuit,
  onToggleSound,
  notice,
  gameMode = "quick",
  teamId,
  teamName,
  playerName,
}: GameScreenProps) {
  const eligibleCards = useMemo(() => getRoundCards(deck, settings), [deck, settings]);
  const [cards, setCards] = useState(() => shuffleCards(eligibleCards));
  const [cardIndex, setCardIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [passCount, setPassCount] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [feedback, setFeedback] = useState<CardOutcome | null>(null);
  const outcomesRef = useRef<RoundCardResult[]>([]);
  const finishedRef = useRef(false);
  const handledMotionActionRef = useRef(0);
  const feedbackTimeoutRef = useRef<number | null>(null);
  const inputLockedRef = useRef(false);

  const finishRound = useCallback(
    (outcomes = outcomesRef.current) => {
      if (finishedRef.current) {
        return;
      }

      finishedRef.current = true;
      if (settings.soundEnabled) playCue("finish");
      onRoundEnd(
        buildRoundResult(deck, settings.durationSeconds, outcomes, {
          gameMode,
          teamId,
          teamName,
          playerName,
        }),
      );
    },
    [deck, gameMode, onRoundEnd, playerName, settings.durationSeconds, settings.soundEnabled, teamId, teamName],
  );

  const { remainingSeconds, isPaused, togglePause, canScore } = useTimer({
    durationSeconds: settings.durationSeconds,
    onExpire: finishRound,
  });

  useEffect(() => {
    if (isPaused || !settings.soundEnabled || !settings.musicEnabled) return;
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      if (!document.hidden && canScore()) stop = startMusic();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      stop?.();
    };
  }, [canScore, isPaused, settings.musicEnabled, settings.soundEnabled]);

  useEffect(() => {
    if (settings.soundEnabled && remainingSeconds > 0 && remainingSeconds <= 5) playCue("tick");
  }, [remainingSeconds, settings.soundEnabled]);

  const recordOutcome = useCallback(
    (outcome: CardOutcome) => {
      if (finishedRef.current || !canScore() || inputLockedRef.current) {
        return;
      }
      inputLockedRef.current = true;

      const card = cards[cardIndex];
      if (!card) {
        finishRound();
        return;
      }

      outcomesRef.current.push({ card, outcome });
      setFeedback(outcome);
      setShowAnswer(false);
      if (settings.vibrationEnabled) vibrate(outcome === "correct" ? 55 : [30, 35, 30]);
      if (settings.soundEnabled) {
        playOutcomeSound(outcome);
      }

      if (outcome === "correct") {
        setScore((current) => current + 1);
      } else {
        setPassCount((current) => current + 1);
      }

      const reachedPassLimit =
        outcome === "pass" &&
        settings.passLimit !== null &&
        passCount + 1 >= settings.passLimit;
      const deckFinished = cardIndex + 1 >= cards.length;
      const roundFinished = reachedPassLimit || (deckFinished && !settings.cycleDeck);
      feedbackTimeoutRef.current = window.setTimeout(() => {
        feedbackTimeoutRef.current = null;
        if (roundFinished) {
          finishRound();
        } else {
          setFeedback(null);
          inputLockedRef.current = false;
        }
      }, FEEDBACK_DURATION_MS);

      if (roundFinished) return;
      if (deckFinished) {
        const next = shuffleCards(eligibleCards);
        if (next.length > 1 && next[0].id === card.id) {
          const swap = 1 + Math.floor(Math.random() * (next.length - 1));
          [next[0], next[swap]] = [next[swap], next[0]];
        }
        setCards(next);
        setCardIndex(0);
      } else {
        setCardIndex((current) => current + 1);
      }
    },
    [
      cardIndex,
      cards,
      eligibleCards,
      finishRound,
      canScore,
      passCount,
      settings.cycleDeck,
      settings.passLimit,
      settings.soundEnabled,
      settings.vibrationEnabled,
    ],
  );

  useEffect(
    () => () => {
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!motionAction || motionAction.id === handledMotionActionRef.current) {
      return;
    }

    handledMotionActionRef.current = motionAction.id;
    recordOutcome(motionAction.outcome);
  }, [motionAction, recordOutcome]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (event.target instanceof HTMLElement && event.target.matches("input, select, textarea, [contenteditable]")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        recordOutcome("correct");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        recordOutcome("pass");
      } else if (event.code === "Space" || event.key === "Escape") {
        event.preventDefault();
        togglePause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [recordOutcome, togglePause]);

  const currentCard: Card | undefined = cards[cardIndex];
  const promptLength = currentCard?.prompt.length ?? 0;
  const promptSizeClass =
    promptLength > 80
      ? "game-card__prompt--extra-long"
      : promptLength > 48
        ? "game-card__prompt--long"
        : "";
  const hasActiveMotion =
    settings.gameplayStyle === "forehead" && settings.motionEnabled && motionStatus === "calibrated";
  const showMenuButton = hasActiveMotion && !isPaused;
  const showActionPanel = !isPaused && (!hasActiveMotion || showControls);

  return (
    <main
      className={`game-screen ${showActionPanel ? "game-screen--actions-visible" : ""} ${
        feedback ? `game-screen--${feedback}` : ""
      }`}
    >
      {feedback && (
        <div className={`feedback-flash feedback-flash--${feedback}`} role="status">
          <strong>{feedback === "correct" ? "Correct!" : "Pass"}</strong>
        </div>
      )}
      <header className="game-topbar">
        <div className="game-hud">
          <div>
            <span>Time</span>
            <strong>{remainingSeconds}</strong>
          </div>
          <div>
            <span>Score</span>
            <strong>{score}</strong>
          </div>
          <div>
            <span>Pass</span>
            <strong>{passCount}</strong>
          </div>
        </div>
        {onToggleSound && (!hasActiveMotion || isPaused || showControls) && (
          <button type="button" className="icon-button" onClick={onToggleSound}
            aria-label={settings.soundEnabled ? "Mute sound" : "Enable sound"}>
            <Icon name={settings.soundEnabled ? "sound" : "mute"} />
          </button>
        )}
        {showMenuButton && (
          <button
            className="game-menu-button"
            type="button"
            aria-controls="optional-card-actions"
            aria-expanded={showControls}
            aria-label={showControls ? "Hide Controls" : "Show Controls"}
            onClick={() => setShowControls((current) => !current)}
          >
            <span className="game-menu-button__icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        )}
      </header>
      {notice && <p className="game-notice notice notice--warning">{notice}</p>}

      <section className={`game-card ${currentCard?.clue ? "game-card--with-clue" : ""}`} aria-live="polite">
        {isPaused ? (
          <div className="game-card__paused">
            <p>Round Paused</p>
            <div className="game-card__paused-actions">
              <button className="button button--primary" type="button" onClick={togglePause}>
                Resume
              </button>
              <button className="button button--danger" type="button" onClick={onQuit}>
                Quit Round
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="game-card__category">{currentCard?.category ?? deck.name}</p>
            <h1 className={`game-card__prompt ${promptSizeClass}`}>{currentCard?.prompt}</h1>
            {currentCard?.clue && <p className="game-card__clue">{currentCard.clue}</p>}
            {currentCard?.answer && (
              <div className="answer-reveal">
                {showAnswer ? (
                  <p>
                    Hint: <strong>{currentCard.answer}</strong>
                  </p>
                ) : (
                  <button
                    className="button button--ghost button--small"
                    type="button"
                    onClick={() => setShowAnswer(true)}
                  >
                    Reveal Hint
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {showActionPanel && (
        <section id="optional-card-actions" className="game-actions" aria-label="Card Actions">
          <button
            className="game-action game-action--pass"
            type="button"
            onClick={() => recordOutcome("pass")}
          >
            <span aria-hidden="true">←</span>
            Pass
          </button>
          <button className="pause-button" type="button" onClick={togglePause}>
            Pause
          </button>
          <button
            className="game-action game-action--correct"
            type="button"
            onClick={() => recordOutcome("correct")}
          >
            Correct
            <span aria-hidden="true">→</span>
          </button>
        </section>
      )}
    </main>
  );
}
