import type { Deck } from "../types";

const ink = "#131534";
const gold = "#ffce42";
const red = "#ff765e";
const blue = "#5589ff";
const mint = "#68dcb3";
const cream = "#fffaf1";

const illustrations = {
  math: <g transform="rotate(-12 32 32)">
    <rect x="12" y="7" width="40" height="52" rx="7" fill={ink} />
    <rect x="12" y="5" width="40" height="50" rx="7" fill={blue} />
    <rect x="18" y="11" width="28" height="12" rx="3" fill={cream} />
    <path d="M37 16v3m4-3v3" />
    <path d="M20 33h8m-4-4v8m12-4h8M20 42l7 7m0-7-7 7m16-9h8m-8 6h8" stroke="white" />
  </g>,
  science: <g transform="rotate(10 32 32)">
    <path d="M24 8h16v19l15 22q4 8-6 8H15q-10 0-6-8l15-22Z" fill={cream} />
    <path d="M19 35q7 4 14 0t13 1l9 13q4 8-6 8H15q-10 0-6-8Z" fill={mint} />
    <rect x="20" y="5" width="24" height="7" rx="3" fill="#bdccff" />
    <g fill={cream} strokeWidth="2.1"><circle cx="24" cy="48" r="3" /><circle cx="37" cy="43" r="2" /><circle cx="12" cy="22" r="4" /><circle cx="7" cy="10" r="2.5" /></g>
  </g>,
  book: <g transform="rotate(-8 32 32)">
    <path d="M5 15q14-3 27 5 13-8 27-5v37q-13-3-27 4-14-7-27-4Z" fill={red} />
    <path d="M9 9q12-2 23 6 11-8 23-6v36q-12-1-23 6-11-7-23-6Z" fill={cream} />
    <path d="M32 15v36M16 19l9 2m-9 6 9 2m13-7 10-3m-10 11 10-3" strokeWidth="2.3" />
    <path d="M39 12v27l4-4 4 2V9z" fill={gold} />
  </g>,
  pin: <>
    <ellipse cx="32" cy="53" rx="19" ry="5" fill={mint} />
    <path d="M32 52C29 46 12 34 12 23a20 20 0 0 1 40 0c0 11-16 24-20 29Z" fill={red} />
    <circle cx="32" cy="23" r="8" fill={cream} />
  </>,
  globe: <g transform="rotate(15 32 32)">
    <circle cx="32" cy="32" r="26" fill={blue} />
    <path d="M9 22q6-13 21-16l8 8-8 5-2 8-7-3-2 7-7-1Zm16 12 11-3 7 7-6 6-5 10-5-2 1-9-6-5Zm29-15q7 11 2 22l-9-4 2-7-6-4Z" fill={mint} strokeWidth="2.3" />
    <path d="M13 39q2 6 6 8" stroke="white" />
  </g>,
  planet: <g transform="rotate(-23 32 32)">
    <circle cx="32" cy="32" r="21" fill="#ad83f4" />
    <path d="M19 20q10 4 24 0M19 44q10-4 24 0" stroke="#714bbe" />
    <path d="M12 26C-2 30-4 41 32 41s34-11 20-15l1 6q-19 5-42 0Z" fill={gold} />
    <path d="M46 7h9m-4.5-4v8M9 46h7m-3.5-3v6" />
  </g>,
  dino: <>
    <path d="m11 38-7-7 9-3-3-10 10 1 2-10 7 7" fill={gold} />
    <path d="M10 55V32C10 6 46 5 47 21l8 3q5 2 4 10l-2 8H36l9 6-8 7Z" fill={mint} />
    <path d="m38 42 5-7 4 7 5-7 4 7" fill={cream} strokeWidth="2" />
    <circle cx="33" cy="24" r="6" fill={cream} /><path d="M35 23v3m17 2v.5M17 42h4m1 6h4" />
  </>,
  weather: <>
    <circle cx="38" cy="23" r="12" fill={gold} />
    <path d="M38 3v4m19 16h4M24 9l3 3m25 0 3-3m-3 25 3 3" />
    <path d="M15 54a11 11 0 0 1-2-22c-1-18 27-20 29-2 19-2 21 24 5 24Z" fill={cream} />
    <path d="M15 47h15" stroke="#9fcaff" />
  </>,
  heart: <g transform="rotate(-7 32 32)">
    <path d="M32 56C-22 23 19-8 32 17 45-8 86 23 32 56Z" fill={red} />
    <path d="M10 33h12l5-10 7 20 5-10h12" stroke={cream} strokeWidth="4" />
  </g>,
  paw: <g fill={gold} transform="rotate(12 32 32)">
    <path d="M14 40c8-17 25-20 36 0 7 13-5 20-16 15-15 6-29-2-20-15Z" />
    <ellipse cx="10" cy="28" rx="5" ry="8" transform="rotate(-20 10 28)" />
    <ellipse cx="24" cy="16" rx="6" ry="9" />
    <ellipse cx="41" cy="16" rx="6" ry="9" />
    <ellipse cx="55" cy="28" rx="5" ry="8" transform="rotate(20 55 28)" />
  </g>,
  food: <g transform="rotate(9 32 32)">
    <path d="M9 52 22 8q20-3 35 17L16 56q-9 6-7-4Z" fill={gold} />
    <path d="M20 14c-5-1-3-11 3-10Q46 4 60 23c4 5-3 11-8 7-7-9-19-16-32-16Z" fill="#e99653" />
    <g fill={red} strokeWidth="2.2"><circle cx="27" cy="26" r="4.6" /><circle cx="39" cy="32" r="4" /><circle cx="20" cy="42" r="3.5" /></g>
  </g>,
  music: <g transform="rotate(8 32 32)">
    <path d="M19 44V14l34-9v34h-6V18l-22 6v20Z" fill={blue} />
    <ellipse cx="15" cy="48" rx="10" ry="8" fill={red} />
    <ellipse cx="43" cy="41" rx="10" ry="8" fill={red} />
    <path d="M4 22h8m-4-4v8" />
  </g>,
  movie: <g transform="rotate(-8 32 32)">
    <rect x="7" y="21" width="50" height="33" rx="4" fill={red} />
    <path d="M7 21 56 8l2 10-49 13Z" fill={cream} />
    <path d="m15 20 8 7m5-11 8 7m5-11 8 7" strokeWidth="5.5" />
    <path d="m27 33 13 7-13 8Z" fill={cream} />
  </g>,
  castle: <>
    <path d="M32 6v15m0-15 12 4-12 4" fill={red} />
    <path d="M9 56V30h10V19h26v11h10v26Z" fill="#b9a4ff" />
    <path d="M5 32 14 15l9 17zm36 0 9-17 9 17zM18 20 32 8l14 12Z" fill={red} />
    <path d="M26 56V45a6 6 0 0 1 12 0v11Z" fill={gold} /><path d="M32 26v4m-17 9v4m34-4v4" />
  </>,
  rocket: <g transform="rotate(35 32 32)">
    <path d="M20 30 10 41v10l13-3m21-18 10 11v10l-13-3" fill={red} />
    <path d="m24 45 8 15 8-15" fill={gold} />
    <path d="M32 3Q12 17 21 46h22Q52 17 32 3Z" fill={cream} />
    <path d="M32 3Q25 8 23 15h18Q39 8 32 3Z" fill={red} />
    <circle cx="32" cy="28" r="7" fill={blue} />
  </g>,
  ball: <g transform="rotate(-20 32 32)">
    <circle cx="32" cy="32" r="26" fill="#ff9463" />
    <path d="M6 32h52M32 6v52M15 13q18 18 0 38m34 0q-18-19 0-38" />
  </g>,
  fun: <g transform="rotate(7 32 32)">
    <path d="m8 52 12-33 25 24-33 13Q6 58 8 52Z" fill={gold} />
    <path d="m18 28 16 19-9 4-10-14Z" fill={red} />
    <ellipse cx="32" cy="31" rx="6" ry="17" transform="rotate(-45 32 31)" fill="#9470eb" />
    <path d="M32 24q11-7 5-13l1-6m7 21 9-2 3-9-5-4M19 9l3 4m30 25 6 2" />
  </g>,
  pencil: <g transform="rotate(35 32 32)">
    <rect x="22" y="5" width="20" height="41" rx="3" fill={gold} />
    <rect x="22" y="5" width="20" height="12" rx="3" fill={red} />
    <path d="m22 45 10 15 10-15Z" fill={cream} /><path d="m30 56 2 3 2-3M32 18v25" />
  </g>,
};

const themes: Record<string, keyof typeof illustrations> = {
  "math-review": "math", "science-review": "science", vocabulary: "book",
  "us-states": "pin", "world-landmarks": "globe", "space-astronomy": "planet",
  dinosaurs: "dino", "weather-words": "weather", "human-body": "heart", "school-subjects": "pencil",
  Education: "book", Animals: "paw", Music: "music", "Movies & TV": "movie",
  "Food & Everyday": "food", "Places & Travel": "globe", "Sports & Games": "ball",
  Disney: "castle", "Theme Parks": "castle", "Heroes & Sci-Fi": "rocket",
  "school-supplies": "pencil", "things-around-house": "book", "baby-animals": "heart",
  "vacation-spots": "pin", "us-cities": "pin", "board-games": "fun", "game-night": "fun",
};

export function DeckArt({ deck }: { deck: Deck }) {
  const art = deck.builtIn ? themes[deck.id] ?? themes[deck.category ?? ""] ?? "fun" : "pencil";
  return (
    <span className={`deck-art deck-art--${art}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        {illustrations[art]}
      </svg>
    </span>
  );
}
