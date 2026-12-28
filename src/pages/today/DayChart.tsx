import { useState } from 'react'
import { HStack } from '@astryxdesign/core/HStack'
import { Package } from 'lucide-react'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Agent } from '../../Agent'
import type { Mark, ProductDay } from '../../day'
import { cut, isReduced, rupees } from '../../format'
import { FoodTile } from '../../products/FoodTile'
import { useProductName } from '../../batches'
import { Why, WhyDetails } from './Why'

const OPENS = 8
const CLOSES = 22
const HOURS = [8, 10, 12, 14, 16, 18, 20, 22]
const at = (hour: number) => `${((hour - OPENS) / (CLOSES - OPENS)) * 100}%`

const WHO = { auto: 'Automatic', manager: 'Approved by a manager' }

function describe({ kind, price, isLower, by }: Mark) {
  const change = `price ${isLower ? 'cut to' : 'kept at'} ${rupees(price)}`
  if (kind === 'kept') return change
  return `${kind === 'kit' ? 'new kit, ' : ''}${change}, ${WHO[by].toLowerCase()}`
}

/** Each product's day on one line: a tag where something changed, a dot where the price was checked and kept. */
export function DayChart({ days }: { days: ProductDay[] }) {
  const productName = useProductName()
  const marks = days.flatMap((day) => day.marks)
  const newest = marks.filter(({ kind }) => kind !== 'kept').sort((a, b) => b.row.sim_hour - a.row.sim_hour)[0]
  const [chosen, setChosen] = useState<string>()
  const shown = marks.find(({ row }) => row.proposal_id === chosen) ?? newest ?? marks[0]

  return (
    <VStack gap={5}>
      <ul className="legend" aria-label="Key">
        <li><i data-by="auto" /> Automatic</li>
        <li><i data-by="manager" /> Approved by a manager</li>
        <li><Package size={15} aria-hidden /> Sold as a kit</li>
        <li><i data-kind="kept" /> Checked, price kept</li>
      </ul>
      <div className="day" role="group" aria-label="Prices through the day. Choose a mark to see why.">
        <div className="day-row" aria-hidden>
          <div className="day-hours">
            {HOURS.map((hour) => <span key={hour} style={{ left: at(hour) }}>{hour}:00</span>)}
          </div>
        </div>
        {days.map(({ batchId, sku, listPrice, price, marks }) => (
          <div className="day-row" key={batchId}>
            <div className="day-item">
              <FoodTile sku={sku} size={44} />
              <Text weight="semibold">{productName(sku)}</Text>
            </div>
            <div className="day-track">
              {marks.map((mark) => (
                <button
                  key={mark.row.proposal_id}
                  type="button"
                  className="mark"
                  data-kind={mark.kind}
                  data-by={mark.by}
                  aria-pressed={mark === shown}
                  aria-label={`${productName(sku)}, ${mark.row.sim_hour}:00, ${describe(mark)}`}
                  style={{ left: at(mark.row.sim_hour) }}
                  onClick={() => setChosen(mark.row.proposal_id)}
                >
                  <span>
                    {mark.kind === 'kit' && <Package size={14} aria-hidden />}
                    {mark.isLower && rupees(mark.price)}
                  </span>
                </button>
              ))}
            </div>
            <div className="day-price">
              <strong>{rupees(price)}</strong>
              <Text type="supporting" color="secondary">{isReduced(listPrice, price) ? cut(listPrice, price) : 'full price'}</Text>
            </div>
          </div>
        ))}
      </div>
      {shown && (
        <div className="day-why" data-chosen={chosen !== undefined} key={shown.row.proposal_id} aria-live="polite">
          <FoodTile sku={shown.row.sku} size={72} />
          <VStack gap={2}>
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Text weight="semibold">{productName(shown.row.sku)} at {shown.row.sim_hour}:00</Text>
              <Agent agent={shown.row.agent} />
              <Text type="supporting" color="secondary">{shown.kind === 'kept' ? 'Price kept' : WHO[shown.by]}</Text>
            </HStack>
            <Why row={shown.row} />
            <WhyDetails row={shown.row} />
          </VStack>
        </div>
      )}
    </VStack>
  )
}
