import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { format, parseISO } from 'date-fns'

/**
 * Single-series charts for the dashboards. One hue (--chart-1, validated for
 * light and dark surfaces), recessive grid, thin marks, hover tooltips, and a
 * screen-reader table for every chart.
 */

const axisTick = { fill: 'var(--text-tertiary)', fontSize: 12 }

function TooltipBox({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs shadow-md">
      <p className="text-[var(--text-tertiary)]">{label}</p>
      <p className="font-semibold text-[var(--text-primary)]">
        {value} {unit}
      </p>
    </div>
  )
}

function SrTable({ caption, rows }: { caption: string; rows: Array<[string, number]> }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function TrendChart({
  data,
  label = 'complaints',
  height = 220,
}: {
  data: Array<{ date: string; count: number }>
  label?: string
  height?: number
}) {
  const total = data.reduce((a, d) => a + d.count, 0)
  return (
    <figure>
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(d: string) => format(parseISO(d), 'd MMM')}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={40} />
            <Tooltip
              cursor={{ stroke: 'var(--text-tertiary)', strokeDasharray: '3 3' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    label={format(parseISO(String(payload[0].payload.date)), 'EEE d MMM')}
                    value={Number(payload[0].value)}
                    unit={label}
                  />
                ) : null
              }
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="url(#trendFill)"
              activeDot={{ r: 5, stroke: 'var(--bg-primary)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        {total} {label} in the last {data.length} days
      </figcaption>
      <SrTable caption={`New ${label} per day`} rows={data.map((d) => [d.date, d.count])} />
    </figure>
  )
}

export function HBarChart({
  data,
  unit = '',
  emptyText = 'No data yet',
}: {
  data: Array<{ name: string; value: number }>
  unit?: string
  emptyText?: string
}) {
  if (!data.length || data.every((d) => d.value === 0)) {
    return <p className="py-8 text-center text-sm text-[var(--text-tertiary)]">{emptyText}</p>
  }
  const height = Math.max(120, data.length * 36 + 16)
  return (
    <figure>
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 8 }} barCategoryGap={8}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="name" tick={axisTick} tickLine={false} axisLine={false} width={120} />
            <Tooltip
              cursor={{ fill: 'var(--bg-tertiary)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox label={String(payload[0].payload.name)} value={Number(payload[0].value)} unit={unit} />
                ) : null
              }
            />
            <Bar dataKey="value" fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={20}>
              <LabelList dataKey="value" position="right" fill="var(--text-secondary)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <SrTable caption="Values" rows={data.map((d) => [d.name, d.value])} />
    </figure>
  )
}
