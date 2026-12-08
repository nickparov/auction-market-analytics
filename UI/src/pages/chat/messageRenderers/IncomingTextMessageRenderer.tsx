import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { MessageRenderContext } from './types/MessageRenderContext'
import type { MessageRenderer } from './types/MessageRenderer'
import type { UIChatMessage } from '../../../domain/chat/UIChatMessage'

export const renderIncomingTextMessage: MessageRenderer = (
  message: UIChatMessage,
  _context?: MessageRenderContext,
) => {
  return (
    <Box
      sx={{
        maxWidth: '80%',
        px: 1.5,
        py: 1,
        bgcolor: 'grey.300',
        color: 'text.primary',
        borderRadius: 2,
      }}
    >
      <Typography variant="caption" sx={{ display: 'block', opacity: 0.85 }}>
        {message.authorName}
      </Typography>
      <Typography variant="body2">{message.body}</Typography>
    </Box>
  )
}