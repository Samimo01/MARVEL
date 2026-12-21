import { apiRequest } from "@/app/api-client";
import type {
  Mission,
  MissionPayload,
  MissionSignIn,
} from "@/features/missions/types";
export const listMissions = () => apiRequest<Mission[]>("/missions");
export const getMission = (id: string) =>
  apiRequest<Mission>(`/missions/${id}`);
export const listMissionSignIns = (id: string) =>
  apiRequest<MissionSignIn[]>(`/missions/${id}/sign-ins`);
export const setMissionSignInValidation = (
  missionId: string,
  userId: string,
  isValidated: boolean,
) =>
  apiRequest<MissionSignIn>(
    `/missions/${missionId}/sign-ins/${userId}/validation`,
    { method: "PATCH", body: { is_validated: isValidated } },
  );
export const createMission = (payload: MissionPayload) =>
  apiRequest<Mission>("/missions", { method: "POST", body: payload });
export const updateMission = (id: string, payload: Partial<MissionPayload>) =>
  apiRequest<Mission>(`/missions/${id}`, { method: "PUT", body: payload });
export const publishMission = (id: string) =>
  apiRequest<Mission>(`/missions/${id}/publish`, { method: "POST" });
export const completeMission = (id: string) =>
  apiRequest<Mission>(`/missions/${id}/complete`, { method: "POST" });
export const cancelMission = (id: string) =>
  apiRequest<Mission>(`/missions/${id}/cancel`, { method: "POST" });
export const deleteMission = (id: string) =>
  apiRequest<void>(`/missions/${id}`, { method: "DELETE" });
