type IconProps = { className?: string }

export function Mark({ className = "h-10 w-10" }: IconProps) {
  return <img src="/logo.png" alt="" className={`${className} object-contain`} />
}

export function TwitchGlyph({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M5 4.5h14.2v9.2L14.8 18H11l-2.2 2.1H6.6V18H4.2V6.7L5 4.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M10 8.2v4.6M14.2 8.2v4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function InfinityMark({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M14 32c0-6 4.2-10 9.2-10 6.2 0 8.8 6.4 8.8 10s-2.6 10-8.8 10C18.2 42 14 38 14 32Zm36 0c0-6-4.2-10-9.2-10-6.2 0-8.8 6.4-8.8 10s2.6 10 8.8 10c5 0 9.2-4 9.2-10Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle cx="32" cy="32" r="2" fill="#38BDF8" />
    </svg>
  )
}

export function CrystalMark({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 6 52 18v20L32 58 12 38V18L32 6Z" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M32 16 44 23v12L32 46 20 35V23L32 16Z" fill="currentColor" fillOpacity="0.18" stroke="#38BDF8" />
      <path d="M32 6v52M12 18l20 12L52 18" stroke="currentColor" strokeOpacity="0.7" />
    </svg>
  )
}

export function ControlMark({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="32" cy="32" r="3" fill="#38BDF8" />
      <path d="M32 12v8M44.5 18.5 39 24M52 32h-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M32 32 43 24" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
