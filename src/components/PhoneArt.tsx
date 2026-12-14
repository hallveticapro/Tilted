export function PhoneArt({ rotate = false }: { rotate?: boolean }) {
  return (
    <svg className={`phone-art${rotate ? " phone-art--rotate" : ""}`} viewBox="0 0 250 192" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="125" cy="176" rx="72" ry="6" fill="currentColor" opacity=".15" stroke="none" />
      <g className="phone-art__device">
        <rect x="46" y="52" width="158" height="94" rx="18" fill="currentColor" />
        <rect x="46" y="46" width="158" height="94" rx="18" fill="#6384ff" />
        <rect x="60" y="58" width="132" height="70" rx="10" fill="#fffefa" strokeWidth="4" />
        <path d="M53 89v8m44-56h20m18 0h8" strokeWidth="4" />
        <path d="M86 67H72a4 4 0 0 0-4 4v7" stroke="#e7ddc9" />
        <g fill="currentColor" stroke="none"><ellipse cx="108" cy="89" rx="5.4" ry="8" /><ellipse cx="145" cy="89" rx="5.4" ry="8" /></g>
        <g fill="#ff987f" stroke="none"><ellipse cx="94" cy="102" rx="9" ry="5" /><ellipse cx="159" cy="102" rx="9" ry="5" /></g>
        <path d="M113 102q13 17 27 0" strokeWidth="4" />
      </g>
      {rotate ? (
        <path d="M71 16Q26 29 25 76m-13-16 13 18 16-17M179 169q44-12 46-60m13 16-13-18-16 17" />
      ) : (
        <path d="M20 66l11 8m-20 18 16 1m-5 20 10-4m196-43-10 8m20 18-16 1m5 20-10-4" />
      )}
    </svg>
  );
}
