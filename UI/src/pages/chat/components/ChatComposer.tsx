import { useState, type ChangeEvent, type KeyboardEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import SendIcon from '@mui/icons-material/Send'

type ChatComposerProps = {
  disabled: boolean
  onSend: (body: string) => void
  onTyping?: () => void
}

export function ChatComposer({ disabled, onSend, onTyping }: ChatComposerProps) {
  const [draft, setDraft] = useState('')

  function submitDraft() {
    if (disabled) {
      return
    }

    onSend(draft)
    setDraft('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitDraft()
    }
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDraft(event.target.value)

    if (event.target.value.trim().length > 0) {
      onTyping?.()
    }
  }

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault()
        submitDraft()
      }}
      sx={{
        display: 'flex',
        gap: 1,
        p: 2,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <TextField
        fullWidth
        size="small"
        placeholder={disabled ? 'Connect to start chatting' : 'Type a message'}
        value={draft}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        disabled={disabled}
      />
      <Button
        type="submit"
        variant="contained"
        endIcon={<SendIcon />}
        disabled={disabled || draft.trim().length === 0}
      >
        Send
      </Button>
    </Box>
  )
}
