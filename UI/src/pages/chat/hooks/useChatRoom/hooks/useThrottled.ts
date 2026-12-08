import { useCallback, useEffect, useRef } from 'react'

export function useThrottled(callback: () => void, delay: number) {
  const callbackRef = useRef(callback)
  const lastCalledAtRef = useRef(0)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  return useCallback(() => {
    const now = Date.now()
    if (now - lastCalledAtRef.current < delay) {
      return
    }

    lastCalledAtRef.current = now
    callbackRef.current()
  }, [delay])
}
