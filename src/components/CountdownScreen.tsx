import { useEffect, useRef, useState } from "react";
import { playCue } from "../services/audio";

interface CountdownScreenProps {
  soundEnabled: boolean;
  reverseTilt: boolean;
  showTiltHint: boolean;
  onComplete: () => void;
  onCancel: () => void;
}

export function CountdownScreen({ soundEnabled, reverseTilt, showTiltHint, onComplete, onCancel }: CountdownScreenProps) {
  const [countdown, setCountdown] = useState(3);
  const completedRef = useRef(false);
  const lastCue = useRef(0);

  useEffect(() => {
    if (soundEnabled && lastCue.current !== countdown) {
      lastCue.current = countdown;
      playCue("count");
    }
  }, [countdown, soundEnabled]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (countdown > 1) {
        setCountdown((current) => current - 1);
        return;
      }

      if (!completedRef.current) {
        completedRef.current = true;
        if (soundEnabled) playCue("start");
        onComplete();
      }
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [countdown, onComplete, soundEnabled]);

  return (
    <main className="countdown-screen">
      <button className="button button--ghost countdown-screen__cancel" type="button" onClick={onCancel}>
        Cancel
      </button>
      <section className="countdown-card" aria-live="polite">
        <h1>Ready?</h1>
        <strong key={countdown}>{countdown}</strong>
        {showTiltHint ? (
          <small>
            Hold Steady. {reverseTilt ? "Down = Pass. Up = Correct." : "Down = Correct. Up = Pass."}
          </small>
        ) : <small>Tap Pass or Correct when the word appears.</small>}
      </section>
    </main>
  );
}
