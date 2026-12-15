export function TrophyArt() {
  return (
    <svg className="trophy-art" viewBox="0 0 310 100" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <g className="trophy-art__ribbons">
        <path d="M20 47c13-8 34-3 26 3s-4-17 12-22m202-3c-7 14-6 25 1 20s-10-10-17 3" stroke="#244bec" strokeWidth="5" />
        <path d="m99 38-13-9m12 25-17 2m138-36 4-11m-8 47 12-4M42 79l-7 6" stroke="#f55046" strokeWidth="6" />
        <path d="m16 19 6 7m51 44 5 8m201-12 13 5m-20-47 10-7" stroke="#076b54" strokeWidth="5" />
        <path d="M63 36q2 11 12 13-10 2-12 14-2-12-13-14 11-2 13-13ZM241 57q2 11 12 13-10 2-12 14-2-12-13-14 11-2 13-13Z"
          fill="var(--white)" strokeWidth="2.5" />
        <path d="m31 23 3-11 9 4-3 10zm64 46 8-4 5 10-9 3zm185-24 6-9 9 5-6 9z" fill="var(--blue)" strokeWidth="2" />
      </g>
      <g className="trophy-art__cup">
        <g transform="rotate(-7 155 50)">
          <path d="M131 18h-15q-6 0-5 6 2 27 28 29m40-35h15q6 0 5 6-2 27-28 29" strokeWidth="11" />
          <path d="M131 18h-15q-6 0-5 6 2 27 28 29m40-35h15q6 0 5 6-2 27-28 29" stroke="#ffad24" strokeWidth="5" />
          <path d="M149 54q1 17-10 22h32q-11-5-10-22Z" fill="#ffac23" />
          <path d="M127 15q2 48 28 48t28-48Z" fill="#ffdf54" />
          <path d="M173 16q-2 37-23 45 30 0 32-45" fill="#ffaf22" stroke="none" />
          <path d="M135 22q1 13 5 18" stroke="var(--white)" strokeWidth="4.5" />
          <rect x="123" y="8" width="64" height="11" rx="5" fill="#ffec8f" />
          <path d="m158 25-14 16h10l-2 12 14-17h-10Z" fill="var(--white)" strokeWidth="2.5" />
          <path d="M138 74h34q3 0 4 3l3 12q0 3-3 3h-42q-3 0-3-3l3-12q0-3 4-3Z" fill="var(--blue)" />
          <path d="M144 82h22" stroke="var(--white)" strokeWidth="4" />
        </g>
      </g>
      <path className="trophy-art__glint" d="M192 2q2 8 10 11-8 2-10 11-3-9-10-11 7-2 10-11Z"
        fill="var(--white)" strokeWidth="2" />
    </svg>
  );
}
