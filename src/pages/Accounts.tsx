import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { VStack } from '@astryxdesign/core/VStack'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { api, type Account, type Role, type StaffRole } from '../api'
import { LoadError, Page } from '../Page'
import { queries } from '../queries'
import { useUser } from '../user'

function Actions({ account }: { account: Account }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const user = useUser()
  const [isRemoving, setIsRemoving] = useState(false)
  const refresh = () => queryClient.invalidateQueries({ queryKey: queries.accounts.queryKey })
  const onError = (error: Error) => {
    showToast({ type: 'error', body: `Nothing was changed. ${error.message}` })
    void refresh()
  }
  const change = useMutation({
    mutationFn: (role: StaffRole) => api.setRole(account.id, role),
    onSuccess: ({ role }) => {
      showToast({ body: `${account.email} can ${role === 'manager' ? 'now approve prices' : 'only view now'}` })
      return refresh()
    },
    onError,
  })
  const remove = useMutation({
    mutationFn: () => api.removeAccount(account.id),
    onSuccess: () => {
      showToast({ body: `${account.email} was removed` })
      return refresh()
    },
    onError,
  })

  if (account.email === user.email) return <Text color="secondary">You</Text>
  if (isRemoving) {
    return (
      <HStack gap={2}>
        <Button
          label="Yes, remove" variant="destructive" isLoading={remove.isPending}
          onClick={() => remove.mutate()}
        />
        <Button label="Keep" isDisabled={remove.isPending} onClick={() => setIsRemoving(false)} />
      </HStack>
    )
  }
  const isManager = account.role === 'manager'
  const isStaff = isManager || account.role === 'viewer'
  return (
    <HStack gap={2}>
      {isStaff && (
        <Button
          label={isManager ? 'Make view only' : 'Approve as manager'} variant={isManager ? 'secondary' : 'primary'}
          isLoading={change.isPending} onClick={() => change.mutate(isManager ? 'viewer' : 'manager')}
        />
      )}
      <Button label="Remove" isDisabled={change.isPending} onClick={() => setIsRemoving(true)} />
    </HStack>
  )
}

const joined = (row: Account) =>
  new Date(row.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const Initial = ({ account }: { account: Account }) => (
  <span className="initial" data-role={account.role} aria-hidden>{account.email.charAt(0).toUpperCase()}</span>
)

const ACCESS = {
  manager: { label: 'Manager', variant: 'green' },
  viewer: { label: 'View only', variant: 'yellow' },
  customer: { label: 'Customer', variant: 'blue' },
  business: { label: 'Business', variant: 'purple' },
} as const

const Access = ({ role }: { role: Role }) => <Badge {...ACCESS[role]} />

/** One card per person, for screens too narrow to show the table with its buttons. */
function People({ accounts }: { accounts: Account[] }) {
  return (
    <ul className="people">
      {accounts.map((account) => (
        <li key={account.id} className="person">
          <Initial account={account} />
          <VStack gap={1}>
            <Text weight="semibold">{account.email}</Text>
            <HStack gap={2} vAlign="center">
              <Access role={account.role} />
              <Text type="supporting" color="secondary">Joined {joined(account)}</Text>
            </HStack>
          </VStack>
          <Actions account={account} />
        </li>
      ))}
    </ul>
  )
}

const columns = [
  {
    key: 'email',
    header: 'Email',
    width: proportional(2, { minWidth: 260 }),
    renderCell: (row: Account) => (
      <HStack gap={3} vAlign="center">
        <Initial account={row} />
        <Text weight="semibold">{row.email}</Text>
      </HStack>
    ),
  },
  {
    key: 'role',
    header: 'Access',
    width: pixel(130),
    renderCell: (row: Account) => <Access role={row.role} />,
  },
  {
    key: 'created_at',
    header: 'Joined',
    width: pixel(130),
    renderCell: (row: Account) => <Text>{joined(row)}</Text>,
  },
  {
    key: 'actions',
    header: 'Change',
    width: pixel(320),
    renderCell: (row: Account) => <Actions account={row} />,
  },
]

export function Accounts() {
  const accounts = useQuery(queries.accounts)
  const isNarrow = useMediaQuery('(max-width: 900px)')
  const count = (role: Role) => accounts.data?.filter((account) => account.role === role).length
  return (
    <Page
      title="Accounts"
      intro="New staff can only view. Approve someone as a manager only if you know the email is really theirs: sign-up does not check it."
      photo="poultry"
      stats={[
        { label: 'Managers, who can approve prices', value: count('manager') },
        { label: 'View only', value: count('viewer') },
        { label: 'Customers', value: count('customer') },
        { label: 'Businesses', value: count('business') },
      ]}
    >
      <LoadError what="accounts" error={accounts.error} />
      {accounts.data && isNarrow ? (
        <People accounts={accounts.data} />
      ) : (
        <Card padding={5}>
          {accounts.data ? (
            <Table data={accounts.data} columns={columns} idKey="id" />
          ) : (
            accounts.isPending && <Skeleton height={160} />
          )}
        </Card>
      )}
    </Page>
  )
}
