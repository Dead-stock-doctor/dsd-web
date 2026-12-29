import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { api } from '../api'
import { useBatches } from '../batches'
import { FOOD, isReduced, rupees, sentence, timeLeft } from '../format'
import { LoadError, Page } from '../Page'
import { PictureNote } from '../PictureNote'
import { ProductArt } from '../products/ProductArt'
import { queries } from '../queries'
import { useUser } from '../user'
import { stockRows, type StockRow } from './stockRows'
import './inventory.css'

const USUAL = 20
const MOST = 1000

function Restock({ row }: { row: StockRow }) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [units, setUnits] = useState(USUAL)
  const [isWrong, setIsWrong] = useState(false)
  // Kept until the server has answered, so a second try after a lost answer does not bring a second delivery.
  const delivery = useRef<string>(undefined)
  const restock = useMutation({
    mutationFn: () => api.restock(row.sku, units, (delivery.current ??= crypto.randomUUID())),
    onSuccess: () => {
      delivery.current = undefined
      showToast({ body: `${units} ${row.name} added to the shelf` })
      return queryClient.invalidateQueries({ queryKey: queries.batches.queryKey })
    },
    onError: (error) => showToast({ type: 'error', body: `${row.name} was not restocked. ${error.message}` }),
  })
  return (
    <div className="restock">
      <NumberInput
        label={`Units of ${row.name} to add`} isLabelHidden value={units} min={1} max={MOST} isIntegerOnly isWheelEnabled={false}
        width={88} size="lg" isDisabled={restock.isPending} onEntryErrorChange={(error) => setIsWrong(error !== null)}
        onChange={(value) => {
          delivery.current = undefined
          setUnits(value)
        }}
      />
      <Button
        label="Restock" aria-label={`Restock ${row.name}`} size="lg" variant={row.units === 0 ? 'primary' : 'secondary'}
        isLoading={restock.isPending} isDisabled={isWrong} onClick={() => restock.mutate()}
      />
    </div>
  )
}

function Product({ row, canRestock }: { row: StockRow; canRestock: boolean }) {
  const isGone = row.units === 0
  return (
    <li className="stock-item" data-food={row.category} data-out={isGone}>
      <div className="stock-art"><ProductArt sku={row.sku} size={96} /></div>
      <div className="stock-body">
        <div>
          <Text weight="semibold">{row.name}</Text>
          <Text type="supporting" color="secondary">{sentence(FOOD[row.category] ?? row.category)}</Text>
        </div>
        <p className="units"><strong>{isGone ? 'Out of stock' : row.units}</strong>{!isGone && ' units'}</p>
        <dl>
          <div><dt>Original price</dt><dd>{rupees(row.original)}</dd></div>
          {!isGone && <div><dt>Price now</dt><dd data-cut={isReduced(row.original, row.price)}>{rupees(row.price)}</dd></div>}
          {row.hoursLeft !== null && <div><dt>First to expire</dt><dd>{timeLeft(row.hoursLeft)}</dd></div>}
        </dl>
        {canRestock && <Restock row={row} />}
      </div>
    </li>
  )
}

const FILTERS = { all: 'Everything', in: 'In stock', out: 'Out of stock' }

export function Inventory() {
  const batches = useBatches()
  const user = useUser()
  const [filter, setFilter] = useState('all')
  const rows = batches.data && stockRows(batches.data)
  const out = rows?.filter(({ units }) => units === 0).length
  const shown = rows?.filter(({ units }) => filter === 'all' || (filter === 'out') === (units === 0))
  return (
    <Page
      title="Inventory" photo="farmer"
      intro="Everything the store sells, with its original price. Restocked food goes on sale straight away at that price."
      stats={[
        { label: 'Products in stock', value: rows && rows.length - out! },
        { label: 'Out of stock', value: out, isHighlight: !!out },
        { label: 'Units on the shelf', value: rows?.reduce((sum, { units }) => sum + units, 0) },
        { label: 'Worth at today’s prices', value: rows && rupees(Math.round(batches.data!.filter(({ status }) => status === 'active').reduce((sum, { units, price }) => sum + units * price, 0))) },
      ]}
    >
      <LoadError what="the inventory" error={batches.error} />
      <SegmentedControl label="Show" value={filter} onChange={setFilter} size="lg">
        {Object.entries(FILTERS).map(([value, label]) => <SegmentedControlItem key={value} value={value} label={label} />)}
      </SegmentedControl>
      {shown ? (
        shown.length > 0 ? (
          <ul className="stock">
            {shown.map((row) => <Product key={row.sku} row={row} canRestock={user.role === 'manager'} />)}
          </ul>
        ) : (
          <PictureNote skus={['EGGS', 'MILK', 'TOMATO']} title={filter === 'out' ? 'Nothing has run out' : 'The shelf is empty'} />
        )
      ) : batches.isPending && <Skeleton height={420} />}
    </Page>
  )
}
