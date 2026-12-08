import Pagination from '@mui/material/Pagination'
import Stack from '@mui/material/Stack'

type BatchHistoryPaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function BatchHistoryPagination({ page, totalPages, onPageChange }: BatchHistoryPaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <Stack sx={{ mt: 2, alignItems: 'center' }}>
      <Pagination
        count={totalPages}
        page={page}
        onChange={(_event, nextPage) => onPageChange(nextPage)}
        color="primary"
        showFirstButton
        showLastButton
      />
    </Stack>
  )
}
