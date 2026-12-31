import type { ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import CampaignDetailPage from '@/pages/CampaignDetailPage.tsx'
import { fetchCampaignEvents, fetchPublicCampaign } from '@/features/campaigns/api.ts'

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
          <Route path="/campagnes/:id_campaign" element={<CampaignDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Campagne chargée depuis le back',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Description reçue depuis le back.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Faire un don/ })).toHaveAttribute(
      'href',
      '/don?campaign=campaign-from-api',
    )
  })

  it('filters campaign events by upcoming and past dates', async () => {
    vi.mocked(fetchCampaignEvents).mockResolvedValue([
      {
        id_event: 'upcoming-event',
        id_campaign: 'campaign-from-api',
        title: 'Collecte à venir',
        description: 'Une collecte organisée prochainement.',
        expected_donation_types: null,
        event_at: '2099-12-29T10:00:00.000Z',
        place: null,
        goal: null,
        created_at: '',
        updated_at: '',
      },
      {
        id_event: 'past-event',
        id_campaign: 'campaign-from-api',
        title: 'Distribution passée',
        description: 'Une distribution déjà réalisée.',
        expected_donation_types: null,
        event_at: '2000-01-01T10:00:00.000Z',
        place: null,
        goal: null,
        created_at: '',
        updated_at: '',
      },
    ])

    render(
      <MemoryRouter initialEntries={['/campagnes/campaign-from-api']}>
        <Routes>
          <Route path="/campagnes/:id_campaign" element={<CampaignDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Collecte à venir')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Passés (1)' }))
    expect(screen.getByText('Distribution passée')).toBeInTheDocument()
    expect(screen.queryByText('Collecte à venir')).not.toBeInTheDocument()
  })
})
