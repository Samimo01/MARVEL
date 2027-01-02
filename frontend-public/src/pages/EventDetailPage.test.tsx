import type { ReactNode } from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import EventDetailPage from '@/pages/EventDetailPage.tsx'
import { fetchPublicCampaign, fetchPublicEvent } from '@/features/campaigns/api.ts'

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    isLoading: false,
    roles: [],
  }),
}))

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchPublicCampaign: vi.fn(),
  fetchPublicEvent: vi.fn(),
}))

describe('EventDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    vi.mocked(fetchPublicEvent).mockResolvedValue({
      id_event: 'event-from-api',
      id_campaign: 'campaign-from-api',
      title: 'Collecte de quartier',
      description: 'Une collecte organisée par les bénévoles.',
      expected_donation_types: 'Nature',
      event_at: '2099-12-29T10:00:00.000Z',
      place: 'Alger Centre',
      goal: '125000.00',
      created_at: '',
      updated_at: '',
    })

    vi.mocked(fetchPublicCampaign).mockResolvedValue({
      id_campaign: 'campaign-from-api',
      title: 'Campagne hivernale',
      description: null,
      goal: 200000,
      collected_amount: 3500,
      start_at: null,
      finish_at: null,
      categories: null,
      image_url: null,
      status: 'In_progress',
      progress_percent: 2,
    })
  })

  it('renders backend event details and links donations to its campaign without an event image', async () => {
    render(
      <MemoryRouter initialEntries={['/evenements/event-from-api']}>
        <Routes>
          <Route path="/evenements/:id_event" element={<EventDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Collecte de quartier' }),
    ).toBeInTheDocument()

    expect(
      within(
        screen.getByRole('region', {
          name: 'Une action solidaire, concrètement.',
        }),
      ).getByText('Une collecte organisée par les bénévoles.'),
    ).toBeInTheDocument()

    expect(
      within(
        screen.getByRole('region', { name: 'Informations pratiques' }),
      ).getByText('Alger Centre'),
    ).toBeInTheDocument()

    expect(screen.getByText('Dons en nature')).toBeInTheDocument()
    expect(screen.getByText(/125\s000,00 Da/)).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: /Soutenir l’événement/ }),
    ).toHaveAttribute('href', '/don?campaign=campaign-from-api')

    expect(
      screen.getByRole('link', { name: 'Voir la campagne' }),
    ).toHaveAttribute('href', '/campagnes/campaign-from-api')

    expect(document.querySelector('img')).not.toBeInTheDocument()
  })

  it('keeps the event available when its associated campaign cannot be loaded', async () => {
    vi.mocked(fetchPublicCampaign).mockRejectedValue(
      new Error('Campaign unavailable'),
    )

    render(
      <MemoryRouter initialEntries={['/evenements/event-from-api']}>
        <Routes>
          <Route path="/evenements/:id_event" element={<EventDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Collecte de quartier' }),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('heading', { name: 'Campagne hivernale' }),
    ).not.toBeInTheDocument()

    expect(screen.getByText('Lieu')).toBeInTheDocument()
  })
})
