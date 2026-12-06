export default function BrandLogo({ size = 42 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="brand-logo-svg"
    >
      <defs>
        <linearGradient
          id="pet-logo-bg"
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient
          id="pet-logo-pulse"
          x1="16"
          y1="42"
          x2="48"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#pet-logo-bg)" />
      <rect
        x="14"
        y="19"
        width="36"
        height="27"
        rx="7"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        fill="rgba(255,255,255,0.09)"
      />
      <path
        d="M19 19V16.5C19 14.567 20.567 13 22.5 13H41.5C43.433 13 45 14.567 45 16.5V19"
        stroke="#93C5FD"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M21 37L27.5 31L33 35L42.5 25.5"
        stroke="url(#pet-logo-pulse)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="42.5" cy="25.5" r="3.2" fill="#34D399" />
    </svg>
  );
}
