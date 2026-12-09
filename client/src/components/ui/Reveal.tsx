import { m } from 'motion/react'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  className?: string
  delay?: number
  as?: 'div' | 'li' | 'p' | 'section' | 'article'
}

/** Fades content up once, the first time it scrolls into view. */
export function Reveal({ children, className, delay = 0, as = 'div' }: Props) {
  const Tag = m[as]
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  )
}

/** Section opening: nameplate label and a Bodoni heading. */
export function SectionHeading({
  label,
  title,
  className = '',
  tone = 'dark',
}: {
  label: string
  title: ReactNode
  className?: string
  tone?: 'dark' | 'light'
}) {
  return (
    <Reveal className={className}>
      <p className={`label ${tone === 'light' ? 'text-film/55' : 'text-steel'}`}>{label}</p>
      <h2 className="display display-lg mt-5">{title}</h2>
    </Reveal>
  )
}
