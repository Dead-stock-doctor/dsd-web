import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'
import { noteNavigation } from './motion'

/** Moves between pages without a reload, with a sliding transition where the browser supports it. */
export function RouterLink({ href = '', onClick, ...props }: ComponentProps<'a'>) {
  return (
    <Link
      to={href}
      viewTransition
      onClick={(event) => {
        onClick?.(event)
        const isSameTab = !event.metaKey && !event.ctrlKey && !event.shiftKey
        if (isSameTab && !event.defaultPrevented) noteNavigation(href.split(/[?#]/)[0])
      }}
      {...props}
    />
  )
}
