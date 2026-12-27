import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HelpSection from '@/features/home/components/HelpSection.tsx'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: mocks.useAuth,
}))

vi.mock('@/features/home/useScrollReveal.ts', () => ({
  default: () => ({ ref: vi.fn(), className: '' }),
}))

function renderSection() {
  return render(
    <MemoryRouter>
      <HelpSection />
    </MemoryRouter>,
  )
}

describe('HelpSection request action', () => {
  it('sends authenticated users to the help request page', () => {
    mocks.useAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
    })

    renderSection()

    expect(
      screen.getByRole('link', { name: 'Demander une aide' }),
    ).toHaveAttribute('href', '/demande-aide')
  })

  it('sends guests to account creation before requesting help', () => {
    mocks.useAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    })

    renderSection()

    expect(
      screen.getByRole('link', { name: 'Demander une aide' }),
    ).toHaveAttribute('href', '/auth?mode=register')
  })
})
