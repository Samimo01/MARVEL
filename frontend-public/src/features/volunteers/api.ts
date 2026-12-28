import { apiGet, apiRequest } from '@/lib/api-client.ts'
import type {
  MissionRegistrationResponse,
  PublicMission,
  VolunteerMissionSignIn,
} from '@/features/volunteers/types.ts'

export function fetchPublicMissions(): Promise<PublicMission[]> {
  return apiGet<PublicMission[]>('/catalogue/missions')
}

export function registerForMission(
  missionId: string,
): Promise<MissionRegistrationResponse> {
  return apiRequest<MissionRegistrationResponse>(`/missions/${missionId}/sign-ins`, {
    method: 'POST',
  })
}

export function fetchMyMissionSignIns(): Promise<VolunteerMissionSignIn[]> {
  return apiGet<VolunteerMissionSignIn[]>('/volunteers/me/sign-ins')
}
