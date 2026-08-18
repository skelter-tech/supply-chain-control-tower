import type { ControlTowerData } from '../../app/controlTowerData'
import styles from './KpiHeader.module.css'

const SEVERITY_COLOR: Record<string, string> = {
  LOW: 'var(--color-info)',
  MEDIUM: 'var(--color-warning)',
  HIGH: 'var(--color-critical)',
  CRITICAL: 'var(--color-critical)',
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

export type KpiHeaderProps = {
  data: ControlTowerData
}

export function KpiHeader({ data }: KpiHeaderProps) {
  const { world, exposure } = data
  const severityColor = SEVERITY_COLOR[world.disruption.severity] ?? 'var(--color-neutral)'

  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <span className={styles.company}>Aurora Retail Group</span>
        <span className={styles.scenario}>seed: {data.seed}</span>
        <span className={styles.badge} style={{ color: severityColor }}>
          {world.disruption.severity}
        </span>
      </div>

      <div className={styles.tiles}>
        <div className={styles.tile}>
          <span className={styles.tileLabel}>SKUs impactados</span>
          <span className={styles.tileValue}>{exposure.summary.impactedSkuCount}</span>
        </div>
        <div className={styles.tile}>
          <span className={styles.tileLabel}>Lojas em risco</span>
          <span className={styles.tileValue} data-tone={exposure.summary.impactedStoreCount > 0 ? 'critical' : undefined}>
            {exposure.summary.impactedStoreCount}
          </span>
        </div>
        <div className={styles.tile}>
          <span className={styles.tileLabel}>Margem em risco</span>
          <span className={styles.tileValue} data-tone="critical">
            {formatCurrency(exposure.summary.totalMarginAtRisk)}
          </span>
        </div>
        <div className={styles.tile}>
          <span className={styles.tileLabel}>Plano recomendado preserva</span>
          <span className={styles.tileValue} data-tone="positive">
            {formatCurrency(data.marginPreserved)}
          </span>
        </div>
        <div className={styles.tile}>
          <span className={styles.tileLabel}>Fornecedor / atraso</span>
          <span className={styles.tileValue}>{world.disruption.delayHours}h</span>
        </div>
      </div>
    </header>
  )
}
