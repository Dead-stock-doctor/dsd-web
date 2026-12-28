import { useEffect } from 'react'

const SITE = document.title

/** Names the browser tab after the page that is open. */
export function useTitle(page: string) {
  useEffect(() => {
    document.title = `${page} – RotBusters.ai`
    return () => {
      document.title = SITE
    }
  }, [page])
}
