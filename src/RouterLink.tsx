import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'

/** Lets Astryx links and nav items navigate without reloading the page. */
export function RouterLink({ href = '', ...props }: ComponentProps<'a'>) {
  return <Link to={href} {...props} />
}
