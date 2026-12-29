import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useSearchParams } from 'react-router-dom'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { api, LOGIN_URL, type AccountKind } from './api'
import { Backdrop, PHOTO_CREDIT } from './Backdrop'
import { Logo } from './Logo'
import { queries } from './queries'
import { RouterLink } from './RouterLink'
import { useTitle } from './title'
import { homeOf } from './user'

/** Codes the auth service puts in /today?sign_in= when Google sends the browser back. */
const PROBLEMS: Record<string, string> = {
  not_allowed: 'This account is not on the allow-list. Ask the store manager to add your email.',
  expired: 'Sign-in was cancelled or has expired. Try again.',
  failed: 'Google sign-in could not be verified. Try again.',
  no_google: 'Google sign-in is not set up yet. Use an email and password.',
}

const GoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
    <path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" />
    <path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" />
    <path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z" />
    <path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" />
  </svg>
)

const MIN_PASSWORD = 10

/** With `kind` it makes a new account of that kind; without, it signs in. */
function PasswordForm({ kind }: { kind?: AccountKind }) {
  const isNew = kind !== undefined
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [mistake, setMistake] = useState('')
  const enter = useMutation({
    mutationFn: () => (kind ? api.signUp(email, password, kind) : api.signIn(email, password)),
    onSuccess: (user) => {
      // Nothing the last person saw may stay for this one.
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'me' })
      // Whoever shows this form watches the account, and opens the dashboard once there is one.
      queryClient.setQueryData(queries.me.queryKey, user)
    },
    onError: () => {
      if (!isNew) setPassword('')
    },
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (enter.isPending) return
    let problem = ''
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) problem = 'Enter a full email address.'
    else if (isNew && password.length < MIN_PASSWORD) problem = `Use at least ${MIN_PASSWORD} characters in the password.`
    else if (isNew && password !== again) problem = 'The two passwords are different.'
    setMistake(problem)
    if (!problem) enter.mutate()
  }
  const message = mistake || (!enter.isPending && enter.error?.message)
  return (
    <form className="password-form" onSubmit={submit} noValidate>
      {message && <Banner status="error" title={message} />}
      <TextInput
        label="Email" type="email" htmlName="email" autoComplete="username" size="lg" width="100%"
        value={email} onChange={setEmail}
      />
      <TextInput
        label="Password" type="password" htmlName="password" size="lg" width="100%"
        description={isNew ? `At least ${MIN_PASSWORD} characters` : undefined}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        value={password} onChange={setPassword}
      />
      {isNew && (
        <TextInput
          label="Password again" type="password" htmlName="again" autoComplete="new-password" size="lg" width="100%"
          value={again} onChange={setAgain}
        />
      )}
      <Button
        type="submit" variant="primary" size="lg" label={isNew ? 'Create account' : 'Sign in'}
        isLoading={enter.isPending} isDisabled={!email.trim() || !password || (isNew && !again)}
      />
    </form>
  )
}

const KINDS: Record<AccountKind, { label: string; intro: string }> = {
  customer: { label: 'Shopping', intro: 'Order fresh food at today’s prices and collect it from the store.' },
  business: {
    label: 'Business',
    intro: 'Buy in packs at bulk prices. After this you send your PAN or Aadhaar and one business proof, and a manager checks them.',
  },
  staff: {
    label: 'Store staff',
    intro: 'You can view everything straight away. A manager must approve you before you can change prices.',
  },
}
const FIRST_STAFF = 'Yours is the first staff account, so you will be the manager who approves everyone else.'

type LoginProps = {
  problem?: string
  /** Sign-in is not set up on the server, so the dashboard is open to all. */
  isOff?: boolean
  /** Creating an account instead of using one. */
  isNew?: boolean
}

/**
 * The form alone. AuthGate also shows it, in place of any page that needs an account, so it must not
 * look the account up itself: that would send AuthGate back to loading, over and over.
 */
export function Login({ problem, isOff = false, isNew = false }: LoginProps) {
  const [search, setSearch] = useSearchParams()
  const [hasTriedGoogle, setHasTriedGoogle] = useState(false)
  const options = useQuery(queries.signInOptions)
  useTitle(isNew ? 'Create account' : 'Sign in')
  const message = problem ?? PROBLEMS[search.get('sign_in') ?? '']
  const asked = search.get('for')
  const kind: AccountKind = asked === 'business' || asked === 'staff' ? asked : 'customer'
  const intro = !isNew
    ? 'Shop, order for your business, or run the store.'
    : kind === 'staff' && options.data?.first ? FIRST_STAFF : KINDS[kind].intro
  return (
    <main className="login">
      <div className="login-side">
        <Backdrop photo="grocer" />
        <RouterLink className="login-logo" href="/" aria-label="RotBusters.ai home"><Logo height={48} /></RouterLink>
        <div>
          <p>Good food should reach a table</p>
          <small>{PHOTO_CREDIT}</small>
        </div>
      </div>
      <div className="login-form">
        <div>
          <h1>{isNew ? 'Create account' : 'Sign in'}</h1>
          {isNew && (
            <SegmentedControl
              label="What is the account for?" layout="fill" size="lg" value={kind}
              onChange={(value) => setSearch({ for: value }, { replace: true })}
            >
              {Object.entries(KINDS).map(([value, { label }]) => <SegmentedControlItem key={value} value={value} label={label} />)}
            </SegmentedControl>
          )}
          <p>{intro}</p>
          {message && <Banner status="error" title={message} />}
          <PasswordForm key={kind} kind={isNew ? kind : undefined} />
          {!isNew && (
            <>
              <div className="or">or</div>
              {hasTriedGoogle && <Banner status="info" title={PROBLEMS.no_google} />}
              <button
                type="button"
                className="google-button"
                onClick={() => (options.data?.google ? window.location.assign(LOGIN_URL) : setHasTriedGoogle(true))}
              >
                <GoogleG /> Staff sign-in with Google
              </button>
            </>
          )}
          <p>
            {isNew ? 'Already have an account? ' : 'New here? '}
            <RouterLink href={isNew ? '/login' : '/signup'}>{isNew ? 'Sign in' : 'Create an account'}</RouterLink>
          </p>
          {isOff && <p><RouterLink href="/today">Open the demo store</RouterLink> without an account.</p>}
          {!isNew && !isOff && <p>Forgot your password? Ask a manager to remove your account, then create it again.</p>}
        </div>
      </div>
    </main>
  )
}

function Entrance({ isNew }: { isNew: boolean }) {
  const me = useQuery(queries.me)
  if (me.data?.signed_in) return <Navigate to={homeOf(me.data.role)} replace />
  // The auth service answers with a demo user while sign-in is not set up.
  return <Login isOff={me.data?.signed_in === false} isNew={isNew} />
}

export const LoginPage = () => <Entrance key="login" isNew={false} />
export const SignUpPage = () => <Entrance key="signup" isNew />

export const NOT_ALLOWED = PROBLEMS.not_allowed
