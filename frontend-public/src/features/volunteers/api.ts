import { apiGet } from '@/lib/api-client.ts'
import type { PublicMission } from '@/features/volunteers/types.ts'

export function fetchPublicMissions(): Promise<PublicMission[]> {
  return apiGet<PublicMission[]>('/catalogue/missions')
}
