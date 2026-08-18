import { useEffect, useState } from 'react'
import { getControlTowerData, type ControlTowerData } from '../app/controlTowerData'
import { DEMO_SUPPLIER_DELAY_001 } from '../data/seeds'

export type ControlTowerDataState =
  | { status: 'loading' }
  | { status: 'ready'; data: ControlTowerData }
  | { status: 'error'; message: string }

/**
 * `getControlTowerData` já cacheia por seed — este hook só decide QUANDO
 * chamar (depois do primeiro paint, via setTimeout 0, pra não travar a
 * tela de loading) e expõe o estado pro React.
 */
export function useControlTowerData(seed: string = DEMO_SUPPLIER_DELAY_001): ControlTowerDataState {
  const [state, setState] = useState<ControlTowerDataState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })

    const timeoutId = setTimeout(() => {
      try {
        const data = getControlTowerData(seed)
        if (!cancelled) {
          setState({ status: 'ready', data })
        }
      } catch (error) {
        if (!cancelled) {
          setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
        }
      }
    }, 0)

    return () => {
      cancelled = true
      clearTimeout(timeoutId)
    }
  }, [seed])

  return state
}
