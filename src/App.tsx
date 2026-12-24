import { lazy, Suspense } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { SESSION_ENDED, api } from './api'
import { Logo } from './Logo'
import { Accounts } from './pages/Accounts'
import { Lessons } from './pages/Lessons'
import { Offers } from './pages/Offers'
import { TodaysPrices } from './pages/TodaysPrices'
import { useUser } from './user'

// Recharts is large and only this page needs it.
export const loadLearningCurve = () => import('./pages/LearningCurve')
const LearningCurve = lazy(loadLearningCurve)

// Not a nested <Routes>: the router ignores `viewTransition` on links inside one.
const PAGES = [
  { href: '/today', label: "Today's prices", Page: TodaysPrices },
  { href: '/offers', label: 'Offers and deals', Page: Offers },
  { href: '/lessons', label: 'Lessons', Page: Lessons },
  { href: '/learning-curve', label: 'Learning curve', Page: LearningCurve },
]
const ACCOUNTS = { href: '/accounts', label: 'Accounts', Page: Accounts }

async function signOut() {
  await api.signOut()
  window.dispatchEvent(new Event(SESSION_ENDED))
}

export function App() {
  const { pathname } = useLocation()
  const user = useUser()
  const isManager = user.role === 'manager'
  const pages = user.signed_in && isManager ? [...PAGES, ACCOUNTS] : PAGES
  const current = pages.find(({ href }) => href === pathname.replace(/\/$/, ''))
  if (!current) return <Navigate to="/today" replace />
  return (
    <AppShell
      contentPadding={6}
      topNav={
        <TopNav
          heading={<TopNavHeading logo={<Logo height={48} />} logoLabel="RotBusters.ai home" headingHref="/" />}
          startContent={pages.map(({ href, label }) => (
            <TopNavItem key={href} href={href} label={label} isSelected={href === current.href} />
          ))}
          endContent={
            user.signed_in && (
              <HStack gap={3} vAlign="center">
                <span className="who">
                  <Text type="supporting" color="secondary">{user.email}</Text>
                </span>
                <Button label="Sign out" variant="ghost" size="sm" clickAction={signOut} />
              </HStack>
            )
          }
        />
      }
    >
      {!isManager && (
        <div className="view-only">
          <Banner status="info" title="You can view everything. A manager must approve you before you can change prices." />
        </div>
      )}
      <Suspense fallback={<Spinner size="xl" />}>
        <current.Page />
      </Suspense>
    </AppShell>
  )
}
