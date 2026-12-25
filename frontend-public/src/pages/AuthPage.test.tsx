import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

import AuthPage from '@/pages/AuthPage.tsx'

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  refreshSession: vi.fn(),
}))

vi.mock('@/features/auth/api.ts', () => ({
  login: mocks.login,
  register: mocks.register,
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => ({ refreshSession: mocks.refreshSession }),
}))

vi.mock('@/features/auth/components/AuthLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}))

function CurrentLocation() {
  const location = useLocation()
  return (
    <output data-testid="current-location">
      {location.pathname}
      {location.search}
    </output>
  )
}

describe('AuthPage return navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.login.mockResolvedValue(undefined)
    mocks.refreshSession.mockResolvedValue({ roles: [] })
  })

  async function submitLogin(next: string) {
    render(
      <MemoryRouter
        initialEntries={[`/auth?mode=login&next=${encodeURIComponent(next)}`]}
      >
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="*" element={<CurrentLocation />} />
        </Routes>
      </MemoryRouter>,
    )

    const email = screen.getByLabelText('Adresse e-mail')
    fireEvent.change(email, { target: { value: 'donor@example.com' } })
    fireEvent.change(screen.getByLabelText('Mot de passe'), {
      target: { value: 'safe-password' },
    })
    const form = email.closest('form')
    if (!form) throw new Error('Login form was not rendered.')
    fireEvent.submit(form)

    await waitFor(() =>
      expect(screen.getByTestId('current-location')).toBeInTheDocument(),
    )
    return screen.getByTestId('current-location').textContent
  }

  it('returns the donor to the donation page after login', async () => {
    expect(await submitLogin('/don')).toBe('/don')
  })

  it('does not redirect to a protocol-relative external URL', async () => {
    expect(await submitLogin('//outside.example')).toBe('/')
  })
})
