import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import DonationPage from '@/features/donations/DonationPage.tsx'
import {
  createFinancialDonation,
  createNaturalDonation,
  getFinancialPaymentStatus,
  initiateFinancialPayment,
  listActiveObjectTypes,
} from '@/features/donations/api.ts'
import { fetchPublicCampaigns } from '@/features/campaigns/api.ts'

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false }),
}))

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('@/features/donations/api.ts', () => ({
  createFinancialDonation: vi.fn(),
  createNaturalDonation: vi.fn(),
  downloadFinancialReceipt: vi.fn(),
  getFinancialDonation: vi.fn(),
  getFinancialPaymentStatus: vi.fn(),
  getNaturalDonation: vi.fn(),
  initiateFinancialPayment: vi.fn(),
  listActiveObjectTypes: vi.fn(),
  listMyFinancialDonations: vi.fn(),
  listMyNaturalDonations: vi.fn(),
  uploadNaturalDonationItemImage: vi.fn(),
}))

vi.mock('@/features/campaigns/api.ts', () => ({
  fetchPublicCampaigns: vi.fn(),
}))

describe('DonationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fetchPublicCampaigns).mockResolvedValue([
      {
        id_campaign: 'campaign-1',
        title: 'Campagne solidaire',
        description: null,
        goal: 10000,
        collected_amount: 0,
        start_at: null,
        finish_at: null,
        categories: null,
        image_url: null,
        status: 'Active',
        progress_percent: 0,
      },
    ])
    vi.mocked(listActiveObjectTypes).mockResolvedValue([])
    vi.mocked(createNaturalDonation).mockResolvedValue({
      id_don_n: 'natural-1',
      recovery_mode: 'Deposit',
      collection_address: null,
      status: 'Declare',
      refusal_reason: null,
      validated_by: null,
      planned_by: null,
      received_by: null,
      validated_at: null,
      planned_at: null,
      received_at: null,
      created_at: '2026-01-01T12:00:00Z',
      id_user: 'user-1',
      id_campaign: null,
      id_collect: null,
      items: [
        {
          id_don_n: 'natural-1',
          id_nat: 'item-1',
          id_object: 'object-1',
          description: null,
          declared_quantity: '2',
          declared_state: 'Good',
          image_url: null,
          received_quantity: null,
          received_state: null,
          is_compliant: null,
          non_compliant_reason: null,
          id_stock: null,
        },
      ],
    })
    vi.mocked(createFinancialDonation).mockResolvedValue({
      id_don_f: 'donation-1',
      is_anonymous: false,
      amount: '1000.00',
      status: 'Pending',
      failure_reason: null,
      reference_payment: null,
      paid_at: null,
      created_at: '2026-01-01T12:00:00Z',
      id_user: 'user-1',
      id_campaign: 'campaign-1',
      id_ben_file: null,
    })
    vi.mocked(initiateFinancialPayment).mockResolvedValue({
      id_don_f: 'donation-1',
      payment_url: 'https://mock-payment-gateway.com/pay/donation-1',
      message: 'Session de paiement ouverte.',
    })
    vi.mocked(getFinancialPaymentStatus).mockResolvedValue({
      id_don_f: 'donation-1',
      status: 'Success',
      reference_payment: 'PAY-12345678',
      paid_at: '2026-01-01T12:00:00Z',
    })
  })

  it('guides a financial donation through the campaign, amount, account, and review steps', async () => {
    render(
      <MemoryRouter>
        <DonationPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Comment souhaitez-vous donner ?' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'Faites défiler pour choisir votre type de don',
      }),
    ).toHaveAttribute('href', '#donation-wizard')
    expect(
      screen.queryByRole('heading', { name: 'Par où commencer ?' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choisissez le type de don qui vous convient',
    )
    fireEvent.click(screen.getByRole('radio', { name: /Don financier/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    fireEvent.click(await screen.findByRole('radio', { name: /Campagne solidaire/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    fireEvent.change(screen.getByLabelText('Autre montant'), {
      target: { value: '1000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    expect(screen.getByRole('heading', { name: 'Et vous ?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    expect(
      screen.getByRole('heading', { name: 'On relit, et c’est parti.' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Maintenir pour donner' }), {
      detail: 0,
    })

    expect(
      await screen.findByText(/aucun paiement réel n’a été effectué/i),
    ).toBeInTheDocument()
    const recap = screen.getByRole('complementary', {
      name: 'Récapitulatif vivant de votre don',
    })
    expect(within(recap).queryByText('Campagne solidaire')).not.toBeInTheDocument()
    expect(within(recap).getAllByText('0,00 Da')).toHaveLength(2)
    await waitFor(() =>
      expect(createFinancialDonation).toHaveBeenCalledWith({
        amount: '1000',
        id_campaign: 'campaign-1',
        is_anonymous: false,
      }),
    )
    expect(initiateFinancialPayment).toHaveBeenCalledWith('donation-1')
    expect(getFinancialPaymentStatus).toHaveBeenCalledWith('donation-1')
  })

  it('preselects a campaign passed in the donation page URL', async () => {
    render(
      <MemoryRouter initialEntries={['/don?campaign=campaign-1']}>
        <DonationPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('radio', { name: /Don financier/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(
      await screen.findByRole('radio', { name: /Campagne solidaire/i }),
    ).toBeChecked()
  })

  it('advances to the next step when a donation choice is double-clicked', async () => {
    render(
      <MemoryRouter>
        <DonationPage />
      </MemoryRouter>,
    )

    const financialMethod = screen.getByRole('radio', { name: /Don financier/i })
    fireEvent.click(financialMethod)
    fireEvent.click(financialMethod)
    fireEvent.doubleClick(financialMethod)
    expect(
      screen.getByRole('heading', { name: 'Quelle campagne soutenir ?' }),
    ).toBeInTheDocument()

    const campaign = await screen.findByRole('radio', {
      name: /Campagne solidaire/i,
    })
    fireEvent.click(campaign)
    fireEvent.click(campaign)
    fireEvent.doubleClick(campaign)
    expect(screen.getByRole('heading', { name: 'Quel montant ?' })).toBeInTheDocument()

    const suggestedAmount = screen.getByRole('radio', { name: /1.*000,00 Da/ })
    fireEvent.click(suggestedAmount)
    fireEvent.click(suggestedAmount)
    fireEvent.doubleClick(suggestedAmount)
    expect(screen.getByRole('heading', { name: 'Et vous ?' })).toBeInTheDocument()
  })

  it('submits a natural donation only after the user confirms the proposal', async () => {
    vi.mocked(listActiveObjectTypes).mockResolvedValue([
      {
        id_object: 'object-1',
        name: 'Vêtements',
        description: null,
        is_active: true,
        created_at: '2026-01-01T12:00:00Z',
        updated_at: '2026-01-01T12:00:00Z',
      },
    ])

    render(
      <MemoryRouter>
        <DonationPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('radio', { name: /Don en nature/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    await screen.findByRole('option', { name: 'Vêtements' })
    fireEvent.change(screen.getByLabelText('Catégorie'), {
      target: { value: 'object-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /J’ai compris que ma proposition sera étudiée/i,
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Maintenir pour envoyer' }), {
      detail: 0,
    })

    expect(
      await screen.findByText(/Votre proposition est en attente d’étude/i),
    ).toBeInTheDocument()
    const recap = screen.getByRole('complementary', {
      name: 'Récapitulatif vivant de votre don',
    })
    expect(within(recap).queryByText('Vêtements')).not.toBeInTheDocument()
    expect(within(recap).getAllByText('0,00 Da')).toHaveLength(2)
    expect(createNaturalDonation).toHaveBeenCalledWith({
      recovery_mode: 'Deposit',
      collection_address: null,
      items: [
        {
          id_object: 'object-1',
          declared_quantity: '1',
          declared_state: 'Good',
          description: null,
        },
      ],
    })
  })
})
