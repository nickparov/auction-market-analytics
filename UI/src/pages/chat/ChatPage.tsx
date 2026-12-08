import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { Link } from 'react-router-dom'
import { GlobalChatRoom } from './rooms/GlobalChatRoom'
import { AiHelperChatRoom } from './rooms/AiHelperChatRoom'
import { SocketConnectionOverlay } from '../../shared/socket/components/SocketConnectionOverlay'

export function ChatPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        py: 4,
      }}
    >
      <Container maxWidth="md">
        <Button
          component={Link}
          to="/"
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2 }}
        >
          Home
        </Button>
        <SocketConnectionOverlay>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <GlobalChatRoom />
            <AiHelperChatRoom />
          </Box>
        </SocketConnectionOverlay>
      </Container>
    </Box>
  )
}
