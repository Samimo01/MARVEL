import { apiGet } from '@/lib/api-client.ts'
import type {
  Campaign,
  PublicEvent,
} from '@/features/campaigns/types.ts'

export function fetchPublicCampaigns(): Promise<Campaign[]> {
  return apiGet<Campaign[]>('/catalog/campaigns')
}

export function fetchPublicEvents(): Promise<PublicEvent[]> {
  return apiGet<PublicEvent[]>('/catalogue/events')
}

export function fetchPublicCampaign(
  idCampaign: string,
): Promise<Campaign> {
  return apiGet<Campaign>(`/catalog/campaigns/${idCampaign}`)
}

export function fetchCampaignEvents(
  idCampaign: string,
): Promise<PublicEvent[]> {
  return apiGet<PublicEvent[]>(
    `/catalog/campaigns/${idCampaign}/events`,
  )
}

export function fetchPublicEvent(idEvent: string): Promise<PublicEvent> {
  return apiGet<PublicEvent>(`/catalogue/events/${idEvent}`)
}