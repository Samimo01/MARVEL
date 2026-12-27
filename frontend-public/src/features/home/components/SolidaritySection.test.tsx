import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Campaign } from '@/features/campaigns/types.ts'
import SolidaritySection from '@/features/home/components/SolidaritySection.tsx'

const mocks = vi.hoisted(() => ({
  useCampaigns: vi.fn(),
}))

vi.mock('@/features/campaigns/hooks/useCampaigns.ts', () => ({
  useCampaigns: mocks.useCampaigns,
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
})
