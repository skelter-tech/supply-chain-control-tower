import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { LandingPage } from './LandingPage'

describe('LandingPage', () => {
  it('shows the disruption headline and entry call to action', () => {
    const router = createMemoryRouter([{ path: '/', element: <LandingPage /> }])
    render(<RouterProvider router={router} />)

    expect(screen.getByText('Uma empresa está operando.')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /entrar na control tower/i }),
    ).toBeInTheDocument()
  })
})
