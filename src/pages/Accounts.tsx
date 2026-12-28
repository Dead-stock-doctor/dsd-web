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
import { api, type Account, type User } from '../api'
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
    mutationFn: (role: User['role']) => api.setRole(account.id, role),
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
  return (
    <HStack gap={2}>
      <Button
        label={isManager ? 'Make view only' : 'Approve as manager'} variant={isManager ? 'secondary' : 'primary'}
        isLoading={change.isPending} onClick={() => change.mutate(isManager ? 'viewer' : 'manager')}
      />
      <Button label="Remove" isDisabled={change.isPending} onClick={() => setIsRemoving(true)} />
    </HStack>
  )
}

const columns = [
  {
    key: 'email',
    header: 'Email',
    width: proportional(2, { minWidth: 260 }),
    renderCell: (row: Account) => (
      <HStack gap={3} vAlign="center">
        <span className="initial" data-role={row.role} aria-hidden>{row.email.charAt(0).toUpperCase()}</span>
        <Text weight="semibold">{row.email}</Text>
      </HStack>
    ),
  },
  {
    key: 'role',
    header: 'Access',
    width: pixel(130),
    renderCell: (row: Account) =>
      row.role === 'manager' ? <Badge label="Manager" variant="green" /> : <Badge label="View only" variant="yellow" />,
  },
  {
    key: 'created_at',
    header: 'Joined',
    width: pixel(130),
    renderCell: (row: Account) => (
      <Text>{new Date(row.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
    ),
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
  const count = (role: User['role']) => accounts.data?.filter((account) => account.role === role).length
  return (
    <Page
      title="Accounts"
      intro="New people can only view. Approve someone as a manager only if you know the email is really theirs: sign-up does not check it."
      photo="poultry"
      stats={[
        { label: 'Managers, who can approve prices', value: count('manager') },
        { label: 'View only', value: count('viewer') },
      ]}
    >
      <LoadError what="accounts" error={accounts.error} />
      <Card padding={5}>
        {accounts.data ? (
          <Table data={accounts.data} columns={columns} idKey="id" />
        ) : (
          accounts.isPending && <Skeleton height={160} />
        )}
      </Card>
    </Page>
  )
}
