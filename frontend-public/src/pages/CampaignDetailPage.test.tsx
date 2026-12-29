import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import CampaignDetailPage from '@/pages/CampaignDetailPage.tsx'
import {
  fetchCampaignEvents,
  fetchPublicCampaign,
} from '@/features/campaigns/api.ts'

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchCampaignEvents: vi.fn(),
  fetchPublicCampaign: vi.fn(),
}))

describe('CampaignDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fetchPublicCampaign).mockResolvedValue({
      id_campaign: 'campaign-from-api',
      title: 'Campagne chargée depuis le back',
      description: 'Description reçue depuis le back.',
      goal: 10000,
      collected_amount: 3500,
      start_at: null,
      finish_at: null,
      categories: ['Urgence'],
      image_url: null,
      status: 'In_progress',
      progress_percent: 35,
    })
    vi.mocked(fetchCampaignEvents).mockResolvedValue([])
  })

  it('uses the campaign data and links donations to that campaign', async () => {
    render(
      <MemoryRouter initialEntries={['/campagnes/campaign-from-api']}>
        <Routes>
          <Route
            path="/campagnes/:id_campaign"
            element={<CampaignDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Campagne chargée depuis le back',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Description reçue depuis le back.')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Faire un don pour cette campagne/ }),
    ).toHaveAttribute('href', '/don?campaign=campaign-from-api')
  })
})
