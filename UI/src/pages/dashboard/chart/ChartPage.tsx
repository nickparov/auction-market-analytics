import CasinoIcon from '@mui/icons-material/Casino'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Fade from '@mui/material/Fade'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import dayjs from 'dayjs'
import { Link as RouterLink } from 'react-router-dom'
import { AuctionChart } from './components/AuctionChart'
import { DateRangeFilter } from './components/DateRangeFilter'
import { ItemSearch } from './components/ItemSearch'
import { MarketIntelligencePanel } from './components/MarketIntelligencePanel'
import { YAxisSelector } from './components/YAxisSelector'
import { useAuctionChartData } from './hooks/useAuctionChartData'
import { useMarketAnalytics } from './hooks/useMarketAnalytics'

export function ChartPage() {
  const {
    selectedItem,
    selectItem,
    loadRandomItem,
    randomLoading,
    isWelcomeSample,
    emptyCatalogHint,
    yField,
    setYField,
    from,
    to,
    setFromDate,
    setToDate,
    allDates,
    enableAllDates,
    observations,
    loading,
    error,
    progressLabel,
  } = useAuctionChartData()

  const analytics = useMarketAnalytics({
    selectedItem,
    from,
    to,
    allDates,
  })

  return (
    <Fade in timeout={400}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack direction="row" sx={{ mb: 3, justifyContent: 'space-between', alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ShowChartIcon color="primary" />
            <Typography variant="h4" component="h1">
              Dashboard
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<CasinoIcon />}
              onClick={() => void loadRandomItem()}
              disabled={randomLoading}
            >
              Random
            </Button>
            <Button
              component={RouterLink}
              to="/dashboard/batch"
              variant="outlined"
              startIcon={<UploadFileIcon />}
            >
              Batch management
            </Button>
          </Stack>
        </Stack>

        <Stack spacing={2} sx={{ mb: 3 }}>
          <ItemSearch selected={selectedItem} onSelect={selectItem} />
          {isWelcomeSample && selectedItem ? (
            <Typography variant="body2" color="text.secondary">
              Sample item — search to explore another.
            </Typography>
          ) : null}
          {emptyCatalogHint && !selectedItem ? (
            <Typography variant="body2" color="text.secondary">
              No catalog items yet. Upload an auction dump from Batch management, then search here.
            </Typography>
          ) : null}
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <Box sx={{ flex: 1 }}>
              <YAxisSelector value={yField} onChange={setYField} />
            </Box>
            <Box sx={{ flex: 2 }}>
              <DateRangeFilter
                from={from}
                to={to}
                onFromChange={setFromDate}
                onToChange={setToDate}
                onAllDates={enableAllDates}
                allDatesActive={allDates}
              />
            </Box>
          </Stack>
        </Stack>

        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}
        {loading || randomLoading ? <LinearProgress sx={{ mb: 2 }} /> : null}
        {progressLabel ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {progressLabel}
          </Typography>
        ) : null}

        <AuctionChart
          observations={observations}
          yField={yField}
          loading={loading || randomLoading}
          hasSelectedItem={Boolean(selectedItem)}
          onRangeSelect={(fromMs, toMs) => {
            setFromDate(dayjs(fromMs))
            setToDate(dayjs(toMs))
          }}
        />

        <MarketIntelligencePanel
          report={analytics.report}
          loading={analytics.loading}
          running={analytics.running}
          error={analytics.error}
          canRun={analytics.canRun}
          onRun={() => void analytics.runAnalytics()}
          itemName={selectedItem?.name}
        />
      </Container>
    </Fade>
  )
}
