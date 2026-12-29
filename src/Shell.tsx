import type { ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { SESSION_ENDED, api } from './api'
import { Logo } from './Logo'
import { useUser } from './user'

async function signOut() {
  await api.signOut()
  window.dispatchEvent(new Event(SESSION_ENDED))
}

type ShellProps = {
  home: string
  pages: { href: string; label: string }[]
  /** The page that is open. */
  current: string
  /** Beside the person's email, such as the basket. */
  extra?: ReactNode
  children: ReactNode
}

/** The green bar and the space under it, the same for staff, customers and businesses. */
export function Shell({ home, pages, current, extra, children }: ShellProps) {
  const user = useUser()
  return (
    <AppShell
      contentPadding={6}
      topNav={
        <TopNav
          heading={<TopNavHeading logo={<Logo height={36} />} logoLabel="RotBusters.ai home" headingHref={home} />}
          startContent={pages.map(({ href, label }) => (
            <TopNavItem key={href} href={href} label={label} isSelected={href === current} />
          ))}
          endContent={
            <HStack gap={3} vAlign="center">
              {extra}
              {user.signed_in && (
                <>
                  <span className="who">
                    <Text type="supporting" color="secondary">{user.email}</Text>
                  </span>
                  <Button label="Sign out" variant="ghost" clickAction={signOut} />
                </>
              )}
            </HStack>
          }
        />
      }
    >
      {children}
    </AppShell>
  )
}
