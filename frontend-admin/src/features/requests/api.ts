import { apiOpenDocument, apiRequest } from "@/app/api-client";
import type {
  ProcessingRequestListResponse,
  RequestDetail,
  RequestStatus,
  RequestType,
} from "@/features/requests/types";

export const listProcessingRequests = (filters: {
  type?: RequestType;
  status?: RequestStatus;
  date_from?: string;
  date_to?: string;
  page: number;
  page_size: number;
}) =>
  apiRequest<ProcessingRequestListResponse>("/requests", {
    query: filters,
  });

export const getRequestDetail = (id: string) =>
  apiRequest<RequestDetail>(`/requests/${id}`);

export const reviewRequest = (id: string) =>
  apiRequest<RequestDetail>(`/requests/${id}/review`, {
    method: "PATCH",
  });

export const approveRequest = (id: string) =>
  apiRequest<RequestDetail>(`/requests/${id}/approve`, {
    method: "POST",
  });

export const rejectRequest = (id: string, reason: string) =>
  apiRequest<RequestDetail>(`/requests/${id}/reject`, {
    method: "POST",
    body: { reason },
  });

export const requestComplement = (id: string, reason: string) =>
  apiRequest<RequestDetail>(`/requests/${id}/request-complement`, {
    method: "POST",
    body: { reason },
  });

export const openSupportingDocument = (requestId: string, documentId: string) =>
  apiOpenDocument(`/requests/${requestId}/documents/${documentId}`);
