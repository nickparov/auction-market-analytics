import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useItemsRepository } from '../../../../application/items/ItemsRepositoryProvider'

type JsonFileUploaderProps = {
  onUploaded: () => void
}

export function JsonFileUploader({ onUploaded }: JsonFileUploaderProps) {
  const itemsRepository = useItemsRepository()
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.json')) {
      setError('Only .json files are accepted')
      return
    }

    setError(null)
    setProgress(0)
    try {
      await itemsRepository.uploadBatch(file, setProgress)
      onUploaded()
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed')
    } finally {
      setProgress(null)
    }
  }

  return (
    <Box>
      <Button variant="contained" component="label" disabled={progress !== null}>
        Upload JSON batch
        <input hidden type="file" accept=".json,application/json" onChange={handleFileChange} />
      </Button>
      {progress !== null ? (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Uploading… {progress}%
          </Typography>
          <LinearProgress variant="determinate" value={progress} />
        </Box>
      ) : null}
      {error ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      ) : null}
    </Box>
  )
}
