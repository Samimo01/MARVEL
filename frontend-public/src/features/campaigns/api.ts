import { apiGet } from '@/lib/api-client.ts'
import type { Campaign, PublicEvent } from '@/features/campaigns/types.ts'

export function fetchPublicCampaigns(): Promise<Campaign[]> {
  return apiGet<Campaign[]>('/catalog/campaigns')
}

export function fetchPublicEvents(): Promise<PublicEvent[]> {
  return apiGet<PublicEvent[]>('/catalogue/events')
}
