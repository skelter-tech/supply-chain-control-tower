import { useMemo } from 'react'
import { useControlTowerContext } from '../controlTower/useControlTowerContext'
import styles from './NetworkPage.module.css'

const VIEWBOX_WIDTH = 1000
const VIEWBOX_HEIGHT = 600
const STORE_RADIUS = 5
const DC_SIZE = 14

export function NetworkPage() {
  const data = useControlTowerContext()

  const atRiskStoreIds = useMemo(() => new Set(data.exposure.records.map((r) => r.nodeId)), [data.exposure.records])
  const donorNodeIds = useMemo(
    () => new Set(data.acceptedProposals.map((p) => p.sourceNodeId)),
    [data.acceptedProposals],
  )
  const nodeById = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>()
    for (const store of data.world.stores) map.set(store.id, { x: store.x, y: store.y })
    for (const dc of data.world.distributionCenters) map.set(dc.id, { x: dc.x, y: dc.y })
    return map
  }, [data.world.stores, data.world.distributionCenters])

  function storeColor(storeId: string): string {
    if (atRiskStoreIds.has(storeId)) return 'var(--color-critical)'
    if (donorNodeIds.has(storeId)) return 'var(--color-positive)'
    return 'var(--color-muted)'
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Rede</h1>
      <p className={styles.subtitle}>
        Posições sintéticas (sem geografia real). Linhas mostram as {data.acceptedProposals.length} transferências
        aceitas do plano recomendado, de doador pra recipiente.
      </p>

      <div className={styles.canvasWrap}>
        <svg
          className={styles.canvas}
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          role="img"
          aria-label="Mapa da rede com lojas, centros de distribuição e transferências propostas"
        >
          {data.acceptedProposals.map((proposal) => {
            const source = nodeById.get(proposal.sourceNodeId)
            const destination = nodeById.get(proposal.destinationNodeId)
            if (!source || !destination) return null
            return (
              <line
                key={proposal.id}
                x1={source.x}
                y1={source.y}
                x2={destination.x}
                y2={destination.y}
                stroke="var(--color-action)"
                strokeWidth={1.5}
                strokeOpacity={0.5}
              />
            )
          })}

          {data.world.stores.map((store) => (
            <circle
              key={store.id}
              cx={store.x}
              cy={store.y}
              r={STORE_RADIUS}
              fill={storeColor(store.id)}
              stroke="var(--surface-0)"
              strokeWidth={1}
            >
              <title>
                {store.name} ({store.id}){atRiskStoreIds.has(store.id) ? ' — em risco' : ''}
                {donorNodeIds.has(store.id) ? ' — doador' : ''}
              </title>
            </circle>
          ))}

          {data.world.distributionCenters.map((dc) => (
            <rect
              key={dc.id}
              x={dc.x - DC_SIZE / 2}
              y={dc.y - DC_SIZE / 2}
              width={DC_SIZE}
              height={DC_SIZE}
              fill="var(--color-info)"
              stroke="var(--surface-0)"
              strokeWidth={1.5}
            >
              <title>
                {dc.name} ({dc.id})
              </title>
            </rect>
          ))}
        </svg>
      </div>

      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={styles.swatch} style={{ background: 'var(--color-info)', borderRadius: 2 }} />
          Centro de distribuição
        </span>
        <span className={styles.legendItem}>
          <span className={styles.swatch} style={{ background: 'var(--color-critical)' }} />
          Loja em risco
        </span>
        <span className={styles.legendItem}>
          <span className={styles.swatch} style={{ background: 'var(--color-positive)' }} />
          Loja doadora
        </span>
        <span className={styles.legendItem}>
          <span className={styles.swatch} style={{ background: 'var(--color-muted)' }} />
          Loja neutra
        </span>
        <span className={styles.legendItem}>
          <span className={styles.swatch} style={{ background: 'var(--color-action)', width: '1rem', height: 2, borderRadius: 0 }} />
          Transferência aceita
        </span>
      </div>
    </div>
  )
}
