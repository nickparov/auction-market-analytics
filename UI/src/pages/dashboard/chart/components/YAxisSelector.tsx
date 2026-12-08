import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import { NUMERIC_AUCTION_FIELDS, type NumericAuctionField } from '../../../../domain/items/numericAuctionFields'

type YAxisSelectorProps = {
  value: NumericAuctionField
  onChange: (value: NumericAuctionField) => void
}

export function YAxisSelector({ value, onChange }: YAxisSelectorProps) {
  return (
    <FormControl fullWidth>
      <InputLabel id="y-axis-label">Y axis</InputLabel>
      <Select
        labelId="y-axis-label"
        label="Y axis"
        value={value}
        onChange={(event) => onChange(event.target.value as NumericAuctionField)}
      >
        {NUMERIC_AUCTION_FIELDS.map((field) => (
          <MenuItem key={field} value={field}>
            {field}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}
