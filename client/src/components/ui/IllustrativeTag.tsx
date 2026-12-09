/** Marks stock photography until the client's own photographs replace it. */
export function IllustrativeTag({ className = '' }: { className?: string }) {
  return (
    <span className={`label bg-ink/70 px-2.5 py-1.5 text-[0.625rem] text-film backdrop-blur-sm ${className}`}>
      Illustrative image
    </span>
  )
}
