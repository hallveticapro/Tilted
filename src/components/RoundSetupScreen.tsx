import { useState } from "react";
import type { Deck, RoundSettings } from "../types";
import { getRoundCards, tiltThresholds } from "../services/roundSettings";
import { playCue, primeAudio, setVolume } from "../services/audio";
import { Icon } from "./Icon";
import "../styles/setup.css";
import { ScreenLayout } from "./ScreenLayout";

interface RoundSetupScreenProps {
  deck: Deck;
  settings: RoundSettings;
  motionError: string | null;
  requestingPermission?: boolean;
  onSettingsChange: (settings: RoundSettings) => void;
  onStartRound: () => void;
  onContinueWithoutMotion: () => void;
  onChooseDeck: () => void;
  onTestMotion: () => void;
}

const durations: RoundSettings["durationSeconds"][] = [30, 60, 90, 120];
export function RoundSetupScreen({
  deck,
  settings,
  motionError,
  requestingPermission,
  onSettingsChange,
  onStartRound,
  onContinueWithoutMotion,
  onChooseDeck,
  onTestMotion,
}: RoundSetupScreenProps) {
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const previewSound = async () => {
    setVolume(settings.soundVolume ?? 75);
    const ready = await primeAudio();
    setAudioUnavailable(!ready);
    if (ready) playCue("preview");
  };
  const update = (partial: Partial<RoundSettings>) =>
    onSettingsChange({ ...settings, ...partial });
  const subcategories = Array.from(
    new Set(deck.cards.map(({ category }) => category).filter((category): category is string => Boolean(category))),
  );
  const eligibleCardCount = getRoundCards(deck, settings).length;
  const tiltOn = settings.gameplayStyle === "forehead" && settings.motionEnabled;

  return (
    <ScreenLayout
      title="Round Setup"
      eyebrow={deck.name}
      compact
      className="round-setup"
      actions={
        <button className="button button--ghost" type="button" onClick={onChooseDeck}>
          <Icon name="back" /> Change Deck
        </button>
      }
    >
      <section className="panel stack">
        <div>
          <h2>Play Style</h2>
          <div className="segmented-control segmented-control--two" role="group" aria-label="Play Style">
            <button
              aria-pressed={tiltOn}
              className={tiltOn ? "is-selected" : ""}
              type="button"
              onClick={() => update({ gameplayStyle: "forehead", motionEnabled: true })}
            >
              <Icon name="phone" /> Tilt On
            </button>
            <button
              aria-pressed={!tiltOn}
              className={!tiltOn ? "is-selected" : ""}
              type="button"
              onClick={() => update({ gameplayStyle: "review", motionEnabled: false })}
            >
              <Icon name="tap" /> Tilt Off
            </button>
          </div>
          <p className="style-guide">
            {tiltOn
              ? settings.reverseTilt ? "Tilt up for Correct, down to Pass." : "Tilt down for Correct, up to Pass."
              : "Tap Pass or Correct, or use the left and right arrow keys."}
          </p>
        </div>
        <div>
          <h2>Round Length</h2>
          <div className="segmented-control" role="group" aria-label="Round Length">
            {durations.map((duration) => (
              <button
                aria-pressed={settings.durationSeconds === duration}
                className={settings.durationSeconds === duration ? "is-selected" : ""}
                key={duration}
                type="button"
                onClick={() => update({ durationSeconds: duration })}
              >
                {duration}s
              </button>
            ))}
          </div>
        </div>
        <div className="feedback-toggles">
          <label className="toggle-row">
            <Icon name={settings.soundEnabled ? "sound" : "mute"} />
            <strong>Sound Effects</strong>
            <input aria-label="Use Sound Effects" type="checkbox" checked={settings.soundEnabled}
              onChange={(event) => update({ soundEnabled: event.target.checked })} />
          </label>
          <label className="toggle-row">
            <Icon name="vibrate" />
            <strong>Vibration</strong>
            <input aria-label="Use Vibration" type="checkbox" checked={settings.vibrationEnabled}
              onChange={(event) => update({ vibrationEnabled: event.target.checked })} />
          </label>
        </div>

        <button
          className="advanced-settings-toggle"
          type="button"
          aria-expanded={showAdvancedSettings}
          aria-controls="advanced-round-settings"
          onClick={() => setShowAdvancedSettings((current) => !current)}
        >
          <Icon name="tune" /> Advanced Settings
          <Icon name={showAdvancedSettings ? "less" : "add"} />
        </button>

        {showAdvancedSettings && (
          <section className="advanced-settings-panel stack" id="advanced-round-settings">
            <section className="setup-audio">
              <h2>Round Audio</h2>
              <label className="toggle-row">
                <span><strong>Background Music</strong>
                  <small>{settings.soundEnabled ? "A quiet beat while the clock runs." : "Turn on Sound Effects to hear music and cues."}</small>
                </span>
                <input type="checkbox" aria-label="Background Music" disabled={!settings.soundEnabled}
                  checked={settings.musicEnabled ?? false} onChange={(event) => update({ musicEnabled: event.target.checked })} />
              </label>
              <div className="volume-control">
                <label>
                  <span className="field-label">Volume · {settings.soundVolume ?? 75}%</span>
                  <input type="range" min="5" max="100" step="5" aria-label="Volume"
                    aria-valuetext={`${settings.soundVolume ?? 75}%`} disabled={!settings.soundEnabled}
                    value={settings.soundVolume ?? 75} onChange={(event) => update({ soundVolume: event.target.valueAsNumber })} />
                </label>
                <button className="button button--small" type="button" disabled={!settings.soundEnabled} onClick={previewSound}>
                  <Icon name="sound" /> Test sound
                </button>
              </div>
              {audioUnavailable && <p role="status" className="notice notice--warning">This browser blocked audio. You can keep playing with visual cues.</p>}
            </section>
            {tiltOn && (
              <p className="muted motion-start-note">
                Motion access will be requested when you start. Try a practice tilt to check your directions.
              </p>
            )}
            {tiltOn && (
              <label className="toggle-row">
                <span>
                  <strong>Reverse Tilt Directions</strong>
                  <small>Down becomes Pass and up becomes Correct.</small>
                </span>
                <input
                  aria-label="Reverse Tilt Directions"
                  type="checkbox"
                  checked={settings.reverseTilt}
                  onChange={(event) => update({ reverseTilt: event.target.checked })}
                />
              </label>
            )}
            {tiltOn && (
              <button className="button button--secondary" type="button" onClick={onTestMotion}>
                Test Motion Controls
              </button>
            )}
            <label className="toggle-row">
              <span>
                <strong>Fullscreen During Rounds</strong>
                <small>Use the largest stable view when this browser supports fullscreen.</small>
              </span>
              <input
                aria-label="Use Fullscreen During Rounds"
                type="checkbox"
                checked={settings.fullscreenEnabled}
                onChange={(event) => update({ fullscreenEnabled: event.target.checked })}
              />
            </label>
            {tiltOn && (
              <div>
                <h2>Tilt Sensitivity</h2>
                <div className="segmented-control segmented-control--three" role="group" aria-label="Tilt Sensitivity">
                  {(Object.keys(tiltThresholds) as RoundSettings["sensitivityPreset"][]).map((preset) => (
                    <button
                      aria-pressed={settings.sensitivityPreset === preset}
                      className={settings.sensitivityPreset === preset ? "is-selected" : ""}
                      key={preset}
                      type="button"
                      onClick={() => update({ sensitivityPreset: preset, tiltThreshold: tiltThresholds[preset] })}
                    >
                      {preset[0].toUpperCase() + preset.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <h2>Card Filters</h2>
              <div className="setup-grid">
                <label>
                  <span className="field-label">Difficulty</span>
                  <select
                    value={settings.difficultyFilter}
                    onChange={(event) => update({ difficultyFilter: event.target.value as RoundSettings["difficultyFilter"] })}
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </label>
                {subcategories.some((label) => label.length > 16) ? (
                  <details className="subcategory-filter">
                    <summary><span className="field-label">Subcategory</span>
                      {settings.subcategoryFilter || "All Subcategories"}
                    </summary>
                    <fieldset className="subcategory-options">
                      <legend className="field-label">Subcategory</legend>
                      {["", ...subcategories].map((name) => (
                        <label key={name}>
                          <input type="radio" name="subcategory" checked={settings.subcategoryFilter === name}
                            onChange={() => update({ subcategoryFilter: name })} />
                          <span>{name || "All Subcategories"}</span>
                        </label>
                      ))}
                    </fieldset>
                  </details>
                ) : <label>
                  <span className="field-label">Subcategory</span>
                  <select value={settings.subcategoryFilter} onChange={(event) => update({ subcategoryFilter: event.target.value })}>
                    <option value="">All Subcategories</option>
                    {subcategories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </label>}
              </div>
              <p className="muted setup-note" aria-live="polite">{eligibleCardCount} matching {eligibleCardCount === 1 ? "card" : "cards"} available.</p>
            </div>
            <label className="toggle-row">
              <span>
                <strong>Cycle Cards If Needed</strong>
                <small>Shuffle and reuse the deck if the team reaches the end before time expires.</small>
              </span>
              <input
                aria-label="Cycle Cards If Needed"
                type="checkbox"
                checked={settings.cycleDeck}
                onChange={(event) => update({ cycleDeck: event.target.checked })}
              />
            </label>
            <label>
              <span className="field-label">Optional Pass Limit</span>
              <select value={settings.passLimit ?? ""} onChange={(event) => update({ passLimit: event.target.value ? Number(event.target.value) : null })}>
                <option value="">No Pass Limit</option>
                <option value="3">3 Passes</option>
                <option value="5">5 Passes</option>
                <option value="10">10 Passes</option>
              </select>
            </label>
          </section>
        )}

        {eligibleCardCount === 0 && (
          <div className="notice notice--warning stack" role="alert">
            <p>No cards match the current filters.</p>
            <button type="button" className="button button--small" onClick={() => update({ difficultyFilter: "all", subcategoryFilter: "" })}>Reset filters</button>
          </div>
        )}
        {motionError && (
          <div className="notice notice--warning stack" role="alert">
            <p>{motionError}</p>
            {settings.motionEnabled && (
              <button className="button button--secondary" type="button" disabled={eligibleCardCount === 0} onClick={onContinueWithoutMotion}>
                Continue With Buttons
              </button>
            )}
          </div>
        )}
        <button className="button button--primary button--large" type="button" disabled={eligibleCardCount === 0 || requestingPermission} onClick={onStartRound}>
          <Icon name="play" />{requestingPermission ? "Waiting for permission…" : "Start Round"}
        </button>
      </section>
    </ScreenLayout>
  );
}
