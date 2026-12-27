import { apiRequest } from '@/lib/api-client.ts'
import type {
  AssociationHelpRequestPayload,
  HelpRequestResponse,
  IndividualHelpRequestPayload,
} from '@/features/requests/types.ts'

export function createIndividualHelpRequest(
  payload: IndividualHelpRequestPayload,
): Promise<HelpRequestResponse> {
  return apiRequest<HelpRequestResponse>('/requests/help/individual', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function createAssociationHelpRequest(
  payload: AssociationHelpRequestPayload,
): Promise<HelpRequestResponse> {
  return apiRequest<HelpRequestResponse>('/requests/help/association', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}
