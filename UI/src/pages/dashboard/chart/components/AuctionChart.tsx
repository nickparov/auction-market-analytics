import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type {
  BrushComponentOption,
  DataZoomComponentOption,
  EChartsOption,
} from 'echarts'
import type { EChartsType } from 'echarts/core'
import ReactECharts from 'echarts-for-react'
import { useEffect, useMemo, useRef } from 'react'
import type { AuctionObservation } from '../../../../domain/items/AuctionObservation'
import type { NumericAuctionField } from '../../../../domain/items/numericAuctionFields'
import {
  formatAuctionCurrency,
  isMonetaryAuctionField,
  toDecimalGold,
} from '../../../../domain/items/auctionCurrency'

/** Ignore click / micro-drags so only intentional ranges update From/To. */
const MIN_RANGE_MS = 60_000

type AuctionChartProps = {
  observations: AuctionObservation[]
  yField: NumericAuctionField
  loading: boolean
  hasSelectedItem: boolean
  onRangeSelect?: (fromMs: number, toMs: number) => void
}

type DataZoomPayload = {
  batch?: Array<{ startValue?: number | string; endValue?: number | string }>
  startValue?: number | string
  endValue?: number | string
}

type BrushEndPayload = {
  areas?: Array<{
    coordRange?: Array<number | string>
  }>
}

export function AuctionChart({
  observations,
  yField,
  loading,
  hasSelectedItem,
  onRangeSelect,
}: AuctionChartProps) {
  const monetary = isMonetaryAuctionField(yField)
  const chartRef = useRef<ReactECharts | null>(null)

  // Dump Time is Unix seconds; chart/Date APIs need milliseconds.
  // Monetary fields plot as decimal gold; ticks/tooltips reformat as G/S/C.
  const points = useMemo(
    () =>
      observations
        .map((observation) => {
          const raw = Number(observation[yField])
          return {
            x: observation.Time * 1000,
            y: monetary ? toDecimalGold(raw) : raw,
          }
        })
        .sort((left, right) => left.x - right.x),
    [observations, yField, monetary],
  )

  const canSelectRange = Boolean(onRangeSelect) && !loading && points.length >= 2

  function formatYValue(value: number): string {
    if (monetary) {
      return formatAuctionCurrency(Math.round(value * 10000))
    }
    return String(value)
  }

  function emitRange(fromMs: number, toMs: number) {
    if (!canSelectRange || toMs - fromMs < MIN_RANGE_MS) {
      return
    }
    onRangeSelect?.(fromMs, toMs)
  }

  function getChart(): EChartsType | undefined {
    return chartRef.current?.getEchartsInstance() as EChartsType | undefined
  }

  // Keep lineX brush armed so drag-on-chart selects a period without toolbox clicks.
  useEffect(() => {
    if (!canSelectRange) {
      return
    }
    const instance = getChart()
    if (!instance) {
      return
    }
    instance.dispatchAction({
      type: 'takeGlobalCursor',
      key: 'brush',
      brushOption: {
        brushType: 'lineX',
        brushMode: 'single',
      },
    })
  }, [canSelectRange, points])

  function handleDataZoom(payload: DataZoomPayload) {
    // Absolute startValue/endValue come from toolbox drag-zoom; slider/inside use percentages only.
    const entry = payload.batch?.[0] ?? payload
    if (entry.startValue == null || entry.endValue == null) {
      return
    }
    const start = Number(entry.startValue)
    const end = Number(entry.endValue)
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return
    }
    emitRange(Math.min(start, end), Math.max(start, end))
  }

  function handleBrushEnd(payload: BrushEndPayload) {
    const coordRange = payload.areas?.[0]?.coordRange
    if (!coordRange || coordRange.length < 2) {
      return
    }
    const start = Number(coordRange[0])
    const end = Number(coordRange[1])
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return
    }
    emitRange(Math.min(start, end), Math.max(start, end))
    getChart()?.dispatchAction({ type: 'brush', areas: [] })
  }

  const option = useMemo((): EChartsOption => {
    const dataZoom: DataZoomComponentOption[] = [
      {
        type: 'inside',
        xAxisIndex: 0,
        filterMode: 'none',
      },
      {
        type: 'slider',
        xAxisIndex: 0,
        height: 22,
        bottom: 8,
        filterMode: 'none',
      },
    ]

    const brush: BrushComponentOption | undefined = canSelectRange
      ? {
          xAxisIndex: 0,
          brushLink: 'all',
          throttleType: 'debounce',
          throttleDelay: 100,
          outOfBrush: { colorAlpha: 0.35 },
          brushStyle: {
            borderWidth: 1,
            color: 'rgba(21, 101, 192, 0.15)',
            borderColor: '#1565c0',
          },
        }
      : undefined

    return {
      animation: true,
      grid: { top: 40, right: 24, bottom: 64, left: monetary ? 88 : 56 },
      tooltip: {
        trigger: 'axis',
        valueFormatter: (value) => formatYValue(Number(value)),
      },
      toolbox: canSelectRange
        ? {
            right: 12,
            top: 4,
            feature: {
              dataZoom: {
                yAxisIndex: 'none',
                title: { zoom: 'Select range', back: 'Reset zoom' },
              },
              brush: {
                type: ['lineX', 'clear'],
                title: { lineX: 'Drag time range', clear: 'Clear brush' },
              },
            },
          }
        : undefined,
      brush,
      dataZoom,
      xAxis: {
        type: 'time',
        axisLabel: {
          formatter: (value: number) => new Date(value).toLocaleString(),
        },
      },
      yAxis: {
        type: 'value',
        name: yField,
        axisLabel: {
          formatter: (value: number) => formatYValue(value),
        },
      },
      series: [
        {
          type: 'line',
          name: yField,
          showSymbol: points.length <= 80,
          symbolSize: 6,
          lineStyle: { width: 2, color: '#1565c0' },
          itemStyle: { color: '#1565c0' },
          data: points.map((point) => [point.x, point.y]),
        },
      ],
    }
  }, [points, yField, monetary, canSelectRange])

  if (!loading && points.length === 0) {
    return (
      <Box sx={{ height: 360, display: 'grid', placeItems: 'center' }}>
        <Typography color="text.secondary" sx={{ textAlign: 'center' }}>
          {hasSelectedItem
            ? 'No observations to display for this item.'
            : 'Search for an item to see its price history.'}
        </Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ width: '100%', height: 420 }}>
      <ReactECharts
        ref={chartRef}
        option={option}
        style={{ height: '100%', width: '100%' }}
        notMerge
        lazyUpdate
        onChartReady={(instance) => {
          if (!canSelectRange) {
            return
          }
          ;(instance as EChartsType).dispatchAction({
            type: 'takeGlobalCursor',
            key: 'brush',
            brushOption: {
              brushType: 'lineX',
              brushMode: 'single',
            },
          })
        }}
        onEvents={{
          datazoom: handleDataZoom,
          brushEnd: handleBrushEnd,
        }}
      />
    </Box>
  )
}
