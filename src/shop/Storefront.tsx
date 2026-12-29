import { Navigate, useLocation } from 'react-router-dom'
import { AuthGate } from '../AuthGate'
import { homeOf, useUser } from '../user'
import { BusinessPortal } from './BusinessPortal'
import { Shop } from './Shop'
import './shop.css'

/** Each kind of account has its own front door; anyone else is shown to theirs. */
function Doors() {
  const { role } = useUser()
  const { pathname } = useLocation()
  if (role === 'customer' && pathname.startsWith('/shop')) return <Shop />
  if (role === 'business' && pathname.startsWith('/business')) return <BusinessPortal />
  return <Navigate to={homeOf(role)} replace />
}

export default function Storefront() {
  return (
    <AuthGate>
      <Doors />
    </AuthGate>
  )
}
