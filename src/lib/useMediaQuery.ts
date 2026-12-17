import { useSyncExternalStore } from 'react'

/** Subscribe to a CSS media query. useSyncExternalStore keeps it correct without effects. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Phones and small tablets: the Design step switches to a single column with bottom sheets. */
export const useIsCompact = () => useMediaQuery('(max-width: 767px)')
