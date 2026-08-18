import { useControlTowerContext } from '../controlTower/useControlTowerContext'
import { AgentMessageCard } from '../controlTower/AgentMessageCard'
import styles from './DecisionRoomPage.module.css'

export function DecisionRoomPage() {
  const data = useControlTowerContext()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Decision Room</h1>
      <p className={styles.subtitle}>
        Cronologia completa e inspecionável dos 8 agentes — cada mensagem referencia os dados/IDs reais que a
        produziram. Abra "ver evidências" pra rastrear qualquer número até a fonte.
      </p>

      <div className={styles.feed}>
        {data.agentChain.messages.map((message) => (
          <AgentMessageCard key={message.id} message={message} />
        ))}
      </div>
    </div>
  )
}
