import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  createMission,
  deleteMission,
  getMission,
  listMissionSignIns,
  listMissions,
  publishMission,
  cancelMission,
  completeMission,
  setMissionSignInValidation,
  updateMission,
} from "@/features/missions/api";
import type { MissionPayload } from "@/features/missions/types";
import { useSession } from "@/app/auth/session-context";
import { ROLE } from "@/app/auth/permissions";
export function useMissions() {
  const resource = useAsyncResource(listMissions);
  const { roles } = useSession();
  const canManage =
    roles.includes(ROLE.collection) || roles.includes(ROLE.administrator);
  const rows = (resource.data ?? []).map((mission) => ({
    ...mission,
    canManage,
    canPublish: canManage && mission.status === "Draft",
    canComplete: canManage && mission.status === "Published",
    canCancel: canManage && mission.status === "Published",
    canDelete: canManage && mission.status === "Draft",
  }));
  return {
    ...resource,
    rows,
    publish: async (id: string) => {
      await publishMission(id);
      await resource.reload();
    },
    cancel: async (id: string) => {
      await cancelMission(id);
      await resource.reload();
    },
    complete: async (id: string) => {
      await completeMission(id);
      await resource.reload();
    },
    create: async (payload: MissionPayload) => {
      await createMission(payload);
      await resource.reload();
    },
    update: async (id: string, payload: Partial<MissionPayload>) => {
      await updateMission(id, payload);
      await resource.reload();
    },
    remove: async (id: string) => {
      await deleteMission(id);
      await resource.reload();
    },
    getDetail: getMission,
    getSignIns: listMissionSignIns,
    setSignInValidation: async (
      missionId: string,
      userId: string,
      isValidated: boolean,
    ) => {
      await setMissionSignInValidation(missionId, userId, isValidated);
      await resource.reload();
      return listMissionSignIns(missionId);
    },
  };
}
