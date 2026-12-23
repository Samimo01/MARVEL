import { fireEvent, render, screen } from '@testing-library/react'

import FinancialDonationForm from '@/features/donations/components/FinancialDonationForm.tsx'
import type { Campaign } from '@/features/campaigns/types.ts'

const campaigns: Campaign[] = [
  {
    id_campaign: 'campaign-1',
    title: 'Une campagne',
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
]

describe('FinancialDonationForm', () => {
  it('sends the campaign, Da amount and anonymity choice to the API handler', () => {
    const onSubmit = vi.fn()
    render(
      <FinancialDonationForm
        campaigns={campaigns}
        campaignsLoading={false}
        campaignsError={null}
        pending={false}
        error={null}
        onSubmit={onSubmit}
      />,
    )

    fireEvent.change(screen.getByLabelText('Campagne à soutenir'), {
      target: { value: 'campaign-1' },
    })
    fireEvent.change(screen.getByLabelText('Montant personnalisé en Da'), {
      target: { value: '1500' },
    })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Valider mon don' }))

    expect(onSubmit).toHaveBeenCalledWith({
      amount: '1500',
      id_campaign: 'campaign-1',
      is_anonymous: true,
    })
  })
})
