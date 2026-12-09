import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import { RootLayout } from './components/layout/RootLayout'
import { SmoothScroll } from './lib/smooth-scroll'

// Each page is downloaded on its own, when it is first visited. `handle.file`
// names the page's source file so the server can tell the browser to fetch
// that page's code alongside the main bundle instead of after it.
function page(file: string, load: () => Promise<{ default: ComponentType }>): Pick<RouteObject, 'lazy' | 'handle'> {
  return { handle: { file }, lazy: async () => ({ Component: (await load()).default }) }
}

export const publicRoutes: RouteObject[] = [
  {
    element: (
      <SmoothScroll>
        <RootLayout />
      </SmoothScroll>
    ),
    children: [
      { index: true, ...page('src/pages/Home.tsx', () => import('./pages/Home')) },
      { path: 'products', ...page('src/pages/Products.tsx', () => import('./pages/Products')) },
      { path: 'products/:slug', ...page('src/pages/ProductDetail.tsx', () => import('./pages/ProductDetail')) },
      { path: 'industries', ...page('src/pages/Industries.tsx', () => import('./pages/Industries')) },
      { path: 'process', ...page('src/pages/Process.tsx', () => import('./pages/Process')) },
      { path: 'about', ...page('src/pages/About.tsx', () => import('./pages/About')) },
      { path: 'insights', ...page('src/pages/Insights.tsx', () => import('./pages/Insights')) },
      { path: 'insights/:slug', ...page('src/pages/Article.tsx', () => import('./pages/Article')) },
      { path: 'contact', ...page('src/pages/Contact.tsx', () => import('./pages/Contact')) },
      { path: '*', ...page('src/pages/NotFound.tsx', () => import('./pages/NotFound')) },
    ],
  },
]
