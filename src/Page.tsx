import type { ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

type PageProps = { title: string; intro: string; children: ReactNode }

export function Page({ title, intro, children }: PageProps) {
  return (
    <VStack gap={6} maxWidth={1200} style={{ marginInline: 'auto' }}>
      <VStack gap={1}>
        <Heading level={1}>{title}</Heading>
        <Text as="p" color="secondary">
          {intro}
        </Text>
      </VStack>
      {children}
    </VStack>
  )
}

type Stat = { label: string; value: string | number | undefined; isHighlight?: boolean }

/** The headline figures of a page. An undefined value is still loading. */
export function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="stats">
      {items.map(({ label, value, isHighlight }) => (
        <div key={label} className="stat" data-highlight={isHighlight}>
          <Text color="inherit">{label}</Text>
          {value === undefined ? <Skeleton height={40} width={80} /> : <strong key={value}>{value}</strong>}
        </div>
      ))}
    </div>
  )
}

/** Shown above data that could not be refreshed; the last good data stays on screen. */
export function LoadError({ what, error }: { what: string; error: Error | null }) {
  if (!error) return null
  return (
    <Banner status="error" title={`Could not load ${what}`} description={`${error.message} Retrying.`} />
  )
}
