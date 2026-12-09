import { Link } from 'react-router'
import type { ReactNode } from 'react'

type Variant = 'primary' | 'outline' | 'outline-light' | 'text'

const variants: Record<Variant, string> = {
  primary: 'bg-signal text-white hover:bg-signal-deep',
  outline: 'border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-film',
  'outline-light': 'border border-film/30 text-film hover:border-film hover:bg-film hover:text-ink',
  text: 'px-0! text-ink underline decoration-ink/25 underline-offset-[6px] hover:decoration-signal',
}

type Props = {
  to: string
  children: ReactNode
  variant?: Variant
  size?: 'md' | 'sm'
  className?: string
  onClick?: () => void
}

export function ButtonLink({ to, children, variant = 'primary', size = 'md', className = '', onClick }: Props) {
  const sizing = size === 'sm' ? 'h-10 px-4' : 'h-13 px-6'
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`group label inline-flex items-center gap-3 whitespace-nowrap transition-colors duration-300 ease-press ${sizing} ${variants[variant]} ${className}`}
    >
      <span>{children}</span>
      <Arrow />
    </Link>
  )
}

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 10"
      className={`h-2.5 w-5 shrink-0 transition-transform duration-300 ease-press group-hover:translate-x-1 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      <path d="M0 5h18M14 1l4 4-4 4" />
    </svg>
  )
}
