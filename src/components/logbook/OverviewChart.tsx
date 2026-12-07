'use client'
import { useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, CartesianGrid, XAxis, YAxis, Bar, Line,
  Tooltip, LineProps, Brush
} from 'recharts'
import { groupBy } from 'underscore'
import { lastDayOfMonth, format } from 'date-fns'
import { linearRegression, linearRegressionLine, minSorted, maxSorted, medianSorted } from 'simple-statistics'

import { TickType } from '../../js/types'
import { ydsScale, vScale } from './DifficultyPyramid'

export interface OverviewChartProps {
  tickList: TickType[]
}

type DisciplineFilter = 'all' | 'route' | 'boulder'

const isRouteGrade = (grade: string): boolean => {
  // @ts-expect-error
  const score = ydsScale?.getScore(grade)?.[0] as number ?? -1
  return score > 0
}

const isBoulderGrade = (grade: string): boolean => {
  // @ts-expect-error
  const score = vScale?.getScore(grade)?.[0] as number ?? -1
  return score > 0
}

const tickFormatScoreToYds = (value: string): string => {
  if (value == null) return ''
  return ydsScale?.getGrade(parseInt(value)) ?? ''
}

const tickFormatScoreToVscale = (value: string): string => {
  if (value == null) return ''
  return vScale?.getGrade(parseInt(value)) ?? ''
}

/**
 * Proof of concept chart showing climbs aggregated by a time interval
 */
