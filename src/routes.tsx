import { Suspense, lazy } from 'react'
import { Outlet } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { LinkProvider } from '@astryxdesign/core/Link'
import { Home } from './home/Home'
import { LoginPage, SignUpPage } from './LoginPage'
import { warmData } from './queries'
import { RouterLink } from './RouterLink'

// The home page is public and light. The dashboard is a separate download that starts once the
// home page is idle, so it is ready to slide in.
const loadDashboard = () => import('./Dashboard')
const Dashboard = lazy(loadDashboard)
const Storefront = lazy(() => import('./shop/Storefront'))
setTimeout(() => {
  void loadDashboard().then(({ loadLearningCurve }) => loadLearningCurve())
  void warmData()
}, 1500)

function Root() {
  return (
    <LinkProvider component={RouterLink}>
      <Suspense>
        <Outlet />
      </Suspense>
    </LinkProvider>
  )
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignUpPage /> },
      { path: '/shop/*', element: <Storefront /> },
      { path: '/business/*', element: <Storefront /> },
      { path: '*', element: <Dashboard /> },
    ],
  },
]
