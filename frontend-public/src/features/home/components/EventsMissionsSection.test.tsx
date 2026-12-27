import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { PublicMission } from '@/features/volunteers/types.ts'
import EventsMissionsSection from '@/features/home/components/EventsMissionsSection.tsx'

const mocks = vi.hoisted(() => ({
  fetchPublicEvents: vi.fn(),
  fetchPublicMissions: vi.fn(),
}))

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchPublicEvents: mocks.fetchPublicEvents,
}))

vi.mock('@/features/volunteers/api.ts', () => ({
  fetchPublicMissions: mocks.fetchPublicMissions,
}))

function createMission(
  id: string,
  title: string,
  startAt: string,
  status = 'Published',
): PublicMission {
  return {
    id_mission: id,
    title,
    start_at: startAt,
    finish_at: null,
    seat_number: 5,
    required_skills: ['Organisation'],
    status,
    place: 'Alger',
    remaining_seats: 5,
  }
}

describe('EventsMissionsSection missions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchPublicEvents.mockResolvedValue([])
  })

  it('shows only published missions with a future start date', async () => {
    const now = Date.now()
    const nearestDate = new Date(now + 24 * 60 * 60 * 1000).toISOString()
    const laterDate = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString()
    const pastDate = new Date(now - 24 * 60 * 60 * 1000).toISOString()

    mocks.fetchPublicMissions.mockResolvedValue([
      createMission('later', 'Mission publiée plus tard', laterDate),
      createMission('draft', 'Mission en brouillon', nearestDate, 'Draft'),
      createMission('past', 'Mission publiée passée', pastDate),
      createMission('nearest', 'Mission publiée la plus proche', nearestDate),
    ])

    render(
      <MemoryRouter>
        <EventsMissionsSection />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText('Mission publiée la plus proche'),
    ).toBeInTheDocument()
    expect(screen.getByText('Mission publiée plus tard')).toBeInTheDocument()
    expect(screen.queryByText('Mission en brouillon')).not.toBeInTheDocument()
    expect(screen.queryByText('Mission publiée passée')).not.toBeInTheDocument()
    expect(mocks.fetchPublicMissions).toHaveBeenCalledOnce()
  })
})
