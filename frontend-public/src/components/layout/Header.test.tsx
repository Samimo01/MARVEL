import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import Header from '@/components/layout/Header.tsx'
import { publicNavigationItems } from '@/components/layout/navigation-items.ts'

describe('Header', () => {
  it('hides the donor space link from both navigation menus when signed out', () => {
    const { container } = render(
      <MemoryRouter>
        <Header title="MARVEL" items={publicNavigationItems} />
      </MemoryRouter>,
    )

    expect(
      container.querySelector(
        'nav[aria-label="Navigation principale"] a[href="/espace-donateur"]',
      ),
    ).toBeNull()
    expect(
      container.querySelector(
        'nav[aria-label="Navigation principale mobile"] a[href="/espace-donateur"]',
      ),
    ).toBeNull()
  })

  it('keeps donor space in the profile menu but not in navigation when signed in', () => {
    const { container } = render(
      <MemoryRouter>
        <Header
          title="MARVEL"
          items={publicNavigationItems}
          isAuthenticated
        />
      </MemoryRouter>,
    )

    expect(
      container.querySelector(
        'nav[aria-label="Navigation principale"] a[href="/espace-donateur"]',
      ),
    ).toBeNull()
    expect(
      container.querySelector(
        'nav[aria-label="Navigation principale mobile"] a[href="/espace-donateur"]',
      ),
    ).toBeNull()

    const profileButton = container.querySelector(
      'button[aria-label^="Ouvrir le menu du profil"]',
    )
    expect(profileButton).not.toBeNull()
    if (!profileButton) throw new Error('Profile menu trigger was not rendered.')

    fireEvent.click(profileButton)
    expect(
      screen.getByRole('link', { name: 'Mon espace donateur' }),
    ).toHaveAttribute('href', '/espace-donateur')
  })
})
