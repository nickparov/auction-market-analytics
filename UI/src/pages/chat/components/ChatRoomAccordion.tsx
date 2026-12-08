import type { ReactNode, MouseEvent } from 'react'
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'

type ChatRoomAccordionProps = {
  title: string
  icon: ReactNode
  isConnected: boolean
  onConnect: () => void
  onDisconnect: () => void
  children: ReactNode
}

export function ChatRoomAccordion({
  title,
  icon,
  isConnected,
  onConnect,
  onDisconnect,
  children,
}: ChatRoomAccordionProps) {
  function handleConnectClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onConnect()
  }

  function handleLeaveClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onDisconnect()
  }

  return (
    <Accordion
      expanded={isConnected}
      disableGutters
      onChange={() => {}}
      sx={{
        border: 1,
        borderColor: 'divider',
        '&:before': { display: 'none' },
      }}
    >
      <AccordionSummary
        component="div"
        expandIcon={null}
        sx={{
          cursor: 'default',
          '& .MuiAccordionSummary-content': {
            alignItems: 'center',
            my: 1,
          },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flex: 1,
            minWidth: 0,
          }}
        >
          {icon}
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
        </Box>
        {isConnected ? (
          <Button variant="outlined" color="inherit" onClick={handleLeaveClick}>
            Leave
          </Button>
        ) : (
          <Button variant="contained" onClick={handleConnectClick}>
            Connect
          </Button>
        )}
      </AccordionSummary>
      <AccordionDetails sx={{ p: 0, borderTop: 1, borderColor: 'divider' }}>
        {children}
      </AccordionDetails>
    </Accordion>
  )
}
