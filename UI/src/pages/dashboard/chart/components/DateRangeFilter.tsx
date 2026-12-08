import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import type { Dayjs } from 'dayjs'

type DateRangeFilterProps = {
  from: Dayjs | null
  to: Dayjs | null
  onFromChange: (value: Dayjs | null) => void
  onToChange: (value: Dayjs | null) => void
  onAllDates: () => void
  allDatesActive: boolean
}

export function DateRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
  onAllDates,
  allDatesActive,
}: DateRangeFilterProps) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
        <DateTimePicker
          label="From"
          value={from}
          onChange={onFromChange}
          slotProps={{ textField: { fullWidth: true } }}
        />
        <DateTimePicker
          label="To"
          value={to}
          onChange={onToChange}
          slotProps={{ textField: { fullWidth: true } }}
        />
        <Button
          variant={allDatesActive ? 'contained' : 'outlined'}
          onClick={onAllDates}
          sx={{ whiteSpace: 'nowrap', minWidth: 72 }}
        >
          All
        </Button>
      </Stack>
    </LocalizationProvider>
  )
}
