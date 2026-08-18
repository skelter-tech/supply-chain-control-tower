import { useOutletContext } from 'react-router-dom'
import type { ControlTowerData } from '../../app/controlTowerData'

/** Telas filhas da Control Tower usam isto pra ler o pipeline inteiro (M1-M7) já resolvido. */
export function useControlTowerContext(): ControlTowerData {
  return useOutletContext<ControlTowerData>()
}
