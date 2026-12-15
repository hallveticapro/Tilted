import { useDialogFocus } from "../hooks/useDialogFocus";
import mascot from "../assets/mascot.webp";
import { Icon } from "./Icon";

interface AboutModalProps {
  onClose: () => void;
  offlineReady?: boolean;
}

const socialLinks = [
  {
    name: "GitHub",
    handle: "hallveticapro/Tilted",
    href: "https://github.com/hallveticapro/Tilted",
    icon: "./assets/social-github.svg",
  },
  {
    name: "Threads",
    handle: "@hallveticapro",
    href: "https://www.threads.net/@hallveticapro",
    icon: "./assets/social-threads.svg",
  },
  {
    name: "Instagram",
    handle: "@hallveticapro",
    href: "https://www.instagram.com/hallveticapro",
    icon: "./assets/social-instagram.svg",
  },
  {
    name: "TikTok",
    handle: "@hallveticapro",
    href: "https://www.tiktok.com/@hallveticapro",
    icon: "./assets/social-tiktok.svg",
  },
];

export function AboutModal({ onClose, offlineReady }: AboutModalProps) {
  const { dialogRef, initialFocus } = useDialogFocus(onClose);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) {
          onClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        className="about-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-tilted-title"
        aria-describedby="about-tilted-description"
      >
        <button ref={initialFocus} className="modal-close" type="button" aria-label="Close About Tilted" onClick={onClose}>
          <Icon name="close" />
        </button>
        <img className="about-modal__logo" src={mascot} alt="" />
        <div className="about-modal__content">
          <div>
            <p className="eyebrow">About the game</p>
            <h2 id="about-tilted-title">About Tilted</h2>
            <p id="about-tilted-description">
              A guessing game for classrooms and parties. Pick a deck, give clues and see how many you can get right.
            </p>
            <p>
              Custom decks and round history stay in this browser. To take your decks to another device, export them from Deck Workshop.
            </p>
            {offlineReady && (
              <p className="about-modal__offline"><Icon name="check" /> Ready to play offline</p>
            )}
          </div>

          <section className="about-modal__support" aria-labelledby="support-title">
            <h3 id="support-title">Enjoying Tilted?</h3>
            <p>Support server costs and classroom-friendly updates.</p>
            <a
              className="button button--primary"
              href="https://buymeacoffee.com/hallveticapro"
              target="_blank"
              rel="noopener noreferrer"
            >
              Buy Me A Coffee
            </a>
          </section>

          <section aria-labelledby="social-title">
            <h3 id="social-title">Follow Me On Social Media</h3>
            <div className="social-links">
              {socialLinks.map((socialLink) => (
                <a
                  className="social-link"
                  href={socialLink.href}
                  key={socialLink.name}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img src={socialLink.icon} alt="" aria-hidden="true" />
                  <span>
                    <strong>{socialLink.name}</strong>
                    <small>{socialLink.handle}</small>
                  </span>
                </a>
              ))}
            </div>
          </section>

          <footer className="about-modal__footer">
            <p>Tilted is an unofficial fan-made game and is not affiliated with featured brands.</p>
            <p>Made for educators with love by Andrew Hall</p>
            <p>© 2026 Tilted</p>
          </footer>
        </div>
      </section>
    </div>
  );
}
