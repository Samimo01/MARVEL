import { render } from '@testing-library/react'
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

  it('keeps the donor space link in both navigation menus when signed in', () => {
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
    ).not.toBeNull()
    expect(
      container.querySelector(
        'nav[aria-label="Navigation principale mobile"] a[href="/espace-donateur"]',
      ),
    ).not.toBeNull()
  })
})
