import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Fade from '@mui/material/Fade'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import CloudOffIcon from '@mui/icons-material/CloudOff'
import { useSocket } from './SocketContext'
import { useTimeoutElapsed } from '../hooks/useTimeoutElapsed'

const FADE_IN_DELAY = '300ms'
const NO_DELAY = '0ms'
const RECONNECT_SPINNER_TIMEOUT_MS = 20_000
const BACKDROP_OPACITY = 0.35
const BACKDROP_BLEED_SPACING = 1.5
const BACKDROP_RADIUS = 2
const SPINNER_SIZE = 28
const ICON_SIZE = 48

type SocketConnectionOverlayProps = {
  children: ReactNode
}

/**
 * Dims and locks its children while the socket is disconnected.
 * The fade-in is delayed so the brief pre-connect moment on page load does not flash the overlay.
 */
export function SocketConnectionOverlay({ children }: SocketConnectionOverlayProps) {
  const { isConnected, isReconnecting } = useSocket()
  const hasReconnectTimedOut = useTimeoutElapsed(isReconnecting, RECONNECT_SPINNER_TIMEOUT_MS)
  const showReconnectSpinner = isReconnecting && !hasReconnectTimedOut

  return (
    <Box sx={{ position: 'relative' }}>
      <Box aria-busy={!isConnected} inert={!isConnected}>
        {children}
      </Box>

      <Fade
        in={!isConnected}
        unmountOnExit
        style={{ transitionDelay: isConnected ? NO_DELAY : FADE_IN_DELAY }}
      >
        <Box
          role="status"
          aria-live="polite"
          sx={{
            position: 'absolute',
            inset: (theme) => theme.spacing(-BACKDROP_BLEED_SPACING),
            zIndex: 1,
            borderRadius: BACKDROP_RADIUS,
            bgcolor: (theme) => alpha(theme.palette.grey[500], BACKDROP_OPACITY),
            backdropFilter: 'blur(2px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
          }}
        >
          <CloudOffIcon sx={{ fontSize: ICON_SIZE, color: 'text.secondary' }} />
          {showReconnectSpinner && <CircularProgress size={SPINNER_SIZE} />}
          <Typography variant="subtitle1" color="text.secondary">
            {getOverlayLabel(showReconnectSpinner)}
          </Typography>
        </Box>
      </Fade>
    </Box>
  )
}

function getOverlayLabel(isShowingReconnectSpinner: boolean): string {
  return isShowingReconnectSpinner
    ? 'Reconnecting...'
    : 'Network error. Unable to reach the server.'
}
