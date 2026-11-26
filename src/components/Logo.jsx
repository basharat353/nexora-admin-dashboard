export default function Logo({ compact = false }) {
  return (
    <span className="logo">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="32" height="32">
          <defs>
            <linearGradient id="nx-logo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5b7cff" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <rect width="32" height="32" rx="9" fill="url(#nx-logo)" />
          <path d="M9.5 22V10l13 12V10" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && (
        <span className="logo-text">
          NEXORA<small>Analytics</small>
        </span>
      )}
    </span>
  )
}
