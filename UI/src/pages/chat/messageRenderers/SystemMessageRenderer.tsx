import Typography from '@mui/material/Typography'
import type { MessageRenderContext } from './types/MessageRenderContext'
import type { MessageRenderer } from './types/MessageRenderer'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'

export const renderSystemMessage: MessageRenderer = (
  message: UIChatMessage,
  _context: MessageRenderContext,
) => {
  return (
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{ alignSelf: 'center', fontStyle: 'italic' }}
    >
      {message.body}
    </Typography>
  )
}
