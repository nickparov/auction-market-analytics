import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Fade from '@mui/material/Fade'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router-dom'
import { BatchHistoryList } from './components/BatchHistoryList'
import { BatchHistoryPagination } from './components/BatchHistoryPagination'
import { JsonFileUploader } from './components/JsonFileUploader'
import { useBatchHistory } from './hooks/useBatchHistory'

export function BatchPage() {
  const {
    page,
    setPage,
    batches,
    totalPages,
    loading,
    error,
    deleteBatch,
    refreshAfterUpload,
  } = useBatchHistory()

  return (
    <Fade in timeout={400}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CloudUploadIcon color="primary" />
            <Typography variant="h4" component="h1">
              Batch management
            </Typography>
          </Stack>
          <Button
            component={RouterLink}
            to="/dashboard"
            variant="outlined"
            startIcon={<ArrowBackIcon />}
          >
            Back to chart
          </Button>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Upload auction dump JSON files to refresh the catalog and price observations.
        </Typography>

        <JsonFileUploader onUploaded={() => void refreshAfterUpload()} />

        {loading ? <LinearProgress sx={{ my: 2 }} /> : <Box sx={{ my: 2 }} />}
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}

        <BatchHistoryList batches={batches} onDelete={(batchId) => void deleteBatch(batchId)} />
        <BatchHistoryPagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </Container>
    </Fade>
  )
}
