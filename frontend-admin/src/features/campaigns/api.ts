import { apiRequest } from "@/app/api-client";
import type { Campaign, CampaignEvent, CampaignEventPayload } from "@/features/campaigns/types";

export const listCampaigns = () => apiRequest<Campaign[]>("/campaigns");
export const getCampaign = (id: string) =>
  apiRequest<Campaign>(`/campaigns/${id}`);
export const createCampaign = (payload: Partial<Campaign>) =>
  apiRequest<Campaign>("/campaigns", { method: "POST", body: payload });
export const updateCampaign = (id: string, payload: Partial<Campaign>) =>
  apiRequest<Campaign>(`/campaigns/${id}`, { method: "PUT", body: payload });
export const publishCampaign = (id: string) =>
  apiRequest<Campaign>(`/campaigns/${id}/publish`, { method: "POST" });
export const closeCampaign = (id: string) =>
  apiRequest<Campaign>(`/campaigns/${id}/close`, { method: "POST" });
export const deactivateCampaign = (id: string) =>
  apiRequest<Campaign>(`/campaigns/${id}/deactivate`, { method: "POST" });
export const deleteCampaign = (id: string) =>
  apiRequest<void>(`/campaigns/${id}`, { method: "DELETE" });

export const getCampaignGauge = (id: string) =>
  apiRequest<{ id_campaign: string; goal: number | null; collected: number; percentage: number }>(
    `/campaigns/${id}/gauge`,
  );
export const getCampaignDonations = (id: string) =>
  apiRequest<
    {
      id_don_f: string;
      amount: number;
      status: string;
      created_at: string;
      is_anonymous: boolean;
    }[]
  >(`/campaigns/${id}/donations`);

export const listEvents = (idCampaign?: string) =>
  apiRequest<CampaignEvent[]>("/events", {
    query: { id_campaign: idCampaign },
  });

export const createEvent = (campaignId: string, payload: CampaignEventPayload) =>
  apiRequest<CampaignEvent>(`/campaigns/${campaignId}/events`, {
    method: "POST",
    body: payload,
  });

export const updateEvent = (id: string, payload: Partial<CampaignEventPayload>) =>
  apiRequest<CampaignEvent>(`/events/${id}`, {
    method: "PATCH",
    body: payload,
  });

export const deleteEvent = (id: string) =>
  apiRequest<void>(`/events/${id}`, { method: "DELETE" });
