import { Coffee, Heart, Package, Tag, type LucideIcon } from 'lucide-react'
import { agentName } from './format'

const ICONS: Record<string, LucideIcon> = { shelf_price: Tag, bundle: Package, loyalty: Heart, b2b: Coffee }

/** Who made a proposal. The colour belongs to the agent on every page; the name is always there too. */
export function Agent({ agent }: { agent: string }) {
  const Icon = ICONS[agent] ?? Tag
  return (
    <span className="agent" data-agent={agent}>
      <Icon size={15} aria-hidden /> {agentName(agent)}
    </span>
  )
}
