import { AnimatePresence, m } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { processSteps } from '../../content/site'
import { ScrollTrigger } from '../../lib/gsap'
import { useMediaQuery } from '../../lib/use-media-query'
import { ProcessDiagram, STAGE_BOUNDS, STAGE_COUNT } from '../graphics/ProcessDiagram'
import { ButtonLink } from '../ui/ButtonLink'
import { Reveal } from '../ui/Reveal'

const ease = [0.22, 1, 0.36, 1] as const
const pad = (n: number) => String(n).padStart(2, '0')

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function Heading() {
  return (
    <>
      <p className="label text-film/55">The process</p>
      <h2 className="display display-md mt-4 max-w-[16ch]">How rotogravure packaging is made.</h2>
    </>
  )
}

/** Screen-reader version of the steps; the visual captions are decorative. */
function StepList() {
  return (
    <ol className="sr-only">
      {processSteps.map((step) => (
        <li key={step.title}>
          {step.title}. {step.text}
        </li>
      ))}
    </ol>
  )
}

/**
 * Desktop: the section pins for several screens of scrolling. As the visitor
 * scrolls, the line drawing lights up stage by stage, the printed web draws
 * itself through the press, and the caption below changes with each stage.
 */
function PinnedProcess() {
  const sectionRef = useRef<HTMLElement>(null)
  const webRef = useRef<SVGPathElement>(null)
  const floorRef = useRef<SVGPathElement>(null)
  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    const section = sectionRef.current
    const web = webRef.current
    const floor = floorRef.current
    if (!section || !web || !floor) return

    const webLength = web.getTotalLength()
    const floorLength = floor.getTotalLength()
    web.style.strokeDasharray = `${webLength}`
    floor.style.strokeDasharray = `${floorLength}`

    const draw = (progress: number) => {
      const f = progress * STAGE_COUNT
      setActive(Math.min(STAGE_COUNT - 1, Math.floor(f)))
      // The web threads through the press from printing (stage 3) to slitting (stage 5).
      web.style.strokeDashoffset = `${webLength * (1 - clamp01((f - 2) / 2.6))}`
      floor.style.strokeDashoffset = `${floorLength * (1 - progress)}`
    }
    draw(0)

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * 4.5}`,
      pin: true,
      anticipatePin: 1,
      onUpdate: (self) => draw(self.progress),
    })
    return () => trigger.kill()
  }, [])

  const step = processSteps[active]

  return (
    <section ref={sectionRef} aria-labelledby="process-heading" className="flex h-svh flex-col bg-ink text-film">
      <div className="shell flex items-start justify-between gap-8 pt-14">
        <div id="process-heading">
          <Heading />
        </div>
        <p className="display flex items-baseline gap-3 text-right" aria-hidden="true">
          <span className="text-[4.5rem] leading-none tabular-nums">{pad(active + 1)}</span>
          <span className="label text-film/50">/ {pad(STAGE_COUNT)}</span>
        </p>
      </div>

      <div className="shell flex min-h-0 flex-1 items-center py-6">
        <ProcessDiagram active={active} webRef={webRef} floorRef={floorRef} className="h-full max-h-[46vh] w-full" />
      </div>

      <div className="shell grid grid-cols-12 gap-8 border-t border-film/12 pt-8 pb-12" aria-hidden="true">
        <div className="col-span-5 min-h-[4.5rem]">
          <AnimatePresence mode="wait">
            <m.p
              key={active}
              className="display text-[2.4rem] leading-[1.05]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease } }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
            >
              {step.title}
            </m.p>
          </AnimatePresence>
        </div>
        <div className="col-span-6 col-start-7">
          <AnimatePresence mode="wait">
            <m.p
              key={active}
              className="max-w-[52ch] text-lg text-film/75"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.05, ease } }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
            >
              {step.text}
            </m.p>
          </AnimatePresence>
        </div>
      </div>
      <StepList />
    </section>
  )
}

/** Phones, tablets and reduced motion: one card per stage, cropped from the same drawing. */
function StackedProcess() {
  return (
    <section aria-labelledby="process-heading" className="bg-ink py-18 text-film sm:py-24">
      <div className="shell">
        <Reveal>
          <div id="process-heading">
            <Heading />
          </div>
          <p className="mt-6 max-w-[48ch] text-film/70">
            Eight stages take your artwork to finished pouches and bags, delivered in bulk.
          </p>
        </Reveal>
        <ol className="mt-10 grid gap-px bg-film/10 sm:mt-14 sm:grid-cols-2">
          {processSteps.map((step, i) => {
            const [x0, x1] = STAGE_BOUNDS[i]
            return (
              <Reveal as="li" key={step.title} className={`bg-ink py-7 sm:px-6 sm:py-8 ${i >= 4 ? 'hidden sm:block' : ''}`} delay={(i % 2) * 0.05}>
                <div className="flex h-44 justify-center text-film">
                  <ProcessDiagram
                    active={i}
                    isolate
                    showMarkers={false}
                    viewBox={`${x0} 40 ${x1 - x0} 290`}
                    className="h-full w-auto max-w-full"
                  />
                </div>
                <p className="label mt-6 text-signal">{pad(i + 1)}</p>
                <h3 className="display mt-3 text-[1.75rem] leading-[1.1]">{step.title}</h3>
                <p className="mt-3 text-film/70">{step.text}</p>
              </Reveal>
            )
          })}
        </ol>
        <Reveal className="mt-8 sm:hidden">
          <ButtonLink to="/process" variant="outline-light">See all eight stages</ButtonLink>
        </Reveal>
      </div>
    </section>
  )
}

export function ProcessSection() {
  const pinned = useMediaQuery('(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)')
  return pinned ? <PinnedProcess /> : <StackedProcess />
}

/** Link row shown beneath the process on the home page. */
export function ProcessFootnote() {
  return (
    <div className="bg-ink text-film">
      <div className="shell flex flex-col gap-6 border-t border-film/12 py-10 md:flex-row md:items-center md:justify-between">
        <p className="max-w-[60ch] text-film/70">
          You supply print-ready artwork; we do not offer graphic design services. From there, these stages take it
          to finished packaging.
        </p>
        <ButtonLink to="/process" variant="outline-light">
          The process in detail
        </ButtonLink>
      </div>
    </div>
  )
}
