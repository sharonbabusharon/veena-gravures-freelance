import '@fontsource-variable/bodoni-moda/opsz.css'
import '@fontsource-variable/bodoni-moda/opsz-italic.css'
import '@fontsource-variable/archivo/wdth.css'
import './styles/index.css'

import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { createBrowserRouter, matchRoutes, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { adminRoutes } from './admin-routes'
import { publicRoutes } from './routes'

const routes = [...publicRoutes, ...adminRoutes]

/**
 * Load the code of the page being opened before the first render. For a page
 * the server rendered, the first render must match its HTML exactly, so the
 * page component has to be ready rather than arriving a moment later.
 */
async function loadCurrentPage() {
  const matches = matchRoutes(routes, window.location) ?? []
  await Promise.all(
    matches.map(async ({ route }) => {
      if (typeof route.lazy !== 'function') return
      const loaded = await (route.lazy as () => Promise<Partial<RouteObject>>)()
      Object.assign(route, { ...loaded, lazy: undefined })
    }),
  )
}

await loadCurrentPage()

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes)} />
  </StrictMode>
)

// Public pages arrive already rendered by the server; the admin panel, and
// every page in development, start empty.
if (container.firstElementChild) hydrateRoot(container, app)
else createRoot(container).render(app)
