/**
 * Minimal Swiss-geometric brand mark for Personal Expense Tracker:
 * A warm pine squircle enclosing a sculpted "E" ledger monogram with
 * a single brushed-sand balance coin — crisp from 16px favicon to hero display.
 */
export default function BrandLogo({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="brand-logo-svg"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="17"
        fill="#12372C"
        stroke="rgba(247, 244, 238, 0.14)"
        strokeWidth="1.25"
      />
      {/* Left ledger spine */}
      <rect x="16" y="16" width="10" height="32" rx="5" fill="#F7F4EE" />
      {/* Upper balance bar */}
      <rect x="31" y="16" width="17" height="9.5" rx="4.75" fill="#F7F4EE" />
      {/* Warm sand coin accent */}
      <circle cx="36.25" cy="32" r="4.75" fill="#E5B874" />
      {/* Lower balance bar */}
      <rect x="31" y="38.5" width="17" height="9.5" rx="4.75" fill="#F7F4EE" />
    </svg>
  );
}
