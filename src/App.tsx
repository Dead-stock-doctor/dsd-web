import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Banner } from '@astryxdesign/core/Banner'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Accounts } from './pages/Accounts'
import { Businesses } from './pages/Businesses'
import { Inventory } from './pages/Inventory'
import { Lessons } from './pages/Lessons'
import { Offers } from './pages/Offers'
import { Orders } from './pages/Orders'
import { TodaysPrices } from './pages/TodaysPrices'
import { Shell } from './Shell'
import { homeOf, useUser } from './user'

// Recharts is large and only this page needs it.
export const loadLearningCurve = () => import('./pages/LearningCurve')
const LearningCurve = lazy(loadLearningCurve)
const Experiments = lazy(() => import('./pages/Experiments'))
const PostMortems = lazy(() => import('./pages/PostMortems'))
const Business = lazy(() => import('./pages/Business'))
const WhatIf = lazy(() => import('./pages/WhatIf'))
const Demo = lazy(() => import('./pages/Demo'))

type PageLink = {
  href: string
  label: string
  Page: ComponentType
  who?: 'manager' | 'signed-in manager'
  /** false: reached from another page (the Learning page links these), so the top bar fits on one line */
  inMenu?: boolean
}

// Not a nested <Routes>: the router ignores `viewTransition` on links inside one.
const PAGES: PageLink[] = [
  { href: '/today', label: "Today's prices", Page: TodaysPrices },
  { href: '/inventory', label: 'Inventory', Page: Inventory },
  { href: '/offers', label: 'Offers', Page: Offers },
  { href: '/orders', label: 'Orders', Page: Orders },
  { href: '/businesses', label: 'Businesses', Page: Businesses, who: 'manager' },
  { href: '/lessons', label: 'Lessons', Page: Lessons },
  { href: '/learning-curve', label: 'Learning', Page: LearningCurve },
  { href: '/post-mortems', label: 'Post-mortems', Page: PostMortems, inMenu: false },
  { href: '/experiments', label: 'Experiments', Page: Experiments, inMenu: false },
  { href: '/business-report', label: 'Business', Page: Business, inMenu: false },
  { href: '/what-if', label: 'What-if', Page: WhatIf },
  { href: '/demo', label: 'Demo', Page: Demo },
  { href: '/accounts', label: 'Accounts', Page: Accounts, who: 'signed-in manager' },
]

export function App() {
  const { pathname } = useLocation()
  const user = useUser()
  const isManager = user.role === 'manager'
  if (!isManager && user.role !== 'viewer') return <Navigate to={homeOf(user.role)} replace />
  const pages = PAGES.filter(({ who }) => !who || (isManager && (who === 'manager' || user.signed_in)))
  const current = pages.find(({ href }) => href === pathname.replace(/\/$/, ''))
  if (!current) return <Navigate to="/today" replace />
  return (
    <Shell home="/" pages={pages.filter(({ inMenu }) => inMenu !== false)} current={current.inMenu === false ? '/learning-curve' : current.href}>
      {!isManager && (
        <div className="view-only">
          <Banner status="info" title="You can view everything. A manager must approve you before you can change prices." />
        </div>
      )}
      <Suspense fallback={<Spinner size="xl" />}>
        <current.Page />
      </Suspense>
    </Shell>
  )
}
