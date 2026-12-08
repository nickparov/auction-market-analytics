import Box from '@mui/material/Box'
import { getMessageRowAlignment } from '../utils/getMessageRowAlignment'
import { getMessageRenderer } from '../messageRenderers/Registry'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'

type ChatMessageItemProps = {
  message: UIChatMessage
  currentUserId: string
}

export function ChatMessageItem({
  message,
  currentUserId,
}: ChatMessageItemProps) {
  const renderMessage = getMessageRenderer(message.kind)
  const rowAlignment = getMessageRowAlignment(message, currentUserId)

  return (
    <Box
      sx={{
        display: 'flex',
        width: '100%',
        justifyContent: rowAlignment,
      }}
    >
      {renderMessage(message, { currentUserId })}
    </Box>
  )
}
