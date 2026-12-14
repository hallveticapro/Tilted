import { ScreenLayout } from "./ScreenLayout";
import { Icon } from "./Icon";
import "../styles/recaps.css";

interface HowToPlayScreenProps {
  onBack: () => void;
}

export function HowToPlayScreen({ onBack }: HowToPlayScreenProps) {
  return (
    <ScreenLayout title="How to Play" eyebrow="Big clues. Quick guesses." className="guide-screen"
      actions={<button className="button button--ghost" type="button" onClick={onBack}><Icon name="back" />Home</button>}>
      <p className="guide-intro">A word on your forehead. A room full of clues. How many can you get?</p>
      <ol className="guide-steps">
        <li><span className="guide-step-number">1</span><div className="guide-step-art guide-step-art--cards"><Icon name="cards" /></div><h2>Pick your deck</h2><p>Choose a topic everyone knows and a round length. Try an Education deck for a classroom warm-up.</p></li>
        <li><span className="guide-step-number">2</span><div className="guide-step-art guide-step-art--phone"><Icon name="phone" /></div><h2>Find your guesser</h2><p>With <strong>Tilt On</strong>, turn the phone sideways and hold it on your forehead. Let your team see the word. Hold still for 3, 2, 1.</p></li>
        <li><span className="guide-step-number">3</span><div className="guide-step-art guide-step-art--team"><Icon name="team" /></div><h2>Give great clues</h2><p>Help the guesser without saying the word or any part of it. Every correct guess earns a point. Stuck? Pass and keep going.</p></li>
      </ol>
      <div className="guide-modes">
        <section className="panel guide-mode">
          <p className="eyebrow">The forehead game</p><h2>Tilt On</h2><p>Tap <strong>Start Round</strong> and allow motion access if your browser asks. Look at your teammates and guess from their clues.</p>
          <div className="guide-tilts"><div><Icon name="check" /><strong>Tilt down</strong><span>Correct</span></div><div><Icon name="pass" /><strong>Tilt up</strong><span>Pass</span></div></div>
          <p className="guide-mode__note">Return to your starting position between tilts. Reverse the directions in Advanced Settings if that feels more natural.</p>
        </section>
        <section className="panel guide-mode">
          <p className="eyebrow">For tables & classrooms</p><h2>Tilt Off</h2><p>Use touch or keyboard controls without motion access. Keep the screen facing the clue-givers, or use it together for a review round.</p>
          <div className="guide-keyboard"><span><kbd>→</kbd> Correct</span><span><kbd>←</kbd> Pass</span><span><kbd>Space</kbd> Pause / resume</span></div>
          <p className="guide-mode__note">Button controls stay visible. In a tilt round, open the menu to reveal them or pause the game.</p>
        </section>
      </div>
      <section className="guide-extras">
        <div><Icon name="team" /><div><h2>Make it a team night</h2><p><strong>Team Game</strong> keeps scores and rotates teams. Add optional player names to rotate guessers. Play equal turns for every team, or race to a target score.</p></div></div>
        <div><Icon name="phone" /><div><h2>Keep it close</h2><p>On iPhone or iPad, use Share, then <strong>Add to Home Screen</strong>. Open Tilted online once to make its game screens available offline.</p></div></div>
        <div><Icon name="cards" /><div><h2>Your words. Your game.</h2><p>Create a custom deck, copy a starter, or import a list. Custom decks and anonymous round history stay in this browser. Export a backup to keep them safe.</p></div></div>
      </section>
    </ScreenLayout>
  );
}
