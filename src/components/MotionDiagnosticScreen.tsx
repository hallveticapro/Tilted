import { useEffect } from "react";
import type { MotionPermission, MotionStatus, OrientationSample, RoundSettings, TiltAction } from "../types";
import { playOutcomeSound, primeAudio, setVolume, vibrate } from "../services/audio";
import { Icon } from "./Icon";
import { ScreenLayout } from "./ScreenLayout";

interface MotionDiagnosticScreenProps {
  settings: Pick<RoundSettings, "reverseTilt" | "tiltThreshold" | "soundEnabled" | "soundVolume" | "vibrationEnabled">;
  permission: MotionPermission;
  status: MotionStatus;
  sample: OrientationSample | null;
  baseline: OrientationSample | null;
  action: TiltAction | null;
  error: string | null;
  onEnable: () => Promise<boolean>;
  onStartCalibration: () => void;
  onFinishCalibration: () => boolean;
  onReset: () => void;
  onBack: () => void;
}

const permissionLabels: Record<MotionPermission, string> = {
  idle: "Not requested", requesting: "Waiting for you", granted: "Allowed",
  denied: "Blocked", unavailable: "Unavailable", error: "Request failed",
};

export function MotionDiagnosticScreen({
  settings: { reverseTilt, tiltThreshold, soundEnabled, soundVolume, vibrationEnabled },
  permission, status, sample, baseline, action, error, onEnable,
  onStartCalibration, onFinishCalibration, onReset, onBack,
}: MotionDiagnosticScreenProps) {
  const calibrating = status === "calibrating";
  useEffect(() => {
    if (!calibrating) return;
    const timer = window.setTimeout(onFinishCalibration, 1500);
    return () => window.clearTimeout(timer);
  }, [calibrating, onFinishCalibration]);

  useEffect(() => {
    if (!action) return;
    if (soundEnabled) playOutcomeSound(action.outcome);
    if (vibrationEnabled) vibrate(action.outcome === "correct" ? 55 : [30, 35, 30]);
  }, [action, soundEnabled, vibrationEnabled]);

  const calibrate = () => {
    if (soundEnabled) {
      setVolume(soundVolume ?? 75);
      void primeAudio();
    }
    onStartCalibration();
  };
  const unavailable = permission === "unavailable";
  const enabled = permission === "granted";
  const angle = baseline && sample ? sample.axisValue - baseline.axisValue : 0;
  const marker = Math.max(10, Math.min(290, 150 + 92 * angle / tiltThreshold));
  const instruction = unavailable ? "Choose Tilt Off in Round Setup to play with buttons."
    : !enabled ? "Enable motion to practice without starting a round."
    : calibrating ? "Hold steady while we find your starting angle."
    : !baseline ? "Hold the phone sideways, screen facing your teammates. Tap Calibrate Neutral."
    : "Tilt to either end. Hold briefly, then return to center.";
  const gesture = action ? action.outcome === "correct" ? "Correct!" : "Pass" : null;

  return (
    <ScreenLayout title="Test Motion" eyebrow="Tilt practice" compact className="motion-test"
      actions={<button className="button button--ghost" type="button" onClick={onBack}>Done</button>}>
      <section className="panel stack">
        <div className="motion-guide">
          <p className="motion-guide__result" role="status">
            {gesture || (calibrating ? "Hold steady…" : baseline ? "Try a tilt" : "Find your angle")}
          </p>
          <p>{instruction}</p>
        </div>
        <div className="motion-meter">
          <div className="motion-meter__labels">
            <span>Tilt down<strong>{reverseTilt ? "Pass" : "Correct"}</strong></span>
            <span>Tilt up<strong>{reverseTilt ? "Correct" : "Pass"}</strong></span>
          </div>
          <svg viewBox="0 0 300 30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="7" width="296" height="16" rx="8" fill="var(--white)" />
            <path d="M58 7H10a8 8 0 0 0 0 16h48Z" fill={reverseTilt ? "var(--pink)" : "var(--mint)"} />
            <path d="M242 7h48a8 8 0 0 1 0 16h-48Z" fill={reverseTilt ? "var(--mint)" : "var(--pink)"} />
            <path d="M150 5v20M104 12v6m92-6v6" />
            <circle cx={marker} cy="15" r="9" fill="var(--gold)" />
            <circle cx={marker} cy="15" r="3" fill="currentColor" />
          </svg>
        </div>
        {error && <p className="notice notice--warning" role="alert">{error}</p>}
        {!unavailable && <div className="button-row">
          {!enabled && <button className="button button--primary" type="button" disabled={permission === "requesting"} onClick={() => void onEnable()}>
            <Icon name="phone" /> Enable Motion
          </button>}
          {enabled && <button className="button button--primary" type="button" disabled={calibrating} onClick={calibrate}>
            {calibrating ? "Hold Steady…" : "Calibrate Neutral"}
          </button>}
          {enabled && <button className="button button--secondary" type="button" onClick={onReset}>Reset</button>}
        </div>}
        <dl className="diagnostic-grid">
          <div><dt>Permission</dt><dd>{permissionLabels[permission]}</dd></div>
          <div><dt>Current angle</dt><dd>{sample ? `${sample.axisValue.toFixed(1)}°` : "No reading"}</dd></div>
          <div><dt>Neutral angle</dt><dd>{baseline ? `${baseline.axisValue.toFixed(1)}°` : "Not set"}</dd></div>
          <div><dt>Tilt needed</dt><dd>{tiltThreshold}°</dd></div>
        </dl>
      </section>
    </ScreenLayout>
  );
}