const OverviewChart: React.FC<OverviewChartProps> = ({ tickList }) => {
  const [disciplineFilter, setDisciplineFilter] = useState<DisciplineFilter>('all')

  if (tickList == null || tickList.length < 1) return null

  // Filter ticks based on selected discipline
  const filteredTicks = disciplineFilter === 'all'
    ? tickList
    : tickList.filter(tick => {
      if (disciplineFilter === 'route') return isRouteGrade(tick.grade)
      if (disciplineFilter === 'boulder') return isBoulderGrade(tick.grade)
      return true
    })

  const agg = groupBy(filteredTicks, getYearMonthFromDate)

  const xyRegressionData: number[][] = []

  const chartData: ChartDataPayloadProps[] = Object.entries(agg).map(value => {
    const x = parseInt(value[0])
    const gradeScores = value[1].reduce<number[]>((acc, curr) => {
      let score = -1
      if (disciplineFilter === 'route' || disciplineFilter === 'all') {
        // @ts-expect-error
        score = ydsScale?.getScore(curr.grade)?.[0] as number ?? -1
      }
      if (score < 0 && (disciplineFilter === 'boulder' || disciplineFilter === 'all')) {
        // @ts-expect-error
        score = vScale?.getScore(curr.grade)?.[0] as number ?? -1
      }
      if (score > 0) {
        acc.push(score)
      }
      return acc
    }, [])

    const gradeScoresSorted = gradeScores.sort((a, b) => a - b)
    let medianScore = -1
    if (gradeScores.length > 0) {
      medianScore = medianSorted(gradeScoresSorted)
      xyRegressionData.push([x, medianScore])
    }
    return {
      date: x,
      total: value[1].length,
      score: medianScore,
      low: minSorted(gradeScoresSorted),
      high: maxSorted(gradeScoresSorted)
    }
  })

  const linearFn = linearRegressionLine(linearRegression(xyRegressionData))

  const chartData2 = chartData.reduce<ChartDataPayloadProps[]>((acc, curr) => {
    if (curr.score > 0) {
      acc.push({
        ...curr,
        linearReg: linearFn(curr.date)
      })
    }
    return acc
  }, [])

  const tickFormatter = disciplineFilter === 'boulder' ? tickFormatScoreToVscale : tickFormatScoreToYds

  return (
    <div className='w-full'>
      <div className='flex items-center justify-between ml-16 py-4'>
        <h3>Climb History</h3>
        <div className='flex gap-2 mr-4'>
          <button
            className={`btn btn-xs ${disciplineFilter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setDisciplineFilter('all') }}
          >
            All
          </button>
          <button
            className={`btn btn-xs ${disciplineFilter === 'route' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setDisciplineFilter('route') }}
          >
            Routes (YDS)
          </button>
          <button
            className={`btn btn-xs ${disciplineFilter === 'boulder' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setDisciplineFilter('boulder') }}
          >
            Boulder (V-scale)
          </button>
        </div>
      </div>
      <ResponsiveContainer height={350}>
        <ComposedChart
          data={chartData2}
          syncId='overviewChart'
          margin={{ left: 0, right: 0 }}
        >
          <CartesianGrid stroke='#f5f5f5' />
          <YAxis
            yAxisId='score' stroke='rgb(15 23 42)' tick={{ fontSize: '10' }} tickFormatter={tickFormatter}
          />

          <Line
            yAxisId='score' type='monotone' dataKey='score' stroke='none' dot={<CustomizeMedianDot />}
            isAnimationActive={false}
          />

          <Line
            yAxisId='score' type='monotone' dataKey='low' stroke='rgb(15 23 42)'
            opacity={0.5} dot={{
              display: 'none'
            }}
            isAnimationActive={false}
          />
          <Line
            yAxisId='score' type='natural' dataKey='high' stroke='rgb(15 23 42)'
            opacity={0.5}
            dot={{
              display: 'none'
            }}
            isAnimationActive={false}
          />

          <Line
            yAxisId='score' type='monotone' dataKey='linearReg'
            stroke='rgb(239 68 68)'
            strokeWidth={2}
            strokeDasharray='2, 5'
            dot={{
              display: 'none'
            }}
            isAnimationActive={false}
          />

          <XAxis dataKey='date' tick={{ fontSize: '10' }} tickFormatter={xAxisFormatter} />

          <Bar
            yAxisId='total' dataKey='total' fill='rgb(7 89 133)' opacity={0.15} spacing={5}
          />

          <YAxis
            yAxisId='total' orientation='right' fill='rgb(7 89 133)' opacity={0.45} type='number'
            domain={[0, 'dataMax + 20']}
          />

          <Tooltip offset={30} content={<CustomTooltip />} />

          <Brush
            dataKey='date' height={30} stroke='#8884d8' tickFormatter={(value) => {
              return format(value, 'MMM yyyy')
            }}
          />

        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export default OverviewChart

const getYearMonthFromDate = (tick: TickType): number => lastDayOfMonth(tick.dateClimbed).getTime()

const xAxisFormatter = (data: any): any => {
  return format(data, 'MMM yy')
}

/**
 * Make median score looks like a candle stick
 */
const CustomizeMedianDot: React.FC<LineProps & { payload?: ChartDataPayloadProps }> = (props) => {
  const { cx, cy, payload } = props
  if (cx == null || cy == null || payload == null) return null
  const lengthOffset = payload.total * 1.2
  return (
    <>
      <line
        x1={cx} y1={cy as number - lengthOffset} x2={cx} y2={cy as number + lengthOffset}
        stroke='rgb(190 24 93)'
        strokeWidth={6}
        strokeLinecap='round'
      />
      <line
        x1={cx as number - 6} y1={cy} x2={cx as number + 6} y2={cy}
        stroke='rgb(15 23 42)'
        strokeWidth={2}
      />
    </>
  )
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active === true && payload != null && payload.length > 0) {
    const score = payload[0].value
    // Determine which grade scale to use based on the score
    const ydsGrade = ydsScale?.getGrade(score) ?? ''
    const vGrade = vScale?.getGrade(score) ?? ''
    const gradeLabel = ydsGrade !== '' ? ydsGrade : vGrade

    return (
      <div className='bg-info p-4 rounded-btn'>
        <div>Total climbs: <span className='font-semibold'>{payload[4].value}</span></div>
        <div>Median: {gradeLabel}</div>
        <div>Low: {ydsScale?.getGrade(payload[1].value) ?? vScale?.getGrade(payload[1].value) ?? ''}</div>
        <div>High: {ydsScale?.getGrade(payload[2].value) ?? vScale?.getGrade(payload[2].value) ?? ''}</div>
      </div>
    )
  }

  return null
}

interface ChartDataPayloadProps {
  date: number
  total: number
  score: number
  low: number
  high: number
  linearReg?: number
}
