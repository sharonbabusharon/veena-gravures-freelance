import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { pageMeta } from '../../../../shared/seo'
import { siteContent } from '../../content/site'
import { ScrollTrigger } from '../../lib/gsap'
import { resetScroll, scrollToHash, useLenis } from '../../lib/smooth-scroll'
import { ControlStrip } from './ControlStrip'
import { MobileMenu } from './MobileMenu'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

const ease = [0.22, 1, 0.36, 1] as const

/** Keep the tab title and description in step as visitors move between pages. */
function useDocumentMeta(pathname: string) {
  useEffect(() => {
    const meta = pageMeta(pathname, siteContent())
    document.title = meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', new URL(meta.path, window.location.origin).href)
  }, [pathname])
}

export function RootLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  const lenis = useLenis()
  const mainRef = useRef<HTMLElement>(null)
  // The first page appears in place; later pages fade in. This is set on the
  // page wrapper only: AnimatePresence's initial={false} would pass down to
  // every animation inside the page and skip them all on the first visit.
  const firstPage = useRef(true)
  useEffect(() => {
    firstPage.current = false
  }, [])
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = useCallback(() => setMenuOpen(false), [])
  useDocumentMeta(location.pathname)

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  // A hash link within the current page (or a first visit to /page#section)
  // scrolls to its section. New pages handle their hash in onPageSwap.
  useEffect(() => {
    if (!location.hash) return
    const t = window.setTimeout(() => scrollToHash(lenis, location.hash), 120)
    return () => window.clearTimeout(t)
  }, [location.hash, location.key, lenis])

  // Runs after each navigation, once the outgoing page has faded: reset the
  // scroll position, re-measure scroll animations and move keyboard focus to
  // the new page so screen-reader users land on its content.
  const onPageSwap = () => {
    resetScroll(lenis)
    ScrollTrigger.refresh()
    mainRef.current?.focus({ preventScroll: true })
    if (window.location.hash) {
      window.setTimeout(() => scrollToHash(lenis, window.location.hash), 80)
    }
  }

  return (
    // Motion's lighter build: only the animation features this site uses.
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <a
          href="#main"
          className="label fixed top-3 left-3 z-50 -translate-y-24 bg-signal px-4 py-3 text-white transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <ControlStrip />
        <SiteHeader menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((o) => !o)} />
        <MobileMenu open={menuOpen} onClose={closeMenu} />

        <main id="main" ref={mainRef} tabIndex={-1} className="outline-none">
          <AnimatePresence mode="wait" onExitComplete={onPageSwap}>
            <m.div
              key={location.pathname}
              initial={firstPage.current ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease } }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.3, ease } }}
            >
              {outlet}
            </m.div>
          </AnimatePresence>
        </main>

        <SiteFooter />
      </MotionConfig>
    </LazyMotion>
  )
}
