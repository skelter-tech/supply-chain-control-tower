import { useControlTowerContext } from '../controlTower/useControlTowerContext'
import styles from './ExposurePage.module.css'

const MAX_ROWS = 100

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 })
}

export function ExposurePage() {
  const data = useControlTowerContext()
  const records = data.exposure.records.slice(0, MAX_ROWS)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Exposição</h1>
      <p className={styles.subtitle}>
        {data.exposure.summary.impactedSkuCount} SKUs em {data.exposure.summary.impactedStoreCount} lojas romperam na
        simulação "Do Nothing". Ordenado por Operational Risk Score — não é probabilidade estatística, é uma
        combinação ponderada de urgência, classe ABC, promoção, margem em risco, concentração e falta de substituto.
      </p>

      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th>Loja</th>
              <th>SKU</th>
              <th>Classe</th>
              <th>1ª ruptura (h)</th>
              <th>Vendas perdidas</th>
              <th>Margem em risco</th>
              <th>Promoção</th>
              <th>Risco</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={`${record.nodeId}::${record.sku}`}>
                <td>{record.nodeId}</td>
                <td>{record.sku}</td>
                <td>
                  <span className={styles.abcBadge} data-class={record.abcClass}>
                    {record.abcClass}
                  </span>
                </td>
                <td>{record.firstStockoutHour}h</td>
                <td>{record.lostSalesUnits}</td>
                <td>{formatCurrency(record.marginAtRisk)}</td>
                <td>{record.hasActivePromotion ? <span className={styles.promoTag}>ativa</span> : '—'}</td>
                <td>
                  <div className={styles.riskBar}>
                    <div className={styles.riskTrack}>
                      <div className={styles.riskFill} style={{ width: `${record.operationalRiskScore}%` }} />
                    </div>
                    <span>{record.operationalRiskScore}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.exposure.records.length > MAX_ROWS && (
        <p className={styles.moreNote}>
          Mostrando os {MAX_ROWS} registros de maior risco de {data.exposure.records.length} no total.
        </p>
      )}
    </div>
  )
}
