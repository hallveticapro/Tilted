import { useEffect } from "react";
import { playCue, vibrate } from "../services/audio";
import { PhoneArt } from "./PhoneArt";

interface ForeheadSetupScreenProps {
  movementDetected: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  onReady: () => void;
  onCancel: () => void;
}

export function ForeheadSetupScreen({
  movementDetected,
  soundEnabled,
  vibrationEnabled,
  onReady,
  onCancel,
}: ForeheadSetupScreenProps) {
  useEffect(() => {
    if (!movementDetected) {
      return;
    }

    if (soundEnabled) {
      playCue("ready");
    }
    if (vibrationEnabled) vibrate([55, 45, 55]);
    const timeoutId = window.setTimeout(onReady, 700);
    return () => window.clearTimeout(timeoutId);
  }, [movementDetected, onReady, soundEnabled, vibrationEnabled]);

  return (
    <main className="forehead-screen">
      <button className="button button--ghost forehead-screen__cancel" type="button" onClick={onCancel}>
        Cancel
      </button>
      <section className="forehead-card" aria-live="polite">
        <PhoneArt />
        <div className="stack">
          <h1>{movementDetected ? "Ready?" : "Place on Forehead"}</h1>
          <p>
            {movementDetected
              ? "Hold still for the countdown."
              : "Hold the phone sideways with the screen facing your teammates."}
          </p>
          {!movementDetected && (
            <button className="button button--secondary" type="button" onClick={onReady}>
              I&apos;m Ready
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
