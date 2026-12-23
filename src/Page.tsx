import type { ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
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

/** Shown above data that could not be refreshed; the last good data stays on screen. */
export function LoadError({ what, error }: { what: string; error: Error | null }) {
  if (!error) return null
  return (
    <Banner status="error" title={`Could not load ${what}`} description={`${error.message} Retrying.`} />
  )
}
