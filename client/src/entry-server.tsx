// Server rendering of the public pages, built separately (npm run build) and
// loaded by the Express server. Each page is rendered with the content
// current at that moment, so admin edits appear in the HTML straight away.

import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, matchRoutes, StaticRouterProvider } from 'react-router'
import type { SiteContent } from '../../shared/content'
import { setSiteContent } from './content/site'
import { publicRoutes } from './routes'

const handler = createStaticHandler(publicRoutes)

export async function render(url: string, content: SiteContent): Promise<string> {
  const context = await handler.query(new Request(url))
  if (context instanceof Response) throw new Error(`Unexpected response while rendering ${url}`)
  const router = createStaticRouter(handler.dataRoutes, context)
  // Set the content immediately before the synchronous render, so a render
  // started for another request cannot swap it in between.
  setSiteContent(content)
  return renderToString(
    <StrictMode>
      {/* hydrate={false}: no inline script, which the Content Security Policy would block. */}
      <StaticRouterProvider router={router} context={context} hydrate={false} />
    </StrictMode>,
  )
}

/** Source files of the page at this address, for preloading its code. */
export function pageFiles(pathname: string): string[] {
  return (matchRoutes(publicRoutes, pathname) ?? []).flatMap((m) => {
    const file = (m.route.handle as { file?: string } | undefined)?.file
    return file ? [file] : []
  })
}
