import { forwardRef } from 'react'

/** The printer's registration target: a circle with a crosshair through it. */
export const RegistrationMark = forwardRef<SVGSVGElement, { className?: string }>(function RegistrationMark(
  { className = '' },
  ref,
) {
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="2.25" fill="currentColor" stroke="none" />
      <path d="M12 0v24M0 12h24" />
    </svg>
  )
})
