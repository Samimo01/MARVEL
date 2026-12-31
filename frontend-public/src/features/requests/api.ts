import { apiGet, apiRequest } from '@/lib/api-client.ts'
import type {
  AssociationHelpRequestPayload,
  HelpRequestResponse,
  IndividualHelpRequestPayload,
  MyRequestsResponse,
  VolunteerRequestPayload,
  VolunteerRequestResponse,
} from '@/features/requests/types.ts'

export function fetchMyRequests(): Promise<MyRequestsResponse> {
  return apiGet<MyRequestsResponse>('/requests/me')
}

export function createVolunteerRequest(
  payload: VolunteerRequestPayload,
): Promise<VolunteerRequestResponse> {
  return apiRequest<VolunteerRequestResponse>('/requests/volunteer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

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
