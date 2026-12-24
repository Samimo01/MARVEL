import { apiDownload, apiGet, apiRequest } from '@/lib/api-client.ts'
import type {
  FinancialDonation,
  FinancialDonationPayload,
  NaturalDonationPayload,
  NaturalDonationItem,
  NaturalDonationWithItems,
  ObjectType,
  PaymentInit,
  PaymentStatus,
} from '@/features/donations/types.ts'

export function listMyFinancialDonations(): Promise<FinancialDonation[]> {
  return apiGet<FinancialDonation[]>('/dons/me')
}

export function createFinancialDonation(
  payload: FinancialDonationPayload,
): Promise<FinancialDonation> {
  return apiRequest<FinancialDonation>('/dons/financiers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function initiateFinancialPayment(id: string): Promise<PaymentInit> {
  return apiRequest<PaymentInit>(`/dons/financiers/${id}/pay`, {
    method: 'POST',
  })
}

export function getFinancialPaymentStatus(id: string): Promise<PaymentStatus> {
  return apiGet<PaymentStatus>(`/dons/financiers/${id}/payment-status`)
}

export function getFinancialDonation(id: string): Promise<FinancialDonation> {
  return apiGet<FinancialDonation>(`/dons/${id}`)
}

export function downloadFinancialReceipt(id: string): Promise<Blob> {
  return apiDownload(`/dons/${id}/receipt`)
}

export function listActiveObjectTypes(): Promise<ObjectType[]> {
  return apiGet<ObjectType[]>('/object-types')
}

export function createNaturalDonation(
  payload: NaturalDonationPayload,
): Promise<NaturalDonationWithItems> {
  return apiRequest<NaturalDonationWithItems>('/donations/natural', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function uploadNaturalDonationItemImage(
  donationId: string,
  itemId: string,
  image: File,
): Promise<NaturalDonationItem> {
  const form = new FormData()
  form.append('image', image)
  return apiRequest<NaturalDonationItem>(
    `/donations/natural/${donationId}/items/${itemId}/image`,
    {
      method: 'POST',
      body: form,
    },
  )
}

export function listMyNaturalDonations(): Promise<NaturalDonationWithItems[]> {
  return apiGet<NaturalDonationWithItems[]>('/donations/natural/me')
}

export function getNaturalDonation(id: string): Promise<NaturalDonationWithItems> {
  return apiGet<NaturalDonationWithItems>(`/donations/natural/${id}`)
}
