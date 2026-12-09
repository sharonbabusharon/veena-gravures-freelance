import { useLayoutEffect, useRef, type ElementType } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/gsap'

type Props = {
  lines: string[]
  as?: ElementType
  className?: string
  /** Seconds to wait before the plates start moving. */
  delay?: number
  /** Called the moment the colour plates lock into register. */
  onRegistered?: () => void
}

// Where each process-colour plate starts, in em, before it moves into register.
const PLATES = [
  { name: 'y', className: 'text-plate-y', x: -0.05, y: 0.07 },
  { name: 'm', className: 'text-plate-m', x: 0.06, y: 0.035 },
  { name: 'c', className: 'text-plate-c', x: -0.07, y: -0.04 },
] as const

/**
 * The site's signature. A heading arrives the way gravure prints it: each
 * process colour from its own cylinder, slightly out of register, sliding into
 * alignment before the navy key plate lands on top.
 *
 * The navy copy is the real heading. The colour plates are decorative
 * duplicates beside it, outside the heading element, so search engines and
 * screen readers read the headline once.
 *
 * The navy copy starts hidden, so a server-rendered page does not show the
 * heading, hide it and then animate it in. Without JavaScript, a <noscript>
 * style in index.html shows it (data-awaits-script).
 */
export function RegisteredHeading({ lines, as: Tag = 'h1', className = '', delay = 0.15, onRegistered }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const keyRef = useRef<HTMLElement>(null)
  const plateRefs = useRef<(HTMLSpanElement | null)[]>([])
  const onRegisteredRef = useRef(onRegistered)
  onRegisteredRef.current = onRegistered

  useLayoutEffect(() => {
    const root = rootRef.current
    const key = keyRef.current
    const plates = plateRefs.current.filter((p): p is HTMLSpanElement => p !== null)
    if (!root || !key) return

    if (prefersReducedMotion()) {
      gsap.set(plates, { autoAlpha: 0 })
      gsap.set(key, { autoAlpha: 1 })
      onRegisteredRef.current?.()
      return
    }

    let cancelled = false
    const ctx = gsap.context(() => {
      gsap.set(key, { autoAlpha: 0 })
      gsap.set(plates, { autoAlpha: 0 })
    }, root)

    // Wait for Bodoni so the plates are measured against the real glyphs.
    document.fonts.ready.then(() => {
      if (cancelled) return
      ctx.add(() => {
        const em = parseFloat(getComputedStyle(root).fontSize)
        const tl = gsap.timeline({ delay })

        plates.forEach((plate, i) => {
          const spec = PLATES[i]
          gsap.set(plate, { x: spec.x * em, y: spec.y * em })
          tl.to(plate, { autoAlpha: 0.92, duration: 0.45, ease: 'power2.out' }, i * 0.12)
        })

        tl.to(plates, { x: 0, y: 0, duration: 1.35, ease: 'expo.inOut', stagger: 0.09 }, 0.35)
          .add(() => onRegisteredRef.current?.(), '-=0.25')
          .to(key, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, '-=0.3')
          .to(plates, { autoAlpha: 0, duration: 0.4, ease: 'power1.out' }, '>-0.1')
      })
    })

    return () => {
      cancelled = true
      ctx.revert()
    }
  }, [delay])

  const renderLines = () =>
    lines.map((line, i) => (
      <span key={i} className="block">
        {line}
      </span>
    ))

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {PLATES.map((plate, i) => (
        <span
          key={plate.name}
          ref={(el: HTMLSpanElement | null) => {
            plateRefs.current[i] = el
          }}
          aria-hidden="true"
          className={`pointer-events-none invisible absolute inset-0 select-none mix-blend-multiply ${plate.className}`}
        >
          {renderLines()}
        </span>
      ))}
      <Tag ref={keyRef} data-awaits-script className="invisible relative block">
        {renderLines()}
      </Tag>
    </div>
  )
}
