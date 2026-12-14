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
      actions={
        <button className="button button--ghost" type="button" onClick={onCancel}>
          Cancel
        </button>
      }
    >
      <section className="rotate-card" aria-live="polite">
        <div className="rotate-card__phone" aria-hidden="true">
          <span />
        </div>
        <div>
          <h2>Rotate to landscape to start the round.</h2>
          <p>
            The wider view makes the word easier for teammates to read from across the room.
          </p>
          <p className="notice notice--warning rotate-card__notice">
            Screen not rotating? Disable Portrait Orientation Lock on iPhone or turn on
            Auto-rotate on Android, then turn the phone sideways again.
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
