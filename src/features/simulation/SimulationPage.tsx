import { ComparisonLineChart } from '../../components/charts/ComparisonLineChart'
import type { HourlySnapshot } from '../../simulation/engine/simulateHorizon'
import { useControlTowerContext } from '../controlTower/useControlTowerContext'
import styles from './SimulationPage.module.css'

function buildCumulativeLostSales(hourly: HourlySnapshot[]): number[] {
  const cumulative = [0]
  let running = 0
  for (const hour of hourly) {
    running += hour.lostSalesUnits
    cumulative.push(running)
  }
  return cumulative
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 })
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

export function SimulationPage() {
  const data = useControlTowerContext()
  const { doNothing, recommendedPlan } = data

  const series = [
    { label: 'Do Nothing', color: 'var(--chart-do-nothing)', points: buildCumulativeLostSales(doNothing.hourly) },
    {
      label: 'Recommended Plan',
      color: 'var(--chart-recommended)',
      points: buildCumulativeLostSales(recommendedPlan.hourly),
    },
  ]

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Simulação — próximas 72h</h1>
      <p className={styles.subtitle}>
        As duas linhas partem da mesma demanda realizada (mesma seed). Só a intervenção operacional muda: em "Do
        Nothing" ninguém age; em "Recommended Plan" as {data.acceptedProposals.length} transferências aceitas chegam
        no horário calculado pra cada uma.
      </p>

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Margem preservada</span>
          <span className={styles.summaryValue}>{formatCurrency(data.marginPreserved)}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Custo logístico incremental</span>
          <span className={styles.summaryValue} style={{ color: 'var(--text-primary)' }}>
            {formatCurrency(data.incrementalTransferCost)}
          </span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Benefício econômico líquido</span>
          <span className={styles.summaryValue}>{formatCurrency(data.netEconomicBenefit)}</span>
        </div>
      </div>

      <div className={styles.chartCard}>
        <h2 className={styles.chartTitle}>Vendas perdidas acumuladas</h2>
        <ComparisonLineChart series={series} yUnit="un." />
      </div>

      <div className={styles.chartCard}>
        <h2 className={styles.chartTitle}>Comparação de KPIs ao final das 72h</h2>
        <table className={styles.comparisonTable}>
          <thead>
            <tr>
              <th>KPI</th>
              <th className={styles.doNothingCol}>Do Nothing</th>
              <th className={styles.recommendedCol}>Recommended Plan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Vendas perdidas (un.)</td>
              <td className={styles.doNothingCol}>{doNothing.kpis.lostSalesUnits}</td>
              <td className={styles.recommendedCol}>{recommendedPlan.kpis.lostSalesUnits}</td>
            </tr>
            <tr>
              <td>Receita perdida</td>
              <td className={styles.doNothingCol}>{formatCurrency(doNothing.kpis.lostRevenue)}</td>
              <td className={styles.recommendedCol}>{formatCurrency(recommendedPlan.kpis.lostRevenue)}</td>
            </tr>
            <tr>
              <td>Margem perdida</td>
              <td className={styles.doNothingCol}>{formatCurrency(doNothing.kpis.lostGrossMargin)}</td>
              <td className={styles.recommendedCol}>{formatCurrency(recommendedPlan.kpis.lostGrossMargin)}</td>
            </tr>
            <tr>
              <td>Fill rate</td>
              <td className={styles.doNothingCol}>{formatPercent(doNothing.kpis.fillRate)}</td>
              <td className={styles.recommendedCol}>{formatPercent(recommendedPlan.kpis.fillRate)}</td>
            </tr>
            <tr>
              <td>Lojas com ruptura</td>
              <td className={styles.doNothingCol}>{doNothing.kpis.storesAtRisk}</td>
              <td className={styles.recommendedCol}>{recommendedPlan.kpis.storesAtRisk}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
