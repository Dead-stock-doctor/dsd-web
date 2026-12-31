import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Table, pixel } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { rupees, wholeRupees } from '../format'
import { b2bResult as result, comparison, type B2bDay as Day } from './b2bResult'

const totalColumns = [
  { key: 'label', header: `Days 1 to ${result.days}`, width: pixel(220) },
  { key: 'without', header: 'Without businesses', width: pixel(170) },
  { key: 'with', header: 'With businesses', width: pixel(170) },
  { key: 'change', header: 'Change', width: pixel(130) },
]

const dayColumns = [
  { key: 'sim_day', header: 'Day', width: pixel(70) },
  { key: 'offers', header: 'Offers', width: pixel(80) },
  { key: 'bought', header: 'Bought', width: pixel(80) },
  { key: 'ordered', header: 'Ordered', width: pixel(110), renderCell: (row: Day) => rupees(row.ordered) },
  { key: 'wasted_without', header: 'Wasted without', width: pixel(140), renderCell: (row: Day) => `${row.wasted_without} units` },
  { key: 'wasted_with', header: 'Wasted with', width: pixel(130), renderCell: (row: Day) => `${row.wasted_with} units` },
]

/** What the B2B agent's offers changed in a recorded simulated run: the same days twice, without and with businesses. */
export function B2bExperiment() {
  const { offers } = result
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>What the B2B agent's offers changed</Heading>
          <Text color="secondary">
            {`The same ${result.days} days (seed ${result.seed}, learning on) were run twice from an empty store: once without businesses, once with three simulated businesses (a café, a hotel and a grocer) answering the agent's offers each night. The agent made ${offers.offers} offers; ${offers.taken + offers.bargained} were bought (${offers.bargained} after bargaining), ${offers.ignored} ignored and ${offers.no_deal} ended without a deal, for ${wholeRupees(offers.recovered)} of food.`}
          </Text>
        </VStack>
        <Table data={comparison(result.without, result.with)} columns={totalColumns} idKey="label" density="compact" />
        <Table data={result.daily} columns={dayColumns} idKey="sim_day" density="compact" />
        <Text type="supporting" color="secondary">
          One run each, from a recorded simulation. The businesses answer by fixed rules we wrote (D73), and learning and the agent&apos;s model vary from run to run, so read this as what happened in this simulation, not a guarantee.
        </Text>
      </VStack>
    </Card>
  )
}
