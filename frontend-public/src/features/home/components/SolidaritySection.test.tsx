import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Campaign, PublicEvent } from '@/features/campaigns/types.ts'
import SolidaritySection from '@/features/home/components/SolidaritySection.tsx'

const mocks = vi.hoisted(() => ({
  useCampaigns: vi.fn(),
  fetchPublicEvents: vi.fn(),
}))

vi.mock('@/features/campaigns/hooks/useCampaigns.ts', () => ({
  useCampaigns: mocks.useCampaigns,
}))

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchPublicEvents: mocks.fetchPublicEvents,
}))

function createCampaign(overrides: Partial<Campaign>): Campaign {
  return {
    id_campaign: 'campaign-id',
    title: 'Campagne',
    description: null,
    goal: 100,
    collected_amount: 0,
    start_at: null,
    finish_at: null,
    categories: null,
    image_url: null,
    status: 'In_progress',
    progress_percent: 0,
    ...overrides,
  }
}

function createEvent(title: string, eventAt: string): PublicEvent {
  return {
    id_event: title,
    id_campaign: 'campaign-id',
    title,
    description: null,
    expected_donation_types: null,
    event_at: eventAt,
    place: null,
    goal: null,
    created_at: eventAt,
    updated_at: eventAt,
  }
}

function renderSection() {
  return render(
    <MemoryRouter>
      <SolidaritySection />
    </MemoryRouter>,
  )
}

describe('SolidaritySection featured campaign', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchPublicEvents.mockResolvedValue([])
  })

  it('features the closest campaign to its goal without featuring completed ones', () => {
    mocks.useCampaigns.mockReturnValue({
      status: 'success',
      data: [
        createCampaign({
          id_campaign: 'completed',
          title: 'Campagne terminée',
          goal: 100,
          collected_amount: 100,
        }),
        createCampaign({
          id_campaign: 'lower-progress',
          title: 'Progression inférieure',
          goal: 100,
          collected_amount: 96,
        }),
        createCampaign({
          id_campaign: 'highest-progress',
          title: 'Presque terminée',
          goal: 1000,
          collected_amount: 970,
        }),
        createCampaign({
          id_campaign: 'invalid-goal',
          title: 'Sans objectif',
          goal: 0,
          collected_amount: 0,
        }),
      ],
    })

    renderSection()

    expect(screen.getByRole('heading', { name: 'Presque terminée' })).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Campagne terminée' }),
    ).not.toBeInTheDocument()
  })

  it('shows the default card when no campaign is below its goal', () => {
    mocks.useCampaigns.mockReturnValue({
      status: 'success',
      data: [
        createCampaign({
          title: 'Campagne terminée',
          goal: 100,
          collected_amount: 100,
        }),
      ],
    })

    renderSection()

    expect(
      screen.getByRole('heading', {
        name: 'La solidarité commence par un geste.',
      }),
    ).toBeInTheDocument()
  })

  it('links each action to its page and omits the redundant donation card', async () => {
    mocks.useCampaigns.mockReturnValue({
      status: 'success',
      data: [createCampaign({ id_campaign: 'featured-campaign' })],
    })

    renderSection()

    expect(
      screen.getByRole('link', { name: 'Découvrir la campagne' }),
    ).toHaveAttribute('href', '/campagnes/featured-campaign')
    expect(
      screen.getByRole('link', { name: 'Proposer un don' }),
    ).toHaveAttribute('href', '/don')
    expect(
      screen.getByRole('link', { name: 'Découvrir les événements' }),
    ).toHaveAttribute('href', '/evenements')
    expect(
      screen.getByRole('link', { name: 'Demander une aide' }),
    ).toHaveAttribute('href', '/auth?mode=register')
    expect(
      screen.queryByText('Chaque don trouve sa place.'),
    ).not.toBeInTheDocument()
  })

  it('shows the nearest future event and ignores past events', async () => {
    const now = Date.now()
    const nearestDate = new Date(now + 24 * 60 * 60 * 1000).toISOString()
    const laterDate = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString()
    const pastDate = new Date(now - 24 * 60 * 60 * 1000).toISOString()

    mocks.useCampaigns.mockReturnValue({
      status: 'success',
      data: [],
    })
    mocks.fetchPublicEvents.mockResolvedValue([
      createEvent('Collecte plus tard', laterDate),
      createEvent('Collecte la plus proche', nearestDate),
      createEvent('Collecte passée', pastDate),
    ])

    renderSection()

    expect(
      await screen.findByRole('heading', { name: 'Collecte la plus proche' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Collecte plus tard' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(
        new Intl.DateTimeFormat('fr-DZ', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(new Date(nearestDate)),
      ),
    ).toBeInTheDocument()
  })
})
