import { AnimatePresence, m } from 'motion/react'
import { useEffect } from 'react'
import { NavLink } from 'react-router'
import { moqLine, site } from '../../content/site'
import { useLenis } from '../../lib/smooth-scroll'
import { ButtonLink } from '../ui/ButtonLink'

const ease = [0.22, 1, 0.36, 1] as const

/** Full-screen navy menu for phones and tablets. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lenis = useLenis()

  useEffect(() => {
    if (!open) return
    lenis?.stop()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lenis?.start()
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, lenis, onClose])

  return (
    <AnimatePresence>
      {open && (
        <m.div
          id="mobile-menu"
          className="fixed inset-0 z-30 overflow-y-auto bg-ink text-film lg:hidden"
          data-lenis-prevent
          initial={{ clipPath: 'inset(0 0 100% 0)' }}
          animate={{ clipPath: 'inset(0 0 0% 0)', transition: { duration: 0.6, ease } }}
          exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.45, ease } }}
        >
          <nav aria-label="Main" className="shell flex min-h-full flex-col justify-between pt-36 pb-10">
            <ul>
              {site.nav.map((item, i) => (
                <m.li
                  key={item.to}
                  className="border-b border-film/10"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: 0.12 + i * 0.05, duration: 0.6, ease } }}
                >
                  <NavLink
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `display flex items-baseline justify-between py-4 text-[2.5rem] ${isActive ? 'text-film' : 'text-film/70'}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {item.label}
                        {isActive && <span aria-hidden="true" className="h-2 w-2 bg-signal" />}
                      </>
                    )}
                  </NavLink>
                </m.li>
              ))}
            </ul>
            <m.div
              className="mt-12"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.5, duration: 0.5 } }}
            >
              <p className="label text-film/60">
                {site.b2b.bulkOnly} · {moqLine()}
              </p>
              <ButtonLink to={site.quoteCta.to} onClick={onClose} className="mt-5 w-full justify-between">
                {site.quoteCta.label}
              </ButtonLink>
            </m.div>
          </nav>
        </m.div>
      )}
    </AnimatePresence>
  )
}
