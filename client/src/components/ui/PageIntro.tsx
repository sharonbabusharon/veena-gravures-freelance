import { m } from 'motion/react'
import type { ReactNode } from 'react'

const rise = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] as const },
  }),
}

type Props = {
  label: string
  title: string[]
  lede?: ReactNode
  children?: ReactNode
}

/** Opening block for inner pages: nameplate label, Bodoni title, short lede. */
export function PageIntro({ label, title, lede, children }: Props) {
  return (
    <header className="shell pt-16 pb-14 md:pt-24 md:pb-20">
      <m.p className="label text-steel" variants={rise} initial="hidden" animate="show" custom={0}>
        {label}
      </m.p>
      <h1 className="display display-lg mt-6 max-w-[14ch]">
        {title.map((line, i) => (
          <span key={i} className="block overflow-hidden pb-[0.08em]">
            <m.span className="block" variants={rise} initial="hidden" animate="show" custom={i + 1}>
              {line}
            </m.span>
          </span>
        ))}
      </h1>
      {lede && (
        <m.div
          className="mt-8 max-w-[56ch] text-lg text-steel md:text-xl"
          variants={rise}
          initial="hidden"
          animate="show"
          custom={title.length + 1}
        >
          {lede}
        </m.div>
      )}
      {children}
    </header>
  )
}
