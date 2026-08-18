import { useRef, useState } from 'react'
import styles from './ComparisonLineChart.module.css'

export type ChartSeries = {
  label: string
  color: string
  /** Um valor por hora, índice 0 = hora 0. */
  points: number[]
}

export type ComparisonLineChartProps = {
  series: ChartSeries[]
  yUnit: string
  height?: number
}

const VIEW_WIDTH = 720
const PAD_LEFT = 44
const PAD_RIGHT = 12
const PAD_TOP = 12
const PAD_BOTTOM = 28
const Y_TICKS = 4

function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
}

export function ComparisonLineChart({ series, yUnit, height = 280 }: ComparisonLineChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [hoverHour, setHoverHour] = useState<number | null>(null)

  const pointCount = series[0]?.points.length ?? 0
  const plotWidth = VIEW_WIDTH - PAD_LEFT - PAD_RIGHT
  const plotHeight = height - PAD_TOP - PAD_BOTTOM

  const maxY = Math.max(1, ...series.flatMap((s) => s.points))

  function xForHour(hour: number): number {
    if (pointCount <= 1) return PAD_LEFT
    return PAD_LEFT + (hour / (pointCount - 1)) * plotWidth
  }
  function yForValue(value: number): number {
    return PAD_TOP + plotHeight - (value / maxY) * plotHeight
  }

  function pathFor(points: number[]): string {
    return points.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xForHour(i).toFixed(2)} ${yForValue(v).toFixed(2)}`).join(' ')
  }

  function handleMouseMove(event: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg || pointCount === 0) return
    const rect = svg.getBoundingClientRect()
    const relativeX = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH
    const hour = Math.round(((relativeX - PAD_LEFT) / plotWidth) * (pointCount - 1))
    setHoverHour(Math.min(pointCount - 1, Math.max(0, hour)))
  }

  const yTicks = Array.from({ length: Y_TICKS + 1 }, (_, i) => (maxY / Y_TICKS) * i)
  const hourTicks = [0, 12, 24, 36, 48, 60, 72].filter((h) => h < pointCount)

  return (
    <div className={styles.wrap}>
      <div className={styles.legend}>
        {series.map((s) => (
          <span key={s.label} className={styles.legendItem}>
            <span className={styles.swatch} style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      <div className={styles.chartArea}>
        <svg
          ref={svgRef}
          className={styles.svg}
          viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverHour(null)}
          role="img"
          aria-label={`Gráfico comparando ${series.map((s) => s.label).join(' e ')} ao longo de ${pointCount - 1} horas`}
        >
          {yTicks.map((tick) => (
            <g key={tick}>
              <line
                className={styles.gridLine}
                x1={PAD_LEFT}
                x2={VIEW_WIDTH - PAD_RIGHT}
                y1={yForValue(tick)}
                y2={yForValue(tick)}
              />
              <text className={styles.axisLabel} x={PAD_LEFT - 6} y={yForValue(tick) + 3} textAnchor="end">
                {formatNumber(tick)}
              </text>
            </g>
          ))}

          {hourTicks.map((hour) => (
            <text
              key={hour}
              className={styles.axisLabel}
              x={xForHour(hour)}
              y={height - PAD_BOTTOM + 16}
              textAnchor="middle"
            >
              {hour}h
            </text>
          ))}

          {series.map((s) => (
            <path key={s.label} d={pathFor(s.points)} fill="none" stroke={s.color} strokeWidth={2} strokeLinecap="round" />
          ))}

          {hoverHour !== null && (
            <line
              className={styles.crosshair}
              x1={xForHour(hoverHour)}
              x2={xForHour(hoverHour)}
              y1={PAD_TOP}
              y2={height - PAD_BOTTOM}
            />
          )}

          {hoverHour !== null &&
            series.map((s) => (
              <circle key={s.label} cx={xForHour(hoverHour)} cy={yForValue(s.points[hoverHour] ?? 0)} r={3.5} fill={s.color} />
            ))}
        </svg>

        {hoverHour !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${(xForHour(hoverHour) / VIEW_WIDTH) * 100}%`,
              top: 0,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div>hora {hoverHour}</div>
            {series.map((s) => (
              <div key={s.label} style={{ color: s.color }}>
                {s.label}: {formatNumber(s.points[hoverHour] ?? 0)} {yUnit}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
