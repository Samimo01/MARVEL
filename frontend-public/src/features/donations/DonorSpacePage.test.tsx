import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'

import DonorSpacePage from '@/pages/DonorSpacePage.tsx'

const mocks = vi.hoisted(() => ({
  downloadFinancialReceipt: vi.fn(),
  getFinancialDonation: vi.fn(),
  getNaturalDonation: vi.fn(),
  listActiveObjectTypes: vi.fn(),
  listMyFinancialDonations: vi.fn(),
  listMyNaturalDonations: vi.fn(),
  fetchPublicCampaigns: vi.fn(),
}))

vi.mock('@/features/donations/api.ts', () => ({
  downloadFinancialReceipt: mocks.downloadFinancialReceipt,
  getFinancialDonation: mocks.getFinancialDonation,
  getNaturalDonation: mocks.getNaturalDonation,
  listActiveObjectTypes: mocks.listActiveObjectTypes,
  listMyFinancialDonations: mocks.listMyFinancialDonations,
  listMyNaturalDonations: mocks.listMyNaturalDonations,
}))

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchPublicCampaigns: mocks.fetchPublicCampaigns,
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false }),
}))

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

describe('DonorSpacePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.listMyFinancialDonations
      .mockRejectedValueOnce(new Error('Réseau indisponible'))
      .mockResolvedValue([])
    mocks.listMyNaturalDonations.mockResolvedValue([])
    mocks.fetchPublicCampaigns.mockResolvedValue([])
    mocks.listActiveObjectTypes.mockResolvedValue([])
  })

  it('retries loading financial donations and displays the donor summary', async () => {
    render(
      <MemoryRouter>
        <DonorSpacePage />
      </MemoryRouter>,
    )

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Réessayer les dons financiers',
      }),
    )

    await waitFor(() => expect(mocks.listMyFinancialDonations).toHaveBeenCalledTimes(2))
    fireEvent.click(
      await screen.findByRole('tab', {
        name: 'Financiers (0)',
      }),
    )
    expect(
      await screen.findByText('Vous n’avez pas encore de don financier.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Résumé de vos dons' })).toBeInTheDocument()
  })

  it('retries loading natural donations independently', async () => {
    mocks.listMyNaturalDonations
      .mockRejectedValueOnce(new Error('Réseau indisponible'))
      .mockResolvedValueOnce([])

    render(
      <MemoryRouter>
        <DonorSpacePage />
      </MemoryRouter>,
    )

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Réessayer les dons en nature',
      }),
    )

    await waitFor(() => expect(mocks.listMyNaturalDonations).toHaveBeenCalledTimes(2))
    fireEvent.click(
      await screen.findByRole('tab', {
        name: 'En nature (0)',
      }),
    )
    expect(
      await screen.findByText('Vous n’avez pas encore proposé de don en nature.'),
    ).toBeInTheDocument()
  })
})
