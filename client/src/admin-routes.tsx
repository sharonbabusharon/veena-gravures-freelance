import type { RouteObject } from 'react-router'

// The admin panel is downloaded only when someone opens /admin, so it adds
// nothing to the public site's pages. The server never renders it.
const admin = () => import('./admin')
const adminPage = (name: Exclude<keyof Awaited<ReturnType<typeof admin>>, 'AdminLayout'>) => async () => ({
  Component: (await admin())[name],
})

export const adminRoutes: RouteObject[] = [
  {
    path: 'admin',
    lazy: async () => ({ Component: (await admin()).AdminLayout }),
    children: [
      { index: true, lazy: adminPage('EnquiryList') },
      { path: 'enquiries/:reference', lazy: adminPage('EnquiryDetail') },
      { path: 'content/site', lazy: adminPage('SiteEditor') },
      { path: 'content/products', lazy: adminPage('ProductsEditor') },
      { path: 'content/industries', lazy: adminPage('IndustriesEditor') },
      { path: 'content/insights', lazy: adminPage('ArticlesEditor') },
      { path: 'content/process', lazy: adminPage('ProcessEditor') },
      { path: 'users', lazy: adminPage('Users') },
      { path: 'account', lazy: adminPage('Account') },
      { path: '*', lazy: adminPage('AdminNotFound') },
    ],
  },
]
