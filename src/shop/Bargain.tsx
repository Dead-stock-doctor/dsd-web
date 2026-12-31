import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { HStack } from '@astryxdesign/core/HStack'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { rupees } from '../format'
import { shopApi, shopQueries, type Deal, type PackItem } from './api'
import { nextOffer } from './catalogue'
import { Stepper } from './Stepper'

type BargainProps = {
  item: PackItem
  deal: Deal | undefined
  /** How many packs are in the order already. */
  count: number
  onAgreed: (deal: Deal) => void
  onClose: () => void
}

/** A talk with the negotiator over one product: how many packs, then up to four offers. */
export function Bargain({ item, deal, count, onAgreed, onClose }: BargainProps) {
  const queryClient = useQueryClient()
  const [packs, setPacks] = useState(Math.max(count, 1))
  const [price, setPrice] = useState(nextOffer(Math.round(item.pack_price * 0.8), deal?.asking ?? item.pack_price))
  const [text, setText] = useState('')
  const log = useRef<HTMLOListElement>(null)
  // In braces: newer browsers return a promise from scrollTo, and React would call it as the clean-up.
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [deal?.messages.length])

  const talk = useMutation({
    mutationFn: (step: () => Promise<Deal>) => step(),
    onSuccess: (next) => {
      queryClient.setQueryData<Deal[]>(shopQueries.deals.queryKey, (deals = []) => [
        ...deals.filter(({ id }) => id !== next.id), next,
      ])
      setText('')
      setPrice((price) => nextOffer(price, next.asking))
      if (next.status === 'agreed') onAgreed(next)
    },
  })
  const isTalking = deal?.status === 'open' || deal?.status === 'final'

  return (
    <Dialog isOpen onOpenChange={(isOpen) => !isOpen && onClose()} width={520} purpose="form">
      <DialogHeader title={`Bargain for ${item.name}`} subtitle={`A pack of ${item.pack_size} is ${rupees(item.pack_price)}`} onOpenChange={onClose} />
      <div className="bargain">
        {!deal ? (
          <>
            <Text>How many packs do you want? More packs can earn a better price. You can bargain once a night for each product.</Text>
            <HStack gap={4} vAlign="center" wrap="wrap">
              <Stepper name="packs" count={packs} max={item.packs} onChange={(next) => setPacks(Math.max(next, 1))} />
              <Button
                label="Start" variant="primary" size="lg" isLoading={talk.isPending}
                onClick={() => talk.mutate(() => shopApi.startDeal(item.sku, packs))}
              />
            </HStack>
          </>
        ) : (
          <>
            <ol className="talk" ref={log} aria-live="polite" tabIndex={0} aria-label="What was said">
              {deal.messages.map((message, i) => (
                <li key={i} className="bubble" data-from={message.from === 'store' ? 'us' : 'cafe'}>
                  <small>{message.from === 'store' ? 'Negotiator' : 'You'}</small>{message.text}
                </li>
              ))}
            </ol>
            {deal.status === 'open' && (
              <div className="offer">
                <NumberInput
                  label="Your offer for one pack" value={price} onChange={setPrice} min={1} max={deal.asking} size="lg" width={180}
                  isIntegerOnly isWheelEnabled={false} formatValue={rupees}
                />
                <TextInput label="Say something" isOptional value={text} onChange={(value) => setText(value.slice(0, 300))} size="lg" width="100%" />
                <Button
                  label="Make the offer" variant="primary" size="lg" isLoading={talk.isPending}
                  onClick={() => talk.mutate(() => shopApi.offer(deal.id, price, text))}
                />
              </div>
            )}
            {isTalking ? (
              <HStack gap={3} vAlign="center" wrap="wrap">
                <Button
                  label={`Take it at ${rupees(deal.asking)}`} size="lg" isDisabled={talk.isPending}
                  variant={deal.status === 'final' ? 'primary' : undefined}
                  onClick={() => talk.mutate(() => shopApi.acceptDeal(deal.id))}
                />
                {deal.status === 'final' && <Button label="Back to the order" size="lg" isDisabled={talk.isPending} onClick={onClose} />}
                <Text color="secondary">
                  {deal.status === 'open' ? `${deal.offers_left} ${deal.offers_left === 1 ? 'offer' : 'offers'} left` : 'This is the last price'}
                </Text>
              </HStack>
            ) : (
              <Button label="Back to the order" variant="primary" size="lg" onClick={onClose} />
            )}
          </>
        )}
        {talk.error && <Banner status="error" title={talk.error.message} />}
      </div>
    </Dialog>
  )
}
