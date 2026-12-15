import { PhoneArt } from "./PhoneArt";
import "../styles/play.css";
import { ScreenLayout } from "./ScreenLayout";

interface LandscapeGateScreenProps {
  onCancel: () => void;
  onContinue?: () => void;
}

export function LandscapeGateScreen({ onCancel, onContinue }: LandscapeGateScreenProps) {
  return (
    <ScreenLayout
      title="Turn your phone sideways"
      eyebrow="Landscape mode"
      compact
      className="rotate-screen"
      actions={
        <button className="button button--ghost" type="button" onClick={onCancel}>
          Cancel
        </button>
      }
    >
      <section className="panel rotate-card" aria-live="polite">
        <PhoneArt rotate />
        <div className="stack">
          <h2>Rotate to landscape to start the round.</h2>
          <p>
            Your teammates will have more room to read each clue.
          </p>
          <p className="notice notice--warning rotate-card__notice">
            Screen stuck? Disable Portrait Orientation Lock on iPhone or enable Auto-rotate on Android.
          </p>
          {onContinue && (
            <button className="button button--primary" type="button" onClick={onContinue}>
              Play in portrait
            </button>
          )}
        </div>
      </section>
    </ScreenLayout>
  );
}
