import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { site } from '../../content/site'
import { ButtonLink } from '../ui/ButtonLink'
import { BrandLockup } from './BrandLockup'

type Props = { menuOpen: boolean; onToggleMenu: () => void }

/**
 * Sticky header. It gains a hairline once the page scrolls, slides away while
 * reading downwards and returns as soon as the visitor scrolls back up.
 */
export function SiteHeader({ menuOpen, onToggleMenu }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    // Direction is judged against the last position where it clearly changed,
    // so the tiny steps at the end of a smooth scroll don't flip the header.
    let anchor = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 8)
      if (y <= 240) {
        setHidden(false)
        anchor = y
        return
      }
      const delta = y - anchor
      if (Math.abs(delta) < 12) return
      setHidden(delta > 0)
      anchor = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-40 transition-[transform,background-color,box-shadow] duration-500 ease-press ${
        hidden && !menuOpen ? '-translate-y-full' : 'translate-y-0'
      } ${scrolled ? 'bg-film/92 shadow-[0_1px_0_rgb(14_20_51/0.1)] backdrop-blur-md' : 'bg-film'}`}
    >
      <div className="shell flex h-20 items-center justify-between gap-8">
        <BrandLockup />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7 xl:gap-9">
            {site.nav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `relative py-2 text-[0.9375rem] font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:origin-left after:bg-signal after:transition-transform after:duration-500 after:ease-press hover:text-ink ${
                      isActive ? 'text-ink after:scale-x-100' : 'text-ink/70 after:scale-x-0 hover:after:scale-x-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <ButtonLink to={site.quoteCta.to} size="sm" className="max-md:hidden lg:max-xl:hidden">
            {site.quoteCta.label}
          </ButtonLink>
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="label flex h-10 items-center gap-3 px-1 text-ink lg:hidden"
          >
            <span>{menuOpen ? 'Close' : 'Menu'}</span>
            <span aria-hidden="true" className="relative block h-3 w-6">
              <span
                className={`absolute left-0 h-[1.5px] w-full bg-current transition-transform duration-300 ease-press ${
                  menuOpen ? 'top-1.5 rotate-45' : 'top-0'
                }`}
              />
              <span
                className={`absolute left-0 h-[1.5px] w-full bg-current transition-transform duration-300 ease-press ${
                  menuOpen ? 'top-1.5 -rotate-45' : 'top-3'
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
