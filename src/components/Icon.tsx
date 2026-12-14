import type { ReactNode } from "react";

const drawings = {
  bolt: <path d="m14 2-11 12h7l-1 8 12-13h-8z" fill="currentColor" />,
  team: <><circle cx="9" cy="8" r="3.4" /><path d="M2 20v-1a6.5 6.5 0 0 1 13 0v1m0-15a3.3 3.3 0 0 1 0 6.3M18 14c2.5.8 4 2.7 4 6" /></>,
  cards: <><rect x="7" y="5" width="14" height="17" rx="2.5" transform="rotate(8 14 13)" /><path d="M12 3 5 2a2.5 2.5 0 0 0-3 2.5V17m12-7v7m-3.5-3.5h7" /></>,
  guide: <><circle cx="12" cy="12" r="9.3" /><path d="M9.2 9a3 3 0 1 1 4.3 2.7c-1.3.6-1.5 1.1-1.5 2.2M12 17.2v.1" /></>,
  history: <path d="M3.2 8a9.3 9.3 0 1 1-.1 7M2 3.5v5.2h5.2M12 7v5l3.4 2" />,
  tap: <path d="M8 13V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-5-2l-5-6a2.2 2.2 0 0 1 3-3l3 2Z" />,
  vibrate: <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M3 7l-1 3 2 4-1 3m18-10 1 3-2 4 1 3m-10 .7h2" /></>,
  sound: <><path d="M3 9h4l5-4.5v15L7 15H3z" fill="currentColor" /><path d="M16 8.5a5.5 5.5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></>,
  mute: <><path d="M3 9h4l5-4.5v15L7 15H3z" fill="currentColor" /><path d="m16 9 6 6m0-6-6 6" /></>,
  info: <><circle cx="12" cy="12" r="9.4" /><path d="M12 7v.2M10.5 11H12v6m-1.5 0h3" /></>,
  arrow: <path d="M3.5 12h16M13 5l7 7-7 7" />,
  back: <path d="M20.5 12h-16M11 5l-7 7 7 7" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  star: <path d="m12 2 3 6.3 7 1-5 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-4.9 7-1z" />,
  shuffle: <path d="M3 6h2.5C12 6 12 18 18 18h3m-3-3 3 3-3 3M3 18h2.5c2.4 0 3.6-1.2 5-3.5M13.5 9C15 6.8 16 6 18 6h3m-3-3 3 3-3 3" />,
  die: <><rect x="3" y="3" width="18" height="18" rx="4" /><path strokeWidth="3.2" d="M8 8h0m8 0h0m-4 4h0m-4 4h0m8 0h0" /></>,
  search: <><circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" /></>,
  check: <path d="m3 12 6 6 12-13" />,
  pass: <path d="m4 5 9 7-9 7zm11 0 6 7-6 7" />,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="4.5" />,
  timer: <><circle cx="12" cy="13.5" r="8.2" /><path d="M10 2h4m-2 0v3m6 2 2-2m-8 8 3-3" /></>,
  trophy: <path d="M6 3h12v5c0 5-3 8-6 8S6 13 6 8zM6 6H2c0 5 1.8 7 5 7m11-7h4c0 5-1.8 7-5 7m-5 3v5m-4 0h8" />,
  phone: <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M5.5 11v2M10 22h4" /></>,
  add: <path d="M12 4v16M4 12h16" />,
  less: <path d="M4 12h16" />,
  tune: <><circle cx="8" cy="7" r="2.5" /><circle cx="16" cy="17" r="2.5" /><path d="M2 7h3.5m5 0H22M2 17h11.5m5 0H22" /></>,
  play: <path fill="currentColor" d="m6 3 14 9-14 9z" />,
  book: <path d="M12 6C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15" />,
  spark: <path fill="currentColor" d="M12 1.5Q13 11 22 12 13 13 12 22.5 11 13 2 12 11 11 12 1.5Z" />,
} satisfies Record<string, ReactNode>;

export function Icon({ name, className = "" }: { name: keyof typeof drawings; className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {drawings[name]}
    </svg>
  );
}
