import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'

import HelpRequestPage from '@/pages/HelpRequestPage.tsx'
import {
  createAssociationHelpRequest,
  createIndividualHelpRequest,
} from '@/features/requests/api.ts'

const authMocks = vi.hoisted(() => ({
  isAuthenticated: true,
  isLoading: false,
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => authMocks,
}))

vi.mock('@/features/requests/api.ts', () => ({
  createAssociationHelpRequest: vi.fn(),
  createIndividualHelpRequest: vi.fn(),
}))

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

describe('HelpRequestPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.isAuthenticated = true
    authMocks.isLoading = false
    vi.mocked(createIndividualHelpRequest).mockResolvedValue({
      id_help_req: 'request-1',
      status: 'Submissive',
    })

    it('keeps the hero and offers login or registration when unauthenticated', () => {
      authMocks.isAuthenticated = false

      render(
        <MemoryRouter>
          <HelpRequestPage />
        </MemoryRouter>,
      )

      expect(
        screen.getByRole('heading', { name: /Parlons de votre situation/ }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', {
          name: 'Connectez-vous pour demander une aide',
        }),
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
        'href',
        '/auth?mode=login&next=%2Fdemande-aide',
      )
      expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
        'href',
        '/auth?mode=register&next=%2Fdemande-aide',
      )
      expect(screen.queryByLabelText('Étapes de la demande d’aide')).not.toBeInTheDocument()
    })
    vi.mocked(createAssociationHelpRequest).mockResolvedValue({
      id_help_req: 'request-2',
      status: 'Submissive',
    })
  })

  it('submits the individual fields supported by the backend', async () => {
    render(
      <MemoryRouter>
        <HelpRequestPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Votre message à l’équipe' }), {
      target: { value: 'Aide alimentaire pour le foyer.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    fireEvent.change(screen.getByLabelText('Adresse'), {
      target: { value: '12 rue des Oliviers' },
    })
    fireEvent.change(screen.getByLabelText('Nombre de personnes concernées'), {
      target: { value: '4' },
    })
    fireEvent.change(screen.getByLabelText('Composition du foyer'), {
      target: { value: '2 adultes, 2 enfants' },
    })
    fireEvent.change(screen.getByLabelText('Situation professionnelle'), {
      target: { value: 'Sans emploi' },
    })
    fireEvent.change(screen.getByLabelText('Revenu mensuel (facultatif)'), {
      target: { value: '18000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Vérifier ma demande' }))

    expect(screen.getByText('Aide alimentaire pour le foyer.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))

    await waitFor(() =>
      expect(createIndividualHelpRequest).toHaveBeenCalledWith({
        nature_need: 'Aide alimentaire pour le foyer.',
        address: '12 rue des Oliviers',
        number_of_people: 4,
        household_composition: '2 adultes, 2 enfants',
        employment_status: 'Sans emploi',
        income: 18000,
      }),
    )
    expect(createAssociationHelpRequest).not.toHaveBeenCalled()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Votre demande a bien été envoyée.',
    )
  })

  it('submits association information using the association backend fields', async () => {
    render(
      <MemoryRouter>
        <HelpRequestPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('radio', { name: /Association/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Soutiens publics actuels' }), {
      target: { value: 'Aucune subvention annuelle.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(screen.getByText('Aucune subvention annuelle.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nom de l’association'), {
      target: { value: 'Entraide Kabylie' },
    })
    fireEvent.change(screen.getByLabelText('Numéro d’enregistrement'), {
      target: { value: '06-2021-4418' },
    })
    fireEvent.change(screen.getByLabelText('Nom du représentant'), {
      target: { value: 'Karim Benali' },
    })
    fireEvent.change(screen.getByLabelText('Fonction du représentant'), {
      target: { value: 'Président' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Vérifier ma demande' }))
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))

    await waitFor(() =>
      expect(createAssociationHelpRequest).toHaveBeenCalledWith({
        denomination: 'Entraide Kabylie',
        registration_number: '06-2021-4418',
        representative_name: 'Karim Benali',
        representative_role: 'Président',
        public_support: 'Aucune subvention annuelle.',
      }),
    )
    expect(createIndividualHelpRequest).not.toHaveBeenCalled()
  })
})
