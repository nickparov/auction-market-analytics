import { useEffect, useState } from 'react'

/**
 * Becomes true once `isActive` has stayed true for `timeoutMs`; resets as soon as `isActive` turns false.
 */
export function useTimeoutElapsed(isActive: boolean, timeoutMs: number): boolean {
  const [hasElapsed, setHasElapsed] = useState(false)

  useEffect(() => {
    if (!isActive) return

    const timeoutId = setTimeout(() => setHasElapsed(true), timeoutMs)

    return () => {
      clearTimeout(timeoutId)
      setHasElapsed(false)
    }
  }, [isActive, timeoutMs])

  return hasElapsed
}
