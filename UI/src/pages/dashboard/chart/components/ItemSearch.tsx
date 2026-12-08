import SearchIcon from '@mui/icons-material/Search'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Fade from '@mui/material/Fade'
import InputAdornment from '@mui/material/InputAdornment'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import { useEffect, useRef, useState } from 'react'
import { useItemsRepository } from '../../../../application/items/ItemsRepositoryProvider'
import type { CatalogItem } from '../../../../domain/items/CatalogItem'

const MIN_QUERY_LENGTH = 2
const SEARCH_DEBOUNCE_MS = 300

type ItemSearchProps = {
  onSelect: (item: CatalogItem | null) => void
  selected: CatalogItem | null
}

// Typeahead catalog pick for the chart: search by name, choose a row or leave none selected.
export function ItemSearch({ onSelect, selected }: ItemSearchProps) {
  const itemsRepository = useItemsRepository()
  const [query, setQuery] = useState(selected?.name ?? '')
  const [options, setOptions] = useState<CatalogItem[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const requestIdRef = useRef(0)

  // Keep the field in sync when a welcome sample (or external select) sets the item.
  useEffect(() => {
    if (selected) {
      setQuery(selected.name)
      setOpen(false)
      setOptions([])
    }
  }, [selected])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH || (selected && trimmed === selected.name.trim())) {
      setOptions([])
      setOpen(false)
      setLoading(false)
      return
    }

    const requestId = ++requestIdRef.current
    const handle = window.setTimeout(() => {
      setLoading(true)
      void itemsRepository
        .searchItems(trimmed)
        .then((items) => {
          if (requestId !== requestIdRef.current) {
            return
          }
          setOptions(items)
          setOpen(items.length > 0)
        })
        .catch(() => {
          if (requestId !== requestIdRef.current) {
            return
          }
          setOptions([])
          setOpen(false)
        })
        .finally(() => {
          if (requestId === requestIdRef.current) {
            setLoading(false)
          }
        })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(handle)
  }, [query, itemsRepository])

  function handleQueryChange(value: string) {
    setQuery(value)
    if (selected) {
      onSelect(null)
    }
  }

  function handlePick(item: CatalogItem) {
    onSelect(item)
    setQuery(item.name)
    setOpen(false)
  }

  return (
    <Box sx={{ position: 'relative' }}>
      <TextField
        fullWidth
        label="Search item"
        placeholder={`Type at least ${MIN_QUERY_LENGTH} characters`}
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={() => {
          if (options.length > 0) {
            setOpen(true)
          }
        }}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 150)
        }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            endAdornment: loading ? (
              <InputAdornment position="end">
                <CircularProgress color="inherit" size={18} />
              </InputAdornment>
            ) : undefined,
          },
        }}
      />

      <Fade in={open && options.length > 0}>
        <Paper
          elevation={3}
          sx={{
            position: 'absolute',
            zIndex: 10,
            left: 0,
            right: 0,
            mt: 0.5,
            maxHeight: 280,
            overflow: 'auto',
            visibility: open && options.length > 0 ? 'visible' : 'hidden',
          }}
        >
          <List dense disablePadding>
            {options.map((item) => (
              <ListItemButton
                key={item.id}
                selected={selected?.id === item.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handlePick(item)}
              >
                <ListItemText primary={item.name} />
              </ListItemButton>
            ))}
          </List>
        </Paper>
      </Fade>
    </Box>
  )
}
