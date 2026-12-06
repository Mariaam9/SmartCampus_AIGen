export interface ChartDatum {
  label: string
  value: number
}

interface ChartProps {
  title: string
  description: string
  data: ChartDatum[]
  emptyMessage: string
  unit: string
}

const segmentColors = ['#0758ac', '#2587df', '#78b6ef', '#b3d8fa', '#17477d']

export function HorizontalBarChart({ title, description, data, emptyMessage, unit }: ChartProps) {
  const headingId = useId()
  const max = Math.max(0, ...data.map((item) => item.value))

  return (
    <section className="min-w-0 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6" aria-labelledby={headingId}>
      <h2 id={headingId} className="font-title text-title-lg">{title}</h2>
      <p className="mt-1 text-body-sm text-on-surface-variant">{description}</p>
      {data.length === 0 ? <p className="mt-5 rounded-lg bg-surface-container-low p-4 text-body-sm text-on-surface-variant">{emptyMessage}</p> : (
        <div className="mt-5 space-y-4" role="list" aria-label={title}>
          {data.map((item) => {
            const percent = max > 0 ? (item.value / max) * 100 : 0
            return (
              <div key={item.label} role="listitem" className="grid grid-cols-[minmax(0,1fr)_minmax(4rem,1.5fr)_auto] items-center gap-3" title={`${item.label}: ${item.value} ${unit}`}>
                <span className="break-words text-body-sm text-on-surface">{item.label}</span>
                <div className="h-3 overflow-hidden rounded-full bg-surface-container-high" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
                </div>
                <span className="min-w-8 text-end font-label text-label-md tabular-nums text-on-surface">{item.value}</span>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export function DonutChart({ title, description, data, emptyMessage, unit }: ChartProps) {
  const headingId = useId()
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const circumference = 2 * Math.PI * 42

  return (
    <section className="min-w-0 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6" aria-labelledby={headingId}>
      <h2 id={headingId} className="font-title text-title-lg">{title}</h2>
      <p className="mt-1 text-body-sm text-on-surface-variant">{description}</p>
      {data.length === 0 || total === 0 ? <p className="mt-5 rounded-lg bg-surface-container-low p-4 text-body-sm text-on-surface-variant">{emptyMessage}</p> : (
        <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <svg className="h-44 w-44 shrink-0" viewBox="0 0 120 120" role="img" aria-label={`${title}: ${total} ${unit}`}>
            <circle cx="60" cy="60" r="42" fill="none" stroke="rgb(var(--c-surface-container-high))" strokeWidth="20" />
            {data.map((item, index) => {
              if (item.value <= 0) return null
              const fraction = item.value / total
              const dash = fraction * circumference
              const precedingFraction = data.slice(0, index).reduce((sum, preceding) => sum + preceding.value, 0) / total
              const offset = -precedingFraction * circumference
              return (
                <circle
                  key={item.label}
                  cx="60"
                  cy="60"
                  r="42"
                  fill="none"
                  stroke={segmentColors[index % segmentColors.length]}
                  strokeWidth="20"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={offset}
                  transform="rotate(-90 60 60)"
                >
                  <title>{`${item.label}: ${item.value} ${unit} (${Math.round(fraction * 100)}%)`}</title>
                </circle>
              )
            })}
            <text x="60" y="57" textAnchor="middle" className="fill-on-surface font-title text-[17px]">{total}</text>
            <text x="60" y="72" textAnchor="middle" className="fill-on-surface-variant text-[7px]">{unit}</text>
          </svg>
          <ul className="grid w-full min-w-0 gap-2 sm:grid-cols-1">
            {data.map((item, index) => {
              const share = total > 0 ? Math.round((item.value / total) * 100) : 0
              return (
                <li key={item.label} className="flex min-w-0 items-center gap-2 text-body-sm" title={`${item.label}: ${item.value} ${unit} (${share}%)`}>
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: segmentColors[index % segmentColors.length] }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-words text-on-surface">{item.label}</span>
                  <span className="shrink-0 tabular-nums text-on-surface-variant">{item.value} · {share}%</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
import { useId } from 'react'
