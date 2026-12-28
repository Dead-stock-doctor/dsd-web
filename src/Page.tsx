import { useEffect, useRef, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Backdrop, type Photo } from './Backdrop'
import { focusTitle } from './motion'
import { useTitle } from './title'

type PageProps = {
  title: string
  intro: string
  photo: Photo
  /** Headline figures, in one strip under the title. */
  stats?: Stat[]
  children: ReactNode
}

export function Page({ title, intro, photo, stats, children }: PageProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useTitle(title)
  useEffect(() => focusTitle(heading.current), [])
  return (
    <VStack gap={6} maxWidth={1200} style={{ marginInline: 'auto' }}>
      <header className="page-head">
        <div className="band">
          <Backdrop photo={photo} />
          <Heading level={1} ref={heading} tabIndex={-1}>{title}</Heading>
          <Text as="p" color="secondary">
            {intro}
          </Text>
        </div>
        {stats && stats.length > 0 && <Stats items={stats} />}
      </header>
      {children}
    </VStack>
  )
}

export type Stat = { label: string; value: string | number | undefined; isHighlight?: boolean }

/** The headline figures of a page. An undefined value is still loading. */
function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="stats">
      {items.map(({ label, value, isHighlight }) => (
        <div key={label} className="stat" data-highlight={isHighlight}>
          <Text color="inherit">{label}</Text>
          <strong>{value ?? <Skeleton height="1.15em" width={80} />}</strong>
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
