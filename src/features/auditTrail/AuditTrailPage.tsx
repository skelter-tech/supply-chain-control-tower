import { useControlTowerContext } from '../controlTower/useControlTowerContext'
import styles from './AuditTrailPage.module.css'

export function AuditTrailPage() {
  const data = useControlTowerContext()
  const audit = data.agentChain.audit.payload
  const recommendation = data.agentChain.orchestrator.payload

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Trilha de auditoria</h1>

      <span className={styles.verdict} data-verified={audit.verified}>
        {audit.verified ? 'VERIFIED' : 'NÃO VERIFICADO'}
      </span>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Verificações realizadas</h2>
        <ul className={styles.checkList}>
          {audit.checksPerformed.map((check) => (
            <li key={check} className={styles.checkItem}>
              {check}
            </li>
          ))}
        </ul>
        {audit.violations.length > 0 && (
          <ul className={styles.checkList}>
            {audit.violations.map((violation) => (
              <li key={violation} className={styles.violationItem}>
                ✗ {violation}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Racional da recomendação</h2>
        <p className={styles.rationale}>{recommendation.rationale}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Premissas assumidas</h2>
        <ul className={styles.assumptionList}>
          {recommendation.assumptions.map((assumption) => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>
      </section>

      {recommendation.unresolvedRisks.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Riscos não resolvidos (Red Team)</h2>
          <ul className={styles.checkList}>
            {recommendation.unresolvedRisks.map((risk) => (
              <li key={risk} className={styles.violationItem}>
                {risk}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Proveniência</h2>
        <p className={styles.rationale}>
          Seed: <code>{data.seed}</code> · Evento: <code>{data.world.disruption.id}</code> · Horizonte:{' '}
          {data.doNothing.horizonHours}h · {recommendation.acceptedActions.length} ações aceitas,{' '}
          {recommendation.rejectedActions.length} rejeitadas de {data.proposals.length} propostas avaliadas.
        </p>
      </section>
    </div>
  )
}
