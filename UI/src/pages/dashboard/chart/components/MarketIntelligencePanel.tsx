import type { ReactNode } from 'react'
import AssessmentIcon from '@mui/icons-material/Assessment'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import TimelineIcon from '@mui/icons-material/Timeline'
import TrendingDownIcon from '@mui/icons-material/TrendingDown'
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import HelpOutlineIcon from '@mui/icons-material/HelpOutlineOutlined'
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined'
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import type { AnalyticsReport, MarketAnalyticsResult } from '../../../../domain/items/AnalyticsReport'
import { formatAuctionCurrency } from '../../../../domain/items/auctionCurrency'

const GOLD = '#b8860b'

function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—'
  }
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(1)}%`
}

function formatCopper(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—'
  }
  return formatAuctionCurrency(value)
}

function MetricHint(props: { label: string; hint: string }) {
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 0.2 }}>
        {props.label}
      </Typography>
      <Tooltip title={props.hint} arrow enterTouchDelay={0}>
        <IconButton size="small" aria-label={`About ${props.label}`} sx={{ p: 0.25 }}>
          <InfoOutlinedIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Tooltip>
    </Stack>
  )
}

function MetricValue(props: {
  label: string
  hint: string
  value: ReactNode
  emphasize?: boolean
}) {
  return (
    <Box>
      <MetricHint label={props.label} hint={props.hint} />
      <Typography
        variant={props.emphasize ? 'h4' : 'h6'}
        sx={{
          mt: 0.25,
          fontWeight: 500,
          color: props.emphasize ? GOLD : 'text.primary',
          letterSpacing: props.emphasize ? '-0.02em' : undefined,
        }}
      >
        {props.value}
      </Typography>
    </Box>
  )
}

function AnalyticsCard(props: {
  step: string
  title: string
  question: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start', mb: 1.5 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.5,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            flexShrink: 0,
          }}
        >
          {props.icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">
            {props.step}
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.25 }}>
            {props.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {props.question}
          </Typography>
        </Box>
      </Stack>
      <Divider sx={{ mb: 2 }} />
      <Box sx={{ flex: 1 }}>{props.children}</Box>
    </Paper>
  )
}

function DirectionChip(props: { direction: MarketAnalyticsResult['outlook']['direction'] }) {
  const map = {
    rising: {
      label: 'Likely rising',
      icon: <TrendingUpIcon />,
      color: 'default' as const,
    },
    falling: {
      label: 'Likely falling',
      icon: <TrendingDownIcon />,
      color: 'default' as const,
    },
    stable: {
      label: 'Likely stable',
      icon: <TrendingFlatIcon />,
      color: 'default' as const,
    },
    uncertain: {
      label: 'Uncertain',
      icon: <HelpOutlineIcon />,
      color: 'default' as const,
    },
  }
  const config = map[props.direction]
  return (
    <Chip
      icon={config.icon}
      label={config.label}
      color={config.color}
      variant="outlined"
      sx={{ fontWeight: 500, alignSelf: 'flex-start' }}
    />
  )
}

function EmptyState(props: { canRun: boolean; onRun: () => void }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 3, md: 4 },
        textAlign: 'center',
        bgcolor: 'grey.50',
        borderStyle: 'dashed',
      }}
    >
      <AssessmentIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
      <Typography variant="h6" sx={{ mb: 1 }}>
        No market report for this selection yet
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ maxWidth: 480, mx: 'auto', mb: 2.5 }}
      >
        Analytics turn the auction listings in your selected date range into plain-language
        answers: typical price, outlook, supply, and possible flip opportunities. Nothing is
        invented — if data is thin, the report says so.
      </Typography>
      <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
        <Button
          variant="contained"
          startIcon={<PlayArrowIcon />}
          onClick={props.onRun}
          disabled={!props.canRun}
        >
          Run market analytics
        </Button>
        {!props.canRun ? (
          <Typography variant="caption" color="text.secondary">
            Select a catalog item and a date range first.
          </Typography>
        ) : null}
      </Stack>
    </Paper>
  )
}

function ReportMeta(props: { report: AnalyticsReport; result: MarketAnalyticsResult }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      useFlexGap
      sx={{ flexWrap: 'wrap', mb: 2 }}
    >
      <Chip
        size="small"
        variant="outlined"
        label={`${props.result.dataQuality.observationCount} observations used`}
      />
      <Tooltip title="Asking prices from listings — not confirmed sale prices.">
        <Chip size="small" variant="outlined" label="Asking prices only" />
      </Tooltip>
      {!props.result.dataQuality.snapshotAvailable ? (
        <Tooltip title="Supply and deals are based on listings in the selected period, not a live AH snapshot.">
          <Chip size="small" variant="outlined" label="Historical period view" />
        </Tooltip>
      ) : null}
      {props.report.computedAt ? (
        <Chip
          size="small"
          variant="outlined"
          label={`Generated ${new Date(props.report.computedAt).toLocaleString()}`}
        />
      ) : null}
    </Stack>
  )
}

export function MarketIntelligencePanel(props: {
  report: AnalyticsReport | null
  loading: boolean
  running: boolean
  error: string | null
  canRun: boolean
  onRun: () => void
  itemName?: string | null
}) {
  const result = props.report?.status === 'completed' ? props.report.result : undefined
  const inFlight =
    props.report?.status === 'pending' || props.report?.status === 'processing' || props.running

  return (
    <Box
      sx={{
        mt: 4,
        pt: 3,
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        sx={{ mb: 2, justifyContent: 'space-between', alignItems: { md: 'flex-start' } }}
      >
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
            <AssessmentIcon color="primary" />
            <Typography variant="h5" component="h2">
              Market intelligence
            </Typography>
            <Tooltip
              title="Uses listings already stored for this item and date range. Results are estimates from asking prices, not guaranteed profits or sale prices."
              arrow
            >
              <IconButton size="small" aria-label="About market intelligence">
                <InfoOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
            {props.itemName
              ? `Plain-language market readout for ${props.itemName} in the selected period.`
              : 'Plain-language answers for price, outlook, supply, and flip potential.'}
          </Typography>
        </Box>
        {result ? (
          <Button
            variant="contained"
            startIcon={inFlight ? undefined : <PlayArrowIcon />}
            onClick={props.onRun}
            disabled={!props.canRun || inFlight}
            sx={{ flexShrink: 0 }}
          >
            {inFlight ? 'Generating…' : 'Refresh analytics'}
          </Button>
        ) : null}
      </Stack>

      {(props.loading || inFlight) && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: 'block' }}>
            {inFlight
              ? 'Computing medians, outlook signals, supply buckets, and opportunities…'
              : 'Checking for an existing report…'}
          </Typography>
        </Box>
      )}

      {props.error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {props.error}
        </Alert>
      ) : null}
      {props.report?.status === 'failed' ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {props.report.error ?? 'Analytics failed. Try running again.'}
        </Alert>
      ) : null}

      {!result && !props.loading && !inFlight ? (
        <EmptyState canRun={props.canRun} onRun={props.onRun} />
      ) : null}

      {result && props.report ? (
        <>
          <ReportMeta report={props.report} result={result} />
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 7 }}>
              <AnalyticsCard
                step="01"
                title="Market price"
                question="What is this item typically worth?"
                icon={<ShowChartIcon fontSize="small" />}
              >
                <Stack spacing={2}>
                  <MetricValue
                    emphasize
                    label="Typical asking price"
                    hint="Middle asking price (median) across valid buyout listings. Half are cheaper, half are more expensive. Not a confirmed sale price."
                    value={formatCopper(result.price.median)}
                  />
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                    {formatPct(result.price.changePct)} over the selected period
                    <Tooltip title="Price direction is not automatically good or bad — buyers and sellers care differently.">
                      <IconButton size="small" sx={{ ml: 0.5, p: 0.25 }} aria-label="About price change">
                        <InfoOutlinedIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </Tooltip>
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                    <MetricValue
                      label="Cheapest listing"
                      hint="Lowest per-item buyout in the period. You may still need to buy the full stack."
                      value={formatCopper(result.price.minimum)}
                    />
                    <MetricValue
                      label="Typical price range"
                      hint="Middle half of listing prices (25th–75th percentile)."
                      value={`${formatCopper(result.price.p25)} – ${formatCopper(result.price.p75)}`}
                    />
                  </Stack>
                  <Alert severity="info" icon={false} sx={{ bgcolor: 'grey.50' }}>
                    {result.price.interpretation}
                  </Alert>
                  <Accordion disableGutters elevation={0} sx={{ bgcolor: 'transparent' }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="body2">View underlying statistics</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Stack spacing={0.75}>
                        <Typography variant="body2" color="text.secondary">
                          Quantity-weighted average: {formatCopper(result.price.weightedAverage)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Price stability (return volatility):{' '}
                          {result.price.volatility === null
                            ? '—'
                            : result.price.volatility.toFixed(3)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          History buckets: {result.price.history.length}
                        </Typography>
                      </Stack>
                    </AccordionDetails>
                  </Accordion>
                </Stack>
              </AnalyticsCard>
            </Grid>

            <Grid size={{ xs: 12, lg: 5 }}>
              <AnalyticsCard
                step="02"
                title="Price outlook"
                question="Where is the price going?"
                icon={<TimelineIcon fontSize="small" />}
              >
                <Stack spacing={2}>
                  <DirectionChip direction={result.outlook.direction} />
                  <Typography variant="body2" color="text.secondary">
                    This is a <strong>market signal</strong> from recent asking-price trends — not a
                    calibrated forecast or guarantee.
                  </Typography>
                  <MetricHint
                    label="Forecast reliability"
                    hint="How much historical coverage supports this signal. Insufficient means too little data."
                  />
                  <Chip
                    size="small"
                    label={`${result.outlook.reliability} · ${result.outlook.method}`}
                    sx={{ alignSelf: 'flex-start', textTransform: 'capitalize' }}
                  />
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Why this outlook?
                    </Typography>
                    <Stack spacing={1}>
                      {result.outlook.reasons.map((reason) => (
                        <Stack key={reason} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                          <Box
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              bgcolor: 'primary.main',
                              mt: 0.9,
                              flexShrink: 0,
                            }}
                          />
                          <Typography variant="body2">{reason}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </Box>
                  {result.outlook.expectedRange ? (
                    <MetricValue
                      label="Recent typical band"
                      hint="Recent 25th–75th percentile asking prices used as a simple expected band while no validated model is deployed."
                      value={`${formatCopper(result.outlook.expectedRange.low)} – ${formatCopper(result.outlook.expectedRange.high)}`}
                    />
                  ) : null}
                </Stack>
              </AnalyticsCard>
            </Grid>

            <Grid size={{ xs: 12, lg: 7 }}>
              <AnalyticsCard
                step="03"
                title="Market supply"
                question="How much competition is there?"
                icon={<Inventory2OutlinedIcon fontSize="small" />}
              >
                <Stack spacing={2}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                    <MetricValue
                      label="Available items"
                      hint="Sum of stack sizes (Count) across listings with buyouts in this period."
                      value={result.supply.availableQuantity ?? '—'}
                    />
                    <MetricValue
                      label="Active auctions"
                      hint="Number of distinct listings observed in the period."
                      value={result.supply.activeAuctions ?? '—'}
                    />
                  </Stack>
                  <MetricHint
                    label="Market condition"
                    hint="Compared with historical supply when enough snapshots exist. Unknown means comparable history is missing."
                  />
                  <Chip
                    size="small"
                    label={result.supply.condition}
                    sx={{ alignSelf: 'flex-start', textTransform: 'capitalize' }}
                  />
                  <Alert severity="info" icon={false} sx={{ bgcolor: 'grey.50' }}>
                    {result.supply.interpretation}
                  </Alert>
                  {result.supply.priceBuckets.length > 0 ? (
                    <Accordion disableGutters elevation={0} sx={{ bgcolor: 'transparent' }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography variant="body2">
                          Inventory by price band ({result.supply.priceBuckets.length} bands)
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Stack spacing={1}>
                          {result.supply.priceBuckets.map((bucket) => (
                            <Stack
                              key={`${bucket.minPrice}-${bucket.maxPrice}`}
                              direction="row"
                              sx={{ justifyContent: 'space-between', gap: 2 }}
                            >
                              <Typography variant="body2" color="text.secondary">
                                {formatCopper(bucket.minPrice)} – {formatCopper(bucket.maxPrice)}
                              </Typography>
                              <Typography variant="body2">
                                {bucket.quantity} items · {bucket.listingCount} listings
                              </Typography>
                            </Stack>
                          ))}
                        </Stack>
                      </AccordionDetails>
                    </Accordion>
                  ) : null}
                </Stack>
              </AnalyticsCard>
            </Grid>

            <Grid size={{ xs: 12, lg: 5 }}>
              <AnalyticsCard
                step="04"
                title="Trading opportunities"
                question="Can I potentially make gold?"
                icon={<SavingsOutlinedIcon fontSize="small" />}
              >
                <Stack spacing={2}>
                  <Typography variant="body2" color="text.secondary">
                    Listings priced below the typical asking price, after an illustrative auction
                    house fee. Profits are hypothetical.
                  </Typography>
                  {result.opportunities.length === 0 ? (
                    <Alert severity="info" icon={false} sx={{ bgcolor: 'grey.50' }}>
                      No listings meet the current discount and return criteria for this period.
                    </Alert>
                  ) : (
                    <Stack spacing={1.25}>
                      {result.opportunities.slice(0, 5).map((opportunity, index) => (
                        <Paper
                          key={opportunity.listingId}
                          variant="outlined"
                          sx={{ p: 1.5, bgcolor: index === 0 ? 'grey.50' : 'background.paper' }}
                        >
                          <Stack
                            direction="row"
                            sx={{ justifyContent: 'space-between', gap: 1, mb: 0.5 }}
                          >
                            <Typography variant="subtitle2">
                              {formatCopper(opportunity.unitBuyout)}
                              <Typography component="span" variant="caption" color="text.secondary">
                                {' '}
                                / item
                              </Typography>
                            </Typography>
                            <Chip
                              size="small"
                              label={`${formatPct(opportunity.discountPct)} below market`}
                              color="success"
                              variant="outlined"
                            />
                          </Stack>
                          <Typography variant="body2" color="text.secondary">
                            Qty {opportunity.quantity} · stack {formatCopper(opportunity.totalBuyout)}
                          </Typography>
                          <Typography variant="body2" sx={{ mt: 0.5, color: 'success.dark' }}>
                            Est. net profit {formatCopper(opportunity.estimatedProfit)} (
                            {formatPct(opportunity.estimatedRoiPct)} return)
                          </Typography>
                          {opportunity.historicalOnly ? (
                            <Chip
                              size="small"
                              sx={{ mt: 1 }}
                              label="Historical / hypothetical"
                              variant="outlined"
                            />
                          ) : null}
                        </Paper>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </AnalyticsCard>
            </Grid>
          </Grid>
        </>
      ) : null}
    </Box>
  )
}
