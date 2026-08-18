import { NavLink, Outlet } from 'react-router-dom'
import { useControlTowerData } from '../../hooks/useControlTowerData'
import { KpiHeader } from './KpiHeader'
import styles from './ControlTowerLayout.module.css'

const NAV_ITEMS = [
  { to: '/control-tower', label: 'Visão Geral', end: true },
  { to: '/control-tower/exposure', label: 'Exposição', end: false },
  { to: '/control-tower/network', label: 'Rede', end: false },
  { to: '/control-tower/decision-room', label: 'Decision Room', end: false },
  { to: '/control-tower/simulation', label: 'Simulação', end: false },
  { to: '/control-tower/audit', label: 'Auditoria', end: false },
]

export function ControlTowerLayout() {
  const state = useControlTowerData()

  if (state.status === 'loading') {
    return (
      <div className={styles.shell}>
        <div className={styles.centeredState}>
          <div className={styles.spinner} role="status" aria-label="Carregando" />
          <p>Detectando disrupção, mapeando exposição e avaliando alternativas de resposta…</p>
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className={styles.shell}>
        <div className={styles.centeredState}>
          <p className={styles.errorTitle}>Falha ao montar o cenário</p>
          <p>{state.message}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.shell}>
      <KpiHeader data={state.data} />
      <nav className={styles.nav}>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className={styles.main}>
        <Outlet context={state.data} />
      </main>
    </div>
  )
}
