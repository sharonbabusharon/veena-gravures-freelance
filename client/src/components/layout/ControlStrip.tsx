import { Link } from 'react-router'
import { moqLine, site } from '../../content/site'

const PATCHES = ['bg-plate-c', 'bg-plate-m', 'bg-plate-y', 'bg-indigo', 'bg-signal']

/**
 * The thin bar across the top of every page. It is styled like the colour
 * control strip printed along the edge of a gravure web, and it carries the
 * site's most important commercial message: this is a B2B, bulk-only supplier.
 */
export function ControlStrip() {
  return (
    <div className="bg-ink text-film/85">
      <div className="shell flex h-9 items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden="true" className="flex shrink-0 gap-[3px]">
            {PATCHES.map((p) => (
              <span key={p} className={`h-2.5 w-2.5 ${p} ring-1 ring-film/15`} />
            ))}
          </span>
          <p className="label truncate text-[0.625rem]">
            <span className="hidden md:inline">{site.b2b.headline} · </span>
            <span className="text-film">{site.b2b.bulkOnly}</span>
            <span className="hidden sm:inline"> · {moqLine()}</span>
          </p>
        </div>
        <Link
          to={site.quoteCta.to}
          className="label hidden shrink-0 text-[0.625rem] text-film underline decoration-signal decoration-2 underline-offset-4 transition-colors hover:text-white lg:inline"
        >
          Business enquiries
        </Link>
      </div>
    </div>
  )
}
