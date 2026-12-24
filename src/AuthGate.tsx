import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { Spinner } from '@astryxdesign/core/Spinner'
import { ApiError, SESSION_ENDED } from './api'
import { Login, NOT_ALLOWED } from './LoginPage'
import { queries } from './queries'
import { UserContext } from './user'

const Screen = ({ children }: { children: ReactNode }) => (
  <Center height="100dvh">{children}</Center>
)

/** Shows the app only to a signed-in user. If the auth service is down, nothing is shown. */
export function AuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const me = useQuery(queries.me)

  useEffect(() => {
    const onEnded = () => {
      // Ask again only if the page still believes someone is signed in.
      if (queryClient.getQueryData(['me'])) void queryClient.resetQueries({ queryKey: ['me'] })
    }
    window.addEventListener(SESSION_ENDED, onEnded)
    return () => window.removeEventListener(SESSION_ENDED, onEnded)
  }, [queryClient])

  if (me.data) return <UserContext value={me.data}>{children}</UserContext>
  if (!me.error) {
    return (
      <Screen>
        <Spinner size="xl" />
      </Screen>
    )
  }
  if (me.error instanceof ApiError && me.error.status === 401)
    return <Login />
  if (me.error instanceof ApiError && me.error.status === 403)
    return <Login problem={NOT_ALLOWED} />
  return (
    <Screen>
      <Banner
        status="error"
        title="Sign-in is unavailable"
        description={me.error.message}
        endContent={<Button label="Try again" onClick={() => void me.refetch()} />}
      />
    </Screen>
  )
}
