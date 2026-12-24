import {
  Beef, Carrot, Coffee, Croissant, Fish, Milk, Sandwich, Store, Warehouse, type LucideIcon,
} from 'lucide-react'

/**
 * The scrolling strip. These are the kinds of store the product is for, not customers.
 * When there are real clients who agree to be named, list them here instead.
 */
export const CLIENTS: { name: string; icon: LucideIcon }[] = [
  { name: 'Supermarkets', icon: Store },
  { name: 'Bakeries', icon: Croissant },
  { name: 'Greengrocers', icon: Carrot },
  { name: 'Dairy shops', icon: Milk },
  { name: 'Butchers', icon: Beef },
  { name: 'Fishmongers', icon: Fish },
  { name: 'Cafés', icon: Coffee },
  { name: 'Delis', icon: Sandwich },
  { name: 'Dark stores', icon: Warehouse },
]
