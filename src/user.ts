import { createContext, useContext } from 'react'
import type { Role, User } from './api'

export const UserContext = createContext<User | null>(null)

export function useUser(): User {
  const user = useContext(UserContext)
  if (!user) throw new Error('useUser needs AuthGate above it')
  return user
}

/** The first page of each kind of account. */
export const homeOf = (role: Role) => (role === 'customer' ? '/shop' : role === 'business' ? '/business' : '/today')
