import Box from '@mui/material/Box'
import { ChatComposer } from './ChatComposer'
import { ChatMessageList } from './ChatMessageList'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'

type ChatPanelProps = {
  isConnected: boolean
  currentUserId: string
  messages: UIChatMessage[]
  isTyping: boolean
  onSend: (body: string) => void
  onTyping?: () => void
}

export function ChatPanel({
  isConnected,
  currentUserId,
  messages,
  isTyping,
  onSend,
  onTyping,
}: ChatPanelProps) {
  const isDisabled = !isConnected

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 360,
      }}
    >
      <ChatMessageList
        messages={messages}
        currentUserId={currentUserId}
        disabled={isDisabled}
        isTyping={isTyping}
      />
      <ChatComposer
        disabled={isDisabled}
        onSend={onSend}
        onTyping={onTyping}
      />
    </Box>
  )
}
