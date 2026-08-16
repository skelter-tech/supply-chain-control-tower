import { Link } from 'react-router-dom'
import styles from './ControlTowerStub.module.css'

/**
 * Placeholder de M0. A Control Tower real (evento, exposicao, agentes,
 * decision room, simulacao) chega em M1-M7. Ver docs/STATUS.md.
 */
export function ControlTowerStub() {
  return (
    <main className={styles.page}>
      <span className={styles.badge}>M0 &middot; fundação</span>
      <h1 className={styles.title}>A Control Tower ainda não está viva.</h1>
      <p className={styles.body}>
        Este marco entrega apenas a fundação do projeto: arquitetura,
        tooling e a tela de entrada. O motor de disrupção, os agentes
        analíticos e a simulação de 72h chegam nos próximos marcos.
      </p>
      <Link to="/" className={styles.back}>
        &larr; voltar
      </Link>
    </main>
  )
}
