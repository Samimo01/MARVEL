import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  closeCampaign,
  deleteCampaign,
  listCampaigns,
  publishCampaign,
  createCampaign,
  updateCampaign,
  deactivateCampaign,
  getCampaign,
  getCampaignDonations,
  getCampaignGauge,
} from "@/features/campaigns/api";

import type { CampaignPayload } from "@/features/campaigns/types";
import { useSession } from "@/app/auth/session-context";
import { ROLE } from "@/app/auth/permissions";

export function useCampaigns() {
  const resource = useAsyncResource(listCampaigns);
  const { roles } = useSession();

  const canManage =
    roles.includes(ROLE.administrator) || roles.includes(ROLE.collection);

  const rows = (resource.data ?? []).map((campaign) => ({
    ...campaign,
    canPublish: canManage && campaign.status === "Draft",
    canClose:
      canManage &&
      campaign.status !== "closed" &&
      campaign.status !== "Invisible",
    canDeactivate: canManage && campaign.status !== "Invisible",
    canEdit: canManage,
  }));

  return {
    ...resource,
    rows,
    publish: async (id: string) => {
      await publishCampaign(id);
      await resource.reload();
    },
    close: async (id: string) => {
      await closeCampaign(id);
      await resource.reload();
    },
    remove: async (id: string) => {
      await deleteCampaign(id);
      await resource.reload();
    },
    create: async (payload: CampaignPayload) => {
      await createCampaign(payload);
      await resource.reload();
    },
    update: async (id: string, payload: CampaignPayload) => {
      await updateCampaign(id, payload);
      await resource.reload();
    },
    deactivate: async (id: string) => {
      await deactivateCampaign(id);
      await resource.reload();
    },
    getDetail: getCampaign,
    getGauge: getCampaignGauge,
    getDonations: getCampaignDonations,
  };
}
