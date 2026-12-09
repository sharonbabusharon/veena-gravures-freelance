import Lenis from 'lenis'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from './gsap'

const LenisContext = createContext<Lenis | null>(null)

/**
 * Smooth scrolling for the whole site. Lenis runs on GSAP's ticker so scroll
 * animations and the scroll position stay in step. Users who ask for reduced
 * motion keep the browser's native scrolling.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return

    const instance = new Lenis({ lerp: 0.085, autoRaf: false })
    instance.on('scroll', ScrollTrigger.update)

    const tick = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    setLenis(instance)

    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      setLenis(null)
    }
  }, [])

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
}

export function useLenis(): Lenis | null {
  return useContext(LenisContext)
}

/** Jump to the top of the page without a smooth-scroll animation. */
export function resetScroll(lenis: Lenis | null) {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}

/** Scroll to the element named by a URL hash, clearing the sticky header. */
export function scrollToHash(lenis: Lenis | null, hash: string, immediate = false): boolean {
  if (!hash || hash === '#') return false
  const el = document.getElementById(decodeURIComponent(hash.slice(1)))
  if (!el) return false
  const offset = -110
  if (lenis) lenis.scrollTo(el, { offset, immediate, force: true })
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: immediate ? 'auto' : 'smooth' })
  return true
}
