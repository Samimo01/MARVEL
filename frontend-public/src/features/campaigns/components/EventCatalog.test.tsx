import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { fetchPublicCampaigns, fetchPublicEvents } from '@/features/campaigns/api.ts'
import EventCatalog from '@/features/campaigns/components/EventCatalog.tsx'

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchPublicCampaigns: vi.fn(),
  fetchPublicEvents: vi.fn(),
}))

describe('EventCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fetchPublicEvents).mockResolvedValue([
      {
        id_event: 'upcoming-event',
        id_campaign: 'campaign-from-api',
        title: 'Collecte de quartier',
        description: 'Une collecte organisée par les bénévoles.',
        expected_donation_types: 'Nature',
        event_at: '2099-12-29T10:00:00.000Z',
        place: 'Alger Centre',
        goal: '125000.00',
        created_at: '',
        updated_at: '',
      },
      {
        id_event: 'past-event',
        id_campaign: 'campaign-from-api',
        title: 'Distribution passée',
        description: null,
        expected_donation_types: null,
        event_at: '2000-01-01T10:00:00.000Z',
        place: null,
        goal: null,
        created_at: '',
        updated_at: '',
      },
    ])
    vi.mocked(fetchPublicCampaigns).mockResolvedValue([
      {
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
      },
    ])
  })

  it('shows backend event information without requiring an event image', async () => {
    render(
      <MemoryRouter>
        <EventCatalog />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Collecte de quartier' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Alger Centre')).toBeInTheDocument()
    expect(screen.getByText('Dons en nature')).toBeInTheDocument()
    expect(screen.getByText(/125\s000,00 Da/)).toBeInTheDocument()
    expect(await screen.findByText('Campagne : Campagne hivernale')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: "Consulter l'événement Collecte de quartier" }),
    ).toHaveAttribute('href', '/evenements/upcoming-event')
    expect(document.querySelector('img')?.getAttribute('src')).toContain(
      'photo-1628717341663-0007b0ee2597',
    )
    expect(
      screen
        .getByRole('link', { name: "Consulter l'événement Collecte de quartier" })
        .querySelector('img'),
    ).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Terminés/ }))

    expect(
      await screen.findByRole('heading', { name: 'Distribution passée' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Collecte de quartier' }),
    ).not.toBeInTheDocument()
  })
})
