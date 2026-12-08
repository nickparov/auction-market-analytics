import { useEffect, useRef } from 'react'

export function useTypingExpiry(
  messageCount: number,
  isTyping: boolean,
  setIsTyping: (nextTyping: boolean) => void,
) {
  const prevMessagesLength = useRef(messageCount)

  useEffect(() => {
    let tmId: ReturnType<typeof setTimeout> | null = null
    if (isTyping) {
      tmId = setTimeout(() => {
        setIsTyping(false)
      }, 2000)
    }

    if (messageCount > prevMessagesLength.current) {
      setIsTyping(false)
      if (tmId) {
        clearTimeout(tmId)
      }
      return
    }

    return () => {
      if (tmId) {
        clearTimeout(tmId)
      }
    }
  }, [isTyping, messageCount, setIsTyping])

  useEffect(() => {
    prevMessagesLength.current = messageCount
  }, [messageCount])
}
