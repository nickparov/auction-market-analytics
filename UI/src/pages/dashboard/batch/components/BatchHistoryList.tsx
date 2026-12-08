import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { ReactElement } from 'react'
import type { BatchRecord } from '../../../../domain/items/BatchRecord'

type BatchHistoryListProps = {
  batches: BatchRecord[]
  onDelete: (batchId: string) => void
}

function statusColor(status: BatchRecord['status']): 'default' | 'info' | 'success' | 'error' | 'warning' {
  switch (status) {
    case 'completed':
      return 'success'
    case 'failed':
      return 'error'
    case 'processing':
    case 'pending':
      return 'info'
    case 'deleting':
      return 'warning'
    default:
      return 'default'
  }
}

function statusIcon(status: BatchRecord['status']): ReactElement {
  switch (status) {
    case 'completed':
      return <CheckCircleOutlinedIcon fontSize="small" />
    case 'failed':
      return <ErrorOutlinedIcon fontSize="small" />
    default:
      return <HourglassEmptyIcon fontSize="small" />
  }
}

export function BatchHistoryList({ batches, onDelete }: BatchHistoryListProps) {
  if (batches.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ py: 4 }}>
        No batches yet. Upload a JSON file to get started.
      </Typography>
    )
  }

  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Created</TableCell>
          <TableCell>Status</TableCell>
          <TableCell align="right">Total</TableCell>
          <TableCell align="right">Processed</TableCell>
          <TableCell align="right">New</TableCell>
          <TableCell align="right">Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {batches.map((batch) => (
          <TableRow key={batch.id}>
            <TableCell>{new Date(batch.createdAt).toLocaleString()}</TableCell>
            <TableCell>
              <Stack spacing={0.5}>
                <Chip
                  size="small"
                  icon={statusIcon(batch.status)}
                  label={batch.status}
                  color={statusColor(batch.status)}
                />
                {batch.error ? (
                  <Typography variant="caption" color="error">
                    {batch.error}
                  </Typography>
                ) : null}
              </Stack>
            </TableCell>
            <TableCell align="right">{batch.totalItems}</TableCell>
            <TableCell align="right">{batch.processedItems}</TableCell>
            <TableCell align="right">{batch.newItems}</TableCell>
            <TableCell align="right">
              <Button
                size="small"
                color="error"
                startIcon={<DeleteOutlinedIcon />}
                disabled={
                  batch.status === 'pending' ||
                  batch.status === 'processing' ||
                  batch.status === 'deleting'
                }
                onClick={() => onDelete(batch.id)}
              >
                Delete
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
