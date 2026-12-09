import { Link } from 'react-router'
import { site } from '../../content/site'

/** Veena Group mark beside the company name, set in Bodoni. */
export function BrandLockup({ tone = 'dark', onClick }: { tone?: 'dark' | 'light'; onClick?: () => void }) {
  const light = tone === 'light'
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-3" aria-label={`${site.brand.name}, home`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center ${light ? 'bg-sheet' : ''}`}>
        <img src={site.brand.logo} alt="" width={48} height={48} className="h-11 w-11 object-contain" />
      </span>
      <span className="leading-none">
        <span className={`display block whitespace-nowrap text-[1.15rem] sm:text-[1.35rem] tracking-[-0.01em] ${light ? 'text-film' : 'text-ink'}`}>
          {site.brand.name}
        </span>
        <span className={`label mt-1.5 block text-[0.5625rem] ${light ? 'text-film/60' : 'text-steel'}`}>
          {site.brand.group}
        </span>
      </span>
    </Link>
  )
}
