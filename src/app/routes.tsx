import { createBrowserRouter } from 'react-router-dom'
import { LandingPage } from '../features/landing/LandingPage'
import { ControlTowerLayout } from '../features/controlTower/ControlTowerLayout'
import { LiveFeedPage } from '../features/liveFeed/LiveFeedPage'
import { ExposurePage } from '../features/exposure/ExposurePage'
import { NetworkPage } from '../features/network/NetworkPage'
import { DecisionRoomPage } from '../features/decisionRoom/DecisionRoomPage'
import { SimulationPage } from '../features/simulation/SimulationPage'
import { AuditTrailPage } from '../features/auditTrail/AuditTrailPage'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  {
    path: '/control-tower',
    element: <ControlTowerLayout />,
    children: [
      { index: true, element: <LiveFeedPage /> },
      { path: 'exposure', element: <ExposurePage /> },
      { path: 'network', element: <NetworkPage /> },
      { path: 'decision-room', element: <DecisionRoomPage /> },
      { path: 'simulation', element: <SimulationPage /> },
      { path: 'audit', element: <AuditTrailPage /> },
    ],
  },
])
