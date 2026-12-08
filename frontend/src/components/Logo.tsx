export function Logo({ size = 36 }: { size?: number }) {
  const inner = Math.round(size * 0.6)
  return (
    <div className="relative flex items-center justify-center rounded-md bg-primary" style={{ width: size, height: size }}>
      <svg width={inner} height={inner} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3L2 8.5L12 14L22 8.5L12 3Z" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 11V16.5C6 18.2 8.7 19.5 12 19.5C15.3 19.5 18 18.2 18 16.5V11" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 12V16" stroke="rgb(var(--c-on-primary))" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-surface bg-secondary">
        <svg width="9" height="9" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
        </svg>
      </span>
    </div>
  )
}
