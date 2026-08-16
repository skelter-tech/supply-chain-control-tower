import { createBrowserRouter } from 'react-router-dom'
import { LandingPage } from '../features/landing/LandingPage'
import { ControlTowerStub } from '../features/controlTower/ControlTowerStub'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/control-tower', element: <ControlTowerStub /> },
])
