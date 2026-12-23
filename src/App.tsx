import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { SESSION_ENDED, api } from './api'
import { Lessons } from './pages/Lessons'
import { TodaysPrices } from './pages/TodaysPrices'
import { useUser } from './user'

// Recharts is large and only this page needs it.
const LearningCurve = lazy(() => import('./pages/LearningCurve'))

const PAGES = [
  { href: '/', label: "Today's prices" },
  { href: '/lessons', label: 'Lessons' },
  { href: '/learning-curve', label: 'Learning curve' },
]

async function signOut() {
  await api.signOut()
  window.dispatchEvent(new Event(SESSION_ENDED))
}

export function App() {
  const { pathname } = useLocation()
  const user = useUser()
  return (
    <AppShell
      contentPadding={6}
      topNav={
        <TopNav
          heading={<TopNavHeading heading="Dead Stock Doctor" headingHref="/" />}
          startContent={PAGES.map((page) => (
            <TopNavItem key={page.href} {...page} isSelected={pathname === page.href} />
          ))}
          endContent={
            user.signed_in && (
              <HStack gap={3} vAlign="center">
                <Text type="supporting" color="secondary">
                  {user.email}
                </Text>
                <Button label="Sign out" variant="ghost" size="sm" clickAction={signOut} />
              </HStack>
            )
          }
        />
      }
    >
      <Suspense fallback={<Spinner size="xl" />}>
        <Routes>
          <Route path="/" element={<TodaysPrices />} />
          <Route path="/lessons" element={<Lessons />} />
          <Route path="/learning-curve" element={<LearningCurve />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  )
}
