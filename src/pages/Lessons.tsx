import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { VStack } from '@astryxdesign/core/VStack'
import { api, type Lesson, type LessonStatus } from '../api'
import { confidence, percent } from '../format'
import { LoadError, Page } from '../Page'
import { useUser } from '../user'

const STATUS = {
  pinned: { label: 'Pinned', variant: 'info' },
  active: { label: 'Active', variant: 'success' },
  candidate: { label: 'Candidate', variant: 'neutral' },
  retired: { label: 'Retired', variant: 'warning' },
} as const

const ORDER: LessonStatus[] = ['pinned', 'active', 'candidate', 'retired']

function Actions({ lesson }: { lesson: Lesson }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const change = useMutation({
    mutationFn: (status: LessonStatus) => api.setLessonStatus(lesson.lesson_id, status),
    onSuccess: (updated) => {
      showToast({ body: `${updated.lesson_id} is now ${STATUS[updated.status].label.toLowerCase()}` })
      return queryClient.invalidateQueries({ queryKey: ['lessons'] })
    },
    onError: (error) =>
      showToast({ type: 'error', body: `${lesson.lesson_id} was not changed. ${error.message}` }),
  })
  const button = (label: string, status: LessonStatus) => (
    <Button
      label={label}
      size="sm"
      isLoading={change.isPending && change.variables === status}
      isDisabled={change.isPending && change.variables !== status}
      onClick={() => change.mutate(status)}
    />
  )
  return (
    <HStack gap={2}>
      {lesson.status === 'pinned' ? button('Unpin', 'active') : button('Pin', 'pinned')}
      {lesson.status === 'retired' ? button('Restore', 'active') : button('Retire', 'retired')}
    </HStack>
  )
}

const columns = [
  {
    key: 'advice',
    header: 'Lesson',
    width: proportional(3),
    renderCell: (row: Lesson) => (
      <VStack gap={1}>
        <Text weight="semibold">{row.advice}</Text>
        <Text type="supporting" color="secondary">
          {row.lesson_id}: {row.situation}
        </Text>
        {row.evidence && (
          <Text type="supporting" color="secondary">
            Evidence: {row.evidence}
          </Text>
        )}
      </VStack>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    width: pixel(110),
    renderCell: (row: Lesson) => <Badge {...STATUS[row.status]} />,
  },
  {
    key: 'confidence',
    header: 'Confidence',
    width: pixel(120),
    renderCell: (row: Lesson) => (
      <VStack>
        <Text hasTabularNumbers>{percent(confidence(row.alpha, row.beta))}</Text>
        <Text type="supporting" color="secondary">
          α {row.alpha}, β {row.beta}
        </Text>
      </VStack>
    ),
  },
  {
    key: 'times_used',
    header: 'Used',
    width: pixel(80),
    renderCell: (row: Lesson) => <Text hasTabularNumbers>{row.times_used}</Text>,
  },
]

const actionColumn = {
  key: 'actions',
  header: 'Change',
  width: pixel(180),
  renderCell: (row: Lesson) => <Actions lesson={row} />,
}

export function Lessons() {
  const [filter, setFilter] = useState<LessonStatus | 'all'>('all')
  const user = useUser()
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: api.lessons, refetchInterval: 15_000 })
  const rows = (lessons.data ?? [])
    .filter((lesson) => filter === 'all' || lesson.status === filter)
    .sort(
      (a, b) =>
        ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
        confidence(b.alpha, b.beta) - confidence(a.alpha, a.beta),
    )

  return (
    <Page
      title="Lessons"
      intro="What the system learned from past days. Agents always see a pinned lesson first and never see a retired one."
    >
      <SegmentedControl
        label="Filter by status"
        value={filter}
        onChange={(value) => setFilter(value as LessonStatus | 'all')}
      >
        <SegmentedControlItem value="all" label="All" />
        {ORDER.map((status) => (
          <SegmentedControlItem key={status} value={status} label={STATUS[status].label} />
        ))}
      </SegmentedControl>
      <LoadError what="lessons" error={lessons.error} />
      {lessons.data ? (
        <Table
          data={rows}
          columns={user.role === 'manager' ? [...columns, actionColumn] : columns}
          idKey="lesson_id"
          verticalAlign="top"
          emptyState={
            <EmptyState
              isCompact
              title={filter === 'all' ? 'No lessons yet' : 'No lessons with this status'}
              description={
                filter === 'all' ? 'The first ones are written after a day closes.' : undefined
              }
            />
          }
        />
      ) : (
        lessons.isPending && <Skeleton height={240} />
      )}
    </Page>
  )
}
