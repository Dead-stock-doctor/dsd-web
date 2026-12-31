import { useCallback, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { Page } from '../Page'
import { STEPS, stepFrom } from './demoSteps'
import './demo.css'

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
}

export default function Demo() {
  const [params, setParams] = useSearchParams()
  const step = stepFrom(params.get('step'))
  const go = useCallback(
    (to: number) => {
      if (to < 1 || to > STEPS.length) return
      setParams((current) => {
        const next = new URLSearchParams(current)
        next.set('step', String(to))
        return next
      })
    },
    [setParams],
  )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (isTyping(event.target) || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowRight') go(step + 1)
      if (event.key === 'ArrowLeft') go(step - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, step])

  const { title, text, link, Live } = STEPS[step - 1]
  return (
    <Page
      title="Guided demo"
      intro="One day in the shop, from the morning shelves to the night's lesson, then the learning curve. Use the arrow keys or the buttons."
      photo="harvest"
    >
      <nav aria-label="Demo steps" className="demo-dots">
        {STEPS.map((item, i) => (
          <button
            key={item.title}
            type="button"
            className="demo-dot"
            aria-label={`Step ${i + 1}: ${item.title}`}
            aria-current={i + 1 === step ? 'step' : undefined}
            onClick={() => go(i + 1)}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <Card padding={5}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">Step {step} of {STEPS.length}</Text>
            <Heading level={2}>{title}</Heading>
            <Text>{text}</Text>
          </VStack>
          <div className="demo-live">
            <Live />
          </div>
          <HStack gap={2} wrap="wrap" vAlign="center">
            <Text type="supporting" color="secondary">What to look at:</Text>
            <Token label={link.label} size="sm" color="green" href={link.href} />
          </HStack>
        </VStack>
      </Card>
      <HStack gap={2}>
        <Button label="Previous" isDisabled={step === 1} onClick={() => go(step - 1)} />
        <Button label="Next" variant="primary" isDisabled={step === STEPS.length} onClick={() => go(step + 1)} />
      </HStack>
    </Page>
  )
}
