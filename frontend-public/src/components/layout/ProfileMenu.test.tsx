import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import ProfileMenu from '@/components/layout/ProfileMenu.tsx'
import type { AuthSession } from '@/features/auth/types.ts'

const user: AuthSession['user'] = {
  id_user: 'user-1',
  firstname: 'Ada',
  lastname: 'Lovelace',
  nickname: null,
  email: 'ada@example.com',
  tel: '0612345678',
  image_url: null,
  active: true,
  created_at: '2026-01-01T00:00:00Z',
}

describe('ProfileMenu', () => {
  it('opens the account menu with profile, donor space, and logout actions', () => {
    const onLogout = vi.fn()
    const { container } = render(
      <MemoryRouter>
        <ProfileMenu user={user} onLogout={onLogout} logoutPending={false} />
      </MemoryRouter>,
    )

    expect(container.querySelector('img')).toHaveAttribute('src', '/profil.webp')
    fireEvent.click(screen.getByRole('button', { name: /Ouvrir le menu du profil/ }))

    expect(screen.getByRole('link', { name: 'Mon profil' })).toHaveAttribute(
      'href',
      '/profil',
    )
    expect(screen.getByRole('link', { name: 'Mon espace donateur' })).toHaveAttribute(
      'href',
      '/espace-donateur',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Déconnexion' }))

    expect(onLogout).toHaveBeenCalledOnce()
    expect(screen.queryByRole('navigation', { name: 'Menu du profil' })).toBeNull()
  })

  it('closes the menu with Escape and restores focus to its trigger', () => {
    render(
      <MemoryRouter>
        <ProfileMenu user={user} logoutPending={false} />
      </MemoryRouter>,
    )

    const trigger = screen.getByRole('button', { name: /Ouvrir le menu du profil/ })
    fireEvent.click(trigger)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(trigger).toHaveFocus()
    expect(screen.queryByRole('navigation', { name: 'Menu du profil' })).toBeNull()
  })

  it('keeps the dropdown inside a narrow mobile viewport', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 320,
    })
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 640,
    })

    render(
      <MemoryRouter>
        <ProfileMenu user={user} logoutPending={false} />
      </MemoryRouter>,
    )

    const trigger = screen.getByRole('button', { name: /Ouvrir le menu du profil/ })
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(8, 10, 40, 40))
    fireEvent.click(trigger)

    const menu = screen.getByRole('navigation', { name: 'Menu du profil' }).parentElement
    const left = Number.parseFloat(menu?.style.left ?? '0')
    const width = Number.parseFloat(menu?.style.width ?? '0')
    expect(left).toBeGreaterThanOrEqual(12)
    expect(left + width).toBeLessThanOrEqual(window.innerWidth - 12)
  })
})
