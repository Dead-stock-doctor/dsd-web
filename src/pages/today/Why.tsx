import { Collapsible } from '@astryxdesign/core/Collapsible'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { Proposal } from '../../api'
import { plainReason } from '../../reason'
import { useProductName } from '../../batches'

/** The reason in shop words. */
export function Why({ row }: { row: Proposal }) {
  const productName = useProductName()
  const { title, text } = plainReason(row, productName)
  return (
    <VStack gap={2}>
      {title && <Text weight="semibold">{title}</Text>}
      <Text>{text}</Text>
    </VStack>
  )
}

/** What is behind the reason: the lessons it used, and the agent's own text. */
export function WhyDetails({ row }: { row: Proposal }) {
  const { text } = plainReason(row, useProductName())
  const lessons = row.lesson_ids
  if (lessons.length === 0 && text === row.rationale) return null
  return (
    <VStack gap={2}>
      {lessons.length > 0 && (
        <HStack gap={1} wrap="wrap" vAlign="center">
          <Text type="supporting" color="secondary">Based on</Text>
          {lessons.map((id, i) => (
            <Token
              key={id}
              label={lessons.length > 1 ? `Lesson ${i + 1}` : 'A past lesson'}
              size="sm"
              color="green"
              href={`/lessons?show=${encodeURIComponent(id)}`}
            />
          ))}
        </HStack>
      )}
      {text !== row.rationale && (
        <Collapsible defaultIsOpen={false} trigger={<Text type="supporting" color="secondary">What the agent wrote</Text>}>
          <Text type="supporting" color="secondary">{row.rationale}</Text>
        </Collapsible>
      )}
    </VStack>
  )
}
