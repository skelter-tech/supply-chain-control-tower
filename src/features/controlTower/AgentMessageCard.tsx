import { useState } from 'react'
import type { AgentMessage } from '../../agents/agentMessage'
import { agentLabel, messageSummaryText, SEVERITY_LABELS } from './agentDisplay'
import styles from './AgentMessageCard.module.css'

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export type AgentMessageCardProps = {
  message: AgentMessage<unknown>
}

export function AgentMessageCard({ message }: AgentMessageCardProps) {
  const [showEvidence, setShowEvidence] = useState(false)
  const severity = message.severity ?? 'INFO'

  return (
    <article className={styles.card} data-severity={severity}>
      <div className={styles.head}>
        <span className={styles.agentName}>{agentLabel(message.agentId)}</span>
        <span className={styles.typeTag}>{message.type}</span>
        <span className={styles.severityTag} data-severity={severity}>
          {SEVERITY_LABELS[severity]}
        </span>
        <time className={styles.time} dateTime={message.timestamp}>
          {formatTime(message.timestamp)}
        </time>
      </div>

      <p className={styles.summary}>{messageSummaryText(message)}</p>

      {message.evidenceIds.length > 0 && (
        <>
          <button type="button" className={styles.evidenceToggle} onClick={() => setShowEvidence((v) => !v)}>
            {showEvidence ? 'ocultar evidências' : `ver evidências (${message.evidenceIds.length})`}
          </button>
          {showEvidence && (
            <div className={styles.evidenceList}>
              {message.evidenceIds.map((id) => (
                <span key={id} className={styles.evidenceItem}>
                  {id}
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </article>
  )
}
