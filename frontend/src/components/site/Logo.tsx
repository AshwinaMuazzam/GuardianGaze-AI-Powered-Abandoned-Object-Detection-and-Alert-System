import { Link } from 'react-router-dom'

type LogoMarkProps = {
  className?: string
}

/** Eye inside camera focus brackets — the GuardianGaze mark. */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 12V6h6M38 6h6v6M44 36v6h-6M10 42H4v-6" />
      <path d="M8 24c4.6-7 10-10.5 16-10.5S35.4 17 40 24c-4.6 7-10 10.5-16 10.5S12.6 31 8 24Z" />
      <circle cx="24" cy="24" r="6" />
      <circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function Logo() {
  return (
    <Link to="/" className="gg-logo" aria-label="GuardianGaze — home">
      <LogoMark className="gg-logo__mark" />
      <span className="gg-logo__word">GuardianGaze</span>
    </Link>
  )
}
