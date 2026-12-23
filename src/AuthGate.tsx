import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Center } from '@astryxdesign/core/Center'
import { Heading } from '@astryxdesign/core/Heading'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { ApiError, LOGIN_URL, SESSION_ENDED, api, type User } from './api'
import { UserContext } from './user'

/** Codes the auth service puts in /?sign_in= when Google sends the browser back. */
const PROBLEMS: Record<string, string> = {
  not_allowed: 'This account is not on the allow-list.',
  expired: 'Sign-in was cancelled or has expired. Try again.',
  failed: 'Google sign-in could not be verified. Try again.',
}

const DEMO: User = { email: 'demo@localhost', role: 'manager', signed_in: false }

/** Auth is a stretch service, so `npm run dev` works without it. The built app never does this. */
async function loadUser(): Promise<User> {
  try {
    return await api.me()
  } catch (error) {
    const isDown = error instanceof ApiError && (error.status === 0 || error.status >= 500)
    if (import.meta.env.DEV && isDown) return DEMO
    throw error
  }
}

const Screen = ({ children }: { children: ReactNode }) => (
  <Center height="100dvh">{children}</Center>
)

function SignIn({ problem }: { problem?: string }) {
  return (
    <Screen>
      <Card maxWidth={400} padding={6}>
        <VStack gap={4}>
          <Heading level={1}>Dead Stock Doctor</Heading>
          <Text color="secondary">Sign in with a store account to see and approve prices.</Text>
          {problem && <Banner status="error" title={problem} />}
          <Button
            label="Sign in with Google"
            variant="primary"
            onClick={() => window.location.assign(LOGIN_URL)}
          />
        </VStack>
      </Card>
    </Screen>
  )
}

/** Shows the app only to a signed-in user. If the auth service is down, nothing is shown. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [search] = useSearchParams()
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: loadUser, staleTime: 60_000, retry: false })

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
    return <SignIn problem={PROBLEMS[search.get('sign_in') ?? '']} />
  if (me.error instanceof ApiError && me.error.status === 403)
    return <SignIn problem={PROBLEMS.not_allowed} />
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
