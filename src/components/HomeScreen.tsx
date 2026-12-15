import { useState } from "react";
import mascot from "../assets/mascot.svg";
import { AboutModal } from "./AboutModal";
import { Icon } from "./Icon";
import "../styles/home.css";

interface HomeScreenProps {
  onPlay: () => void;
  onTeamGame: () => void;
  onHistory: () => void;
  onEditDecks: () => void;
  onHowToPlay: () => void;
  soundEnabled?: boolean;
  offlineReady?: boolean;
  onToggleSound?: () => void;
}

function HomeArt() {
  return (
    <div className="home__art">
      <h1 className="wordmark" aria-label="Tilted">
        {"TILTED".split("").map((letter, index) => (
          <span aria-hidden="true" key={index}>{letter}</span>
        ))}
      </h1>
      <img className="home__mascot" src={mascot} width="804" height="536" alt="" fetchPriority="high" />
    </div>
  );
}

export function GameDownload({ failed = false, onBack }: { failed?: boolean; onBack: () => void }) {
  return (
    <main className="home home--download">
      <div className="home__stage">
        <HomeArt />
        <div className="home__download panel stack">
          {failed ? (
            <>
              <h2>Tilted couldn’t load the game</h2>
              <p>Check your connection, then reload to finish downloading the game.</p>
              <button type="button" className="button button--primary" onClick={() => window.location.reload()}>Reload Tilted</button>
            </>
          ) : (
            <p className="home__loading" role="status"><Icon name="cards" />Loading the game…</p>
          )}
          <button type="button" className="button" onClick={onBack}><Icon name="back" />{failed ? "Home" : "Back to menu"}</button>
        </div>
      </div>
    </main>
  );
}

export function HomeScreen({
  onPlay, onTeamGame, onHistory, onEditDecks, onHowToPlay, soundEnabled, onToggleSound, offlineReady,
}: HomeScreenProps) {
  const [showAbout, setShowAbout] = useState(false);

  return (
    <>
      <main className="home">
        <div className="home__tools">
          {onToggleSound && (
            <button type="button" className="icon-button" aria-label={soundEnabled ? "Mute sound" : "Enable sound"}
              onClick={onToggleSound}>
              <Icon name={soundEnabled ? "sound" : "mute"} />
            </button>
          )}
          <button type="button" className="icon-button" aria-label="About Tilted" onClick={() => setShowAbout(true)}>
            <Icon name="info" />
          </button>
        </div>
        <div className="home__stage">
          <HomeArt />
          <section className="home__menu" aria-label="Main menu">
            <p className="home__tagline">You guess. Your team gives the clues.</p>
            <button className="mode-button mode-button--quick" type="button" onClick={onPlay} aria-label="Quick Round">
              <span className="mode-button__icon"><Icon name="bolt" /></span>
              <span>Quick Round<small>Jump in with one team</small></span>
              <Icon name="arrow" />
            </button>
            <button className="mode-button mode-button--team" type="button" onClick={onTeamGame} aria-label="Team Game">
              <span className="mode-button__icon"><Icon name="team" /></span>
              <span>Team Game<small>Take turns and keep score</small></span>
              <Icon name="arrow" />
            </button>
            <button className="home__workshop" type="button" onClick={onEditDecks}>
              <Icon name="cards" /> Create/Edit Decks
            </button>
            <div className="home__links">
              <button type="button" onClick={onHowToPlay}><Icon name="guide" /> How to Play</button>
              <button type="button" onClick={onHistory}><Icon name="history" /> Round History</button>
            </div>
          </section>
        </div>
      </main>
      {showAbout && <AboutModal offlineReady={offlineReady} onClose={() => setShowAbout(false)} />}
    </>
  );
}
