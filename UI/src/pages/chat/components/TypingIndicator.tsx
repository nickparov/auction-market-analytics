import Box from '@mui/material/Box'
import { keyframes } from '@mui/material/styles'

type TypingIndicatorProps = {
  isTyping: boolean
}

const pulse = keyframes`
  0%, 100% {
    transform: scale(0.85);
  }
  50% {
    transform: scale(1.35);
  }
`

type TypingDotProps = {
  delayMs: number
}

function TypingDot({ delayMs }: TypingDotProps) {
  return (
    <Box
      sx={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        backgroundColor: 'primary.main',
        animation: `${pulse} 1s ease-in-out infinite`,
        animationDelay: `${delayMs}ms`,
      }}
    />
  )
}

const ThreeDotsAnimation = () => {
  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      <TypingDot delayMs={100} />
      <TypingDot delayMs={300} />
      <TypingDot delayMs={500} />
    </Box>
  )
}

export function TypingIndicator({
  isTyping,
}: TypingIndicatorProps) {
  if (!isTyping) {
    return null
  }

  return (
    <Box
      sx={{
        display: 'flex',
        paddingTop: 1,
        marginLeft: 1.5,
        justifyContent: 'flex-start',
      }}
    >
      <ThreeDotsAnimation />
    </Box>
  )
}
