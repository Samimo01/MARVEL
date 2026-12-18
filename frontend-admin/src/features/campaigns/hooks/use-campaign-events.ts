import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  createEvent,
  deleteEvent,
  listCampaigns,
  listEvents,
  updateEvent,
} from "@/features/campaigns/api";
import type { CampaignEventPayload } from "@/features/campaigns/types";

async function loadCampaignEvents() {
  const [events, campaigns] = await Promise.all([listEvents(), listCampaigns()]);
  return {
    events,
    campaignOptions: campaigns.map(({ id_campaign, title }) => ({
      id_campaign,
      title,
    })),
  };
}

export function useCampaignEvents() {
  const resource = useAsyncResource(loadCampaignEvents);

  return {
    ...resource,
    events: resource.data?.events ?? [],
    campaignOptions: resource.data?.campaignOptions ?? [],
    create: async (campaignId: string, payload: CampaignEventPayload) => {
      await createEvent(campaignId, payload);
      await resource.reload();
    },
    update: async (id: string, payload: CampaignEventPayload) => {
      await updateEvent(id, payload);
      await resource.reload();
    },
    remove: async (id: string) => {
      await deleteEvent(id);
      await resource.reload();
    },
  };
}
