import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useControlTowerContext } from '../controlTower/useControlTowerContext'
import { AgentMessageCard } from '../controlTower/AgentMessageCard'
import styles from './LiveFeedPage.module.css'

const REVEAL_INTERVAL_MS = 700

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function LiveFeedPage() {
  const data = useControlTowerContext()
  const totalMessages = data.agentChain.messages.length

  const [revealedCount, setRevealedCount] = useState(prefersReducedMotion() ? totalMessages : 0)
  const [playing, setPlaying] = useState(!prefersReducedMotion())
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!playing || revealedCount >= totalMessages) {
      return
    }
    timeoutRef.current = setTimeout(() => setRevealedCount((c) => c + 1), REVEAL_INTERVAL_MS)
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [playing, revealedCount, totalMessages])

  const done = revealedCount >= totalMessages

  return (
    <div className={styles.page}>
      <section className={styles.eventCard}>
        <span className={styles.eventEyebrow}>Disrupção detectada</span>
        <h1 className={styles.eventTitle}>
          Fornecedor {data.world.disruption.supplierId} reportou atraso de {data.world.disruption.delayHours}h
        </h1>
        <p className={styles.eventBody}>
          {data.exposure.summary.impactedSkuCount} SKUs e {data.exposure.summary.impactedStoreCount} lojas entram em
          análise. Os agentes abaixo investigam, propõem e desafiam uns aos outros — em ordem, sem intervenção manual.
        </p>
      </section>

      <div className={styles.controls}>
        <button type="button" className={styles.controlButton} onClick={() => setPlaying((p) => !p)} disabled={done}>
          {playing ? 'Pausar' : 'Retomar'}
        </button>
        <button type="button" className={styles.controlButton} onClick={() => setRevealedCount(totalMessages)} disabled={done}>
          Pular
        </button>
        <button
          type="button"
          className={styles.controlButton}
          onClick={() => {
            setRevealedCount(0)
            setPlaying(true)
          }}
        >
          Reiniciar
        </button>
        <span className={styles.progress}>
          {revealedCount}/{totalMessages} agentes
        </span>
      </div>

      <div className={styles.feed}>
        {data.agentChain.messages.slice(0, revealedCount).map((message) => (
          <AgentMessageCard key={message.id} message={message} />
        ))}
      </div>

      {done && (
        <div className={styles.ctaRow}>
          <Link to="/control-tower/simulation" className={styles.cta}>
            Simular as próximas 72h
          </Link>
        </div>
      )}
    </div>
  )
}
