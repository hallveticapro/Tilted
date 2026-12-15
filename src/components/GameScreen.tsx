import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTimer } from "../hooks/useTimer";
import { dealCards } from "../services/dealCards";
import { getRoundCards } from "../services/roundSettings";
import { playCue, pulseForOutcome, startMusic } from "../services/audio";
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
  previousRounds?: readonly RoundResult[];
  teamId?: string;
  teamName?: string;
  playerName?: string;
}

const FEEDBACK_DURATION_MS = 500;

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
  previousRounds,
  teamId,
  teamName,
  playerName,
}: GameScreenProps) {
  const eligibleCards = useMemo(() => getRoundCards(deck, settings), [deck, settings]);
  const [cards, setCards] = useState(() => dealCards(eligibleCards, deck.id, previousRounds));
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

  const cardRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const pauseRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const wasPaused = useRef(false);

  const finishRound = useCallback(
    (outcomes = outcomesRef.current) => {
      if (finishedRef.current) {
        return;
      }

      finishedRef.current = true;
      onRoundEnd(
        buildRoundResult(deck, settings.durationSeconds, outcomes, {
          gameMode,
          teamId,
          teamName,
          playerName,
        }),
      );
    },
    [deck, gameMode, onRoundEnd, playerName, settings.durationSeconds, teamId, teamName],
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
      if (settings.vibrationEnabled) pulseForOutcome(outcome);
      if (settings.soundEnabled) playCue(outcome);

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
        setCards(dealCards(eligibleCards, deck.id, previousRounds, card.id));
        setCardIndex(0);
      } else {
        setCardIndex((current) => current + 1);
      }
    },
    [
      cardIndex,
      cards,
      eligibleCards,
      deck.id,
      previousRounds,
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

  useLayoutEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = 0;
  }, [cards, cardIndex, isPaused]);

  useLayoutEffect(() => {
    if (!showAnswer || !cardRef.current || !hintRef.current) return;
    const card = cardRef.current;
    card.focus({ preventScroll: true });
    const hintTop = hintRef.current.getBoundingClientRect().top - card.getBoundingClientRect().top;
    card.scrollTop += hintTop - card.clientTop - 8;
  }, [showAnswer]);

  useEffect(() => {
    if (isPaused) resumeRef.current?.focus({ preventScroll: true });
    else if (wasPaused.current) (pauseRef.current ?? menuRef.current)?.focus({ preventScroll: true });
    wasPaused.current = isPaused;
  }, [isPaused]);

  const undoLast = () => {
    if (!isPaused || feedback || finishedRef.current) return;
    const last = outcomesRef.current.pop();
    if (!last) return;
    if (outcomesRef.current.length === 0) resumeRef.current?.focus({ preventScroll: true });
    if (last.outcome === "correct") setScore((value) => value - 1);
    else setPassCount((value) => value - 1);
    setCards([last.card, ...cards.slice(cardIndex)]);
    setCardIndex(0);
    setShowAnswer(false);
  };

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
      } else if (event.key === "Escape" || (event.code === "Space" && !(event.target instanceof HTMLButtonElement))) {
        event.preventDefault();
        if (!feedback) togglePause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [recordOutcome, togglePause, feedback]);

  const currentCard: Card | undefined = cards[cardIndex];
  const promptLength = currentCard?.prompt.length ?? 0;
  const promptSizeClass =
    promptLength > 80
      ? "game-card__prompt--extra-long"
      : promptLength > 27
        ? "game-card__prompt--long"
        : "";
  const hasActiveMotion =
    settings.gameplayStyle === "forehead" && settings.motionEnabled && motionStatus === "calibrated";
  const showMenuButton = hasActiveMotion && !isPaused;
  const showActionPanel = !isPaused && (!hasActiveMotion || showControls);

  return (
    <main className="game-screen">
      {feedback && (
        <div className={`feedback-flash feedback-flash--${feedback}`} role="status">
          <strong><Icon name={feedback === "correct" ? "check" : "pass"} /> {feedback === "correct" ? "Correct!" : "Pass"}</strong>
        </div>
      )}
      <header className="game-topbar">
        <div className="game-hud">
          <div className={remainingSeconds <= 5 ? "game-hud__clock is-urgent" : "game-hud__clock"}>
            <Icon name="timer" />
            <span>Time</span>
            <strong>{remainingSeconds}</strong>
            <progress aria-hidden="true" value={remainingSeconds} max={settings.durationSeconds} />
          </div>
          <div>
            <Icon name="check" /><span>Score</span>
            <strong>{score}</strong>
          </div>
          <div>
            <Icon name="pass" /><span>Pass</span>
            <strong>{passCount}{settings.passLimit && <small>/{settings.passLimit}</small>}</strong>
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
            ref={menuRef}
            className="icon-button game-menu-button"
            type="button"
            aria-controls="optional-card-actions"
            aria-expanded={showControls}
            aria-label={showControls ? "Hide Controls" : "Show Controls"}
            onClick={() => setShowControls((current) => !current)}
          >
            <Icon name={showControls ? "close" : "tune"} />
          </button>
        )}
      </header>
      {notice && <p className="game-notice notice notice--warning">{notice}</p>}

      <section
        ref={cardRef}
        tabIndex={isPaused ? undefined : 0}
        aria-label="Current card"
        className={`game-card ${currentCard?.clue ? "game-card--with-clue" : ""}`}
        aria-live="polite"
        aria-atomic="true"
      >
        {isPaused ? (
          <div className="game-card__paused">
            <h1>Round Paused</h1>
            <div className="game-card__paused-actions">
              <button ref={resumeRef} className="button button--primary" type="button" onClick={togglePause}>
                <Icon name="play" /> Resume
              </button>
              {score + passCount > 0 && (
                <button className="button button--secondary" type="button" disabled={Boolean(feedback)} onClick={undoLast}>
                  <Icon name="history" /> Undo last
                </button>
              )}
              <button className="button button--danger" type="button" onClick={onQuit}>
                Quit Round
              </button>
            </div>
          </div>
        ) : (
          <div className="game-card__content">
            <p className="game-card__category">{currentCard?.category ?? deck.name}</p>
            <h1 className={`game-card__prompt ${promptSizeClass}`}>{currentCard?.prompt}</h1>
            {currentCard?.clue && <p className="game-card__clue">{currentCard.clue}</p>}
            {currentCard?.answer && (
              <div className="answer-reveal">
                {showAnswer ? (
                  <p ref={hintRef}>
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
          </div>
        )}
      </section>

      {showActionPanel && (
        <section id="optional-card-actions" className="game-actions" aria-label="Card Actions">
          <button
            className="game-action game-action--pass"
            type="button"
            aria-disabled={Boolean(feedback)}
            onClick={() => recordOutcome("pass")}
          >
            <Icon name="back" />
            Pass
          </button>
          <button ref={pauseRef} className="pause-button" type="button" disabled={Boolean(feedback)} onClick={togglePause}>
            <Icon name="pause" /> Pause
          </button>
          <button
            className="game-action game-action--correct"
            type="button"
            aria-disabled={Boolean(feedback)}
            onClick={() => recordOutcome("correct")}
          >
            Correct
            <Icon name="check" />
          </button>
        </section>
      )}
    </main>
  );
}
