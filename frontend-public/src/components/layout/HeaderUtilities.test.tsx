import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

import HeaderUtilities from '@/components/layout/HeaderUtilities.tsx'

function CurrentPath() {
  return <output>{useLocation().pathname}</output>
}

describe('HeaderUtilities', () => {
  it('navigates to the donation page from the header action', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <HeaderUtilities isDark={false} onToggleTheme={vi.fn()} />
        <Routes>
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Faire un don' }))

    expect(screen.getByText('/don')).toBeInTheDocument()
  })
})
