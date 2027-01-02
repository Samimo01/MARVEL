
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'

import MissionsPage from '@/pages/MissionsPage.tsx'

const mocks = vi.hoisted(() => ({
  createVolunteerRequest: vi.fn(),
  fetchMyMissionSignIns: vi.fn(),
  fetchMyRequests: vi.fn(),
  fetchPublicMissions: vi.fn(),
  registerForMission: vi.fn(),
  refreshSession: vi.fn(),
  roles: [] as string[],
}))

vi.mock('@/features/volunteers/api.ts', () => ({
  fetchMyMissionSignIns: mocks.fetchMyMissionSignIns,
  fetchPublicMissions: mocks.fetchPublicMissions,
  registerForMission: mocks.registerForMission,
}))

vi.mock('@/features/requests/api.ts', () => ({
  createVolunteerRequest: mocks.createVolunteerRequest,
  fetchMyRequests: mocks.fetchMyRequests,
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isLoading: false,
    roles: mocks.roles,
    refreshSession: mocks.refreshSession,
  }),
}))

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

const mission = {
  id_mission: 'mission-1',
  title: 'Préparer une collecte alimentaire',
  start_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  finish_at: null,
  seat_number: 4,
  required_skills: ['Organisation'],
  status: 'Published',
  place: 'Alger',
  remaining_seats: 4,
}

describe('MissionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.roles = ['Volunteer']
    mocks.fetchPublicMissions.mockResolvedValue([mission])
    mocks.fetchMyMissionSignIns.mockResolvedValue([])
    mocks.fetchMyRequests.mockResolvedValue({ volunteer_requests: [] })
    mocks.registerForMission.mockResolvedValue({
      message: 'Votre inscription est acceptée.',
      sign_in: {
        id_mission: mission.id_mission,
        is_validated: true,
        is_canceled: false,
      },
    })
  })

  it('shows mission details and registers the active volunteer', async () => {
    render(
      <MemoryRouter>
        <MissionsPage />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Préparer une collecte alimentaire',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('4 places')).toBeInTheDocument()

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'M’inscrire à cette mission',
      }),
    )

    await waitFor(() =>
      expect(mocks.registerForMission).toHaveBeenCalledWith('mission-1'),
    )

    expect(
      await screen.findByText('Vous êtes inscrit à cette mission.'),
    ).toBeInTheDocument()
  })

  it('lets a signed-in user submit a volunteer application before registering', async () => {
    mocks.roles = []

    mocks.createVolunteerRequest.mockResolvedValue({
      id_volunt_req: 'request-1',
      status: 'Submissive',
      request_at: '2026-01-01T00:00:00Z',
      reason: null,
    })

    render(
      <MemoryRouter>
        <MissionsPage />
      </MemoryRouter>,
    )

    fireEvent.change(await screen.findByLabelText('Vos disponibilités'), {
      target: { value: 'Les samedis matin' },
    })

    fireEvent.change(
      screen.getByLabelText('Pourquoi souhaitez-vous devenir bénévole ?'),
      {
        target: {
          value: 'Je souhaite aider les familles de mon quartier.',
        },
      },
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Envoyer ma demande de bénévolat',
      }),
    )

    await waitFor(() =>
      expect(mocks.createVolunteerRequest).toHaveBeenCalledWith({
        availability: 'Les samedis matin',
        motivations: 'Je souhaite aider les familles de mon quartier.',
        skills: undefined,
      }),
    )

    expect(
      await screen.findByText('Votre demande est en cours de traitement.'),
    ).toBeInTheDocument()

    expect(mocks.registerForMission).not.toHaveBeenCalled()
  })
})
