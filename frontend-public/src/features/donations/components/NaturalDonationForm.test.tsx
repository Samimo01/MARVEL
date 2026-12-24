import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import NaturalDonationForm from '@/features/donations/components/NaturalDonationForm.tsx'
import type { ObjectType } from '@/features/donations/types.ts'

const objectTypes: ObjectType[] = [
  {
    id_object: 'object-1',
    name: 'Vêtements',
    description: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
]

describe('NaturalDonationForm', () => {
  it('requires a collection address and sends only backend-supported fields', async () => {
    const onSubmit = vi.fn()
    render(
      <NaturalDonationForm
        objectTypes={objectTypes}
        loadingObjectTypes={false}
        objectTypesError={null}
        pending={false}
        error={null}
        onSubmit={onSubmit}
      />,
    )

    await waitFor(() =>
      expect(screen.getByLabelText('Type d’objet')).toHaveValue('object-1'),
    )
    fireEvent.click(screen.getByLabelText('Je souhaite une collecte'))
    const address = screen.getByLabelText('Adresse de collecte')
    expect(address).toBeRequired()
    fireEvent.change(address, {
      target: { value: '12 rue des Fleurs, Alger' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma proposition' }))

    expect(onSubmit).toHaveBeenCalledWith(
      {
        recovery_mode: 'Collect',
        collection_address: '12 rue des Fleurs, Alger',
        items: [
          {
            id_object: 'object-1',
            declared_quantity: '1',
            declared_state: 'Good',
            description: null,
          },
        ],
      },
      [
        expect.objectContaining({
          id_object: 'object-1',
          declared_quantity: '1',
          declared_state: 'Good',
        }),
      ],
    )
  })
})
