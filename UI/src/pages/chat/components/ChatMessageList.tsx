import Box from '@mui/material/Box'
import { ChatMessageItem } from './ChatMessageItem'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'
import { TypingIndicator } from './TypingIndicator'
import { useEffect, useRef } from 'react'

type ChatMessageListProps = {
  messages: UIChatMessage[]
  currentUserId: string
  disabled: boolean
  isTyping: boolean
}

export function ChatMessageList({
  messages,
  currentUserId,
  disabled,
  isTyping,
}: ChatMessageListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // scroll to the bottom of the list when messages change
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  return (
    <Box
    ref={listRef}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        flex: 1,
        overflowY: 'auto',
        px: 2,
        py: 1.5,
        bgcolor: disabled ? 'grey.200' : 'grey.50',
        position: 'relative',
        maxHeight: '520px',
      }}
    >
      {messages.map((message) => (
        <ChatMessageItem
          key={message.id}
          message={message}
          currentUserId={currentUserId}
        />
      ))}
      <TypingIndicator isTyping={isTyping} />
    </Box>
  )
}
