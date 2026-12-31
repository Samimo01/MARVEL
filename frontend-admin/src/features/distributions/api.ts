import { apiRequest } from "@/app/api-client";
import type {
  Distribution,
  DistributionCreatePayload,
  DistributionListItem,
  DistributionUpdatePayload,
} from "@/features/distributions/types";

export const listDistributions = (filters?: {
  status?: string;
  id_ben_file?: string;
  date_from?: string;
  date_to?: string;
}) =>
  apiRequest<DistributionListItem[]>("/distributions", { query: filters });

export const getDistribution = (id: string) =>
  apiRequest<Distribution>(`/distributions/${id}`);

export const createDistribution = (payload: DistributionCreatePayload) =>
  apiRequest<Distribution>("/distributions", {
    method: "POST",
    body: payload,
  });

export const updateDistribution = (
  id: string,
  payload: DistributionUpdatePayload,
) =>
  apiRequest<Distribution>(`/distributions/${id}`, {
    method: "PUT",
    body: payload,
  });

export const stockOutDistribution = (id: string) =>
  apiRequest<Distribution>(`/distributions/${id}/stock-out`, {
    method: "POST",
  });

export const confirmDistribution = (id: string) =>
  apiRequest<Distribution>(`/distributions/${id}/confirm-delivery`, {
    method: "POST",
  });

export const cancelDistribution = (id: string) =>
  apiRequest<Distribution>(`/distributions/${id}/cancel`, {
    method: "POST",
  });
