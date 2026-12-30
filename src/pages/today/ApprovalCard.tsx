import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Clock } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { Agent } from '../../Agent'
import { api, ApiError, type Proposal } from '../../api'
import { useBatch, useFood, useProductName } from '../../batches'
import { isPrivate } from '../../day'
import { cut, rupees, timeLeft } from '../../format'
import { ProductArt } from '../../products/ProductArt'
import { useUser } from '../../user'
import { Why, WhyDetails } from './Why'

const URGENT_HOURS = 6

function Approval({ proposal, name }: { proposal: Proposal; name: string }) {
  const [price, setPrice] = useState(proposal.price ?? proposal.current_price)
  const [isUnreadable, setIsUnreadable] = useState(false)
  const showToast = useToast()
  const queryClient = useQueryClient()
  const user = useUser()
  const [isConfirming, setIsConfirming] = useState(false)
  const isOverride = price !== proposal.price
  // D64: an override may not go below the floor; below unit cost it sells at a loss, so ask first.
  const isBelowFloor = isOverride && price < proposal.floor_price
  const isBelowCost = isOverride && proposal.unit_cost != null && price < proposal.unit_cost

  const approve = useMutation({
    mutationFn: (confirm: boolean) => api.approve(proposal.proposal_id, isOverride ? price : undefined, confirm),
    onSuccess: () => {
      setIsConfirming(false)
      showToast({ body: `${name} approved at ${rupees(price)}` })
      queryClient.setQueryData<Proposal[]>(['proposals'], (rows) =>
        rows?.filter((row) => row.proposal_id !== proposal.proposal_id),
      )
      return queryClient.invalidateQueries()
    },
    onError: (error) => {
      // The server asks for a confirmation the page did not know it needed (no unit cost in the view).
      if (error instanceof ApiError && error.status === 428) return setIsConfirming(true)
      setIsConfirming(false)
      showToast({ type: 'error', body: `${name} was not approved. ${error.message}` })
    },
  })

  if (user.role !== 'manager') return <Text color="secondary">Waiting for a manager</Text>
  return (
    <HStack gap={2} vAlign="start" wrap="wrap">
      <NumberInput
        label={`Price for ${name}`}
        isLabelHidden
        value={price}
        onChange={setPrice}
        onEntryErrorChange={(error) => setIsUnreadable(error !== null)}
        min={1}
        max={proposal.current_price}
        isWheelEnabled={false}
        formatValue={rupees}
        width={120}
        size="lg"
        isDisabled={approve.isPending}
        status={
          isBelowFloor
            ? { type: 'error', message: `Not allowed below the ${rupees(proposal.floor_price)} floor` }
            : isBelowCost
              ? { type: 'warning', message: `Below the ${rupees(proposal.unit_cost ?? 0)} cost` }
              : undefined
        }
      />
      <Button
        label={isOverride ? `Set to ${rupees(price)}` : 'Approve'}
        variant="primary"
        size="lg"
        isLoading={approve.isPending && !isConfirming}
        isDisabled={isUnreadable || isBelowFloor}
        onClick={() => (isBelowCost ? setIsConfirming(true) : approve.mutate(false))}
      />
      <AlertDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Sell ${name} below cost?`}
        description={
          `${rupees(price)} is below what this batch cost` +
          (proposal.unit_cost != null ? ` (${rupees(proposal.unit_cost)} a unit)` : '') +
          ', so every unit sold at this price loses money.'
        }
        cancelLabel="Keep the price"
        actionLabel={`Set to ${rupees(price)}`}
        isActionLoading={approve.isPending}
        onAction={() => approve.mutate(true)}
      />
    </HStack>
  )
}

/** One proposal that needs a yes: what it is, the old and new price, why, and the button. */
export function ApprovalCard({ row }: { row: Proposal }) {
  const batch = useBatch(row.batch_id)
  const name = useProductName()(row.sku)
  const price = row.price ?? row.current_price
  return (
    <li className="approval" data-food={useFood(row.sku)}>
      <div className="approval-art">
        <ProductArt sku={row.sku} size={152} />
        <span className="price-tag">{cut(row.list_price, price)}</span>
      </div>
      <div className="approval-body">
        <HStack gap={3} wrap="wrap" vAlign="center">
          <Agent agent={row.agent} />
          {batch && (
            <span className="time-left" data-urgent={batch.hours_to_expiry <= URGENT_HOURS}>
              <Clock size={15} aria-hidden /> {timeLeft(batch.hours_to_expiry)}
            </span>
          )}
          {batch && <Text type="supporting" color="secondary">{batch.units} units</Text>}
        </HStack>
        <Heading level={3}>{name}</Heading>
        <p className="price-change">
          <s aria-label={`Now ${rupees(row.current_price)}`}>{rupees(row.current_price)}</s>
          <strong>{rupees(price)}</strong>
        </p>
        <Why row={row} />
        {isPrivate(row) && <Text weight="semibold">A private price: the shelf label stays as it is.</Text>}
        <Approval proposal={row} name={name} />
        <WhyDetails row={row} />
      </div>
    </li>
  )
}
