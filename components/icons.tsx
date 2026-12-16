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

export function DiscordGlyph({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.1.1 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.1 16.1 0 0 0-4.8 0c-.14-.34-.37-.76-.54-1.09a.1.1 0 0 0-.07-.03c-1.5.26-2.93.71-4.27 1.33a.09.09 0 0 0-.04.03C2.33 9.13 1.6 12.8 1.95 16.43a.1.1 0 0 0 .04.07c1.8 1.32 3.53 2.12 5.24 2.65a.1.1 0 0 0 .11-.03c.4-.55.76-1.13 1.07-1.74a.1.1 0 0 0-.05-.14 10.7 10.7 0 0 1-1.55-.74.1.1 0 0 1-.02-.16c.1-.08.21-.16.31-.24a.1.1 0 0 1 .1-.01c3.25 1.49 6.77 1.49 9.98 0a.1.1 0 0 1 .1.01c.1.08.21.17.32.25a.1.1 0 0 1-.01.16c-.5.3-1 .55-1.55.73a.1.1 0 0 0-.06.14c.32.61.68 1.19 1.07 1.74a.1.1 0 0 0 .11.03c1.72-.53 3.45-1.33 5.25-2.65a.1.1 0 0 0 .04-.07c.42-4.2-.7-7.84-2.97-11.07a.07.07 0 0 0-.03-.03ZM8.7 14.57c-.98 0-1.78-.9-1.78-2s.79-2.01 1.78-2.01 1.8.9 1.78 2-.8 2.01-1.78 2.01Zm6.61 0c-.98 0-1.78-.9-1.78-2s.79-2.01 1.78-2.01 1.8.9 1.78 2-.8 2.01-1.78 2.01Z" />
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
