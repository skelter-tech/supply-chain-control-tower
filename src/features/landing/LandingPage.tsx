import { useNavigate } from 'react-router-dom'
import styles from './LandingPage.module.css'

export function LandingPage() {
  const navigate = useNavigate()

  return (
    <main className={styles.page}>
      <span className={styles.eyebrow}>Aurora Retail Group &middot; Control Tower</span>
      <div className={styles.headline}>
        <p>Uma empresa está operando.</p>
        <strong>Algo acabou de dar errado.</strong>
      </div>
      <button
        type="button"
        className={styles.cta}
        onClick={() => navigate('/control-tower')}
      >
        Entrar na Control Tower
      </button>
      <footer className={styles.footer}>
        Concepção e direção de produto: Rubens Santos · ambiente de demonstração sintético
      </footer>
    </main>
  )
}
