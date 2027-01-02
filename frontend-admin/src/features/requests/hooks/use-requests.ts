import { useCallback, useEffect, useState } from "react";
import {
  approveRequest,
  getRequestDetail,
  listProcessingRequests,
  rejectRequest,
  requestComplement,
  reviewRequest,
} from "@/features/requests/api";
import type {
  ProcessingRequestListItem,
  ProcessingRequestListResponse,
  RequestDetail,
  RequestStatus,
  RequestType,
} from "@/features/requests/types";
import { useTranslations } from "@/i18n";

export function requestId(item: ProcessingRequestListItem | RequestDetail) {
  const request = item.request;
  return "id_help_req" in request ? request.id_help_req : request.id_volunt_req;
}

export function useRequests() {
  const t = useTranslations("requests");
  const [data, setData] = useState<ProcessingRequestListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestType, setRequestType] = useState<RequestType | "all">("all");
  const [status, setStatus] = useState<RequestStatus | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<RequestDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await listProcessingRequests({
          type: requestType === "all" ? undefined : requestType,
          status: status === "all" ? undefined : status,
          date_from: dateFrom ? `${dateFrom}T00:00:00` : undefined,
          date_to: dateTo ? `${dateTo}T23:59:59` : undefined,
          page,
          page_size: 20,
        }),
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : t("feedback.listLoadError"),
      );
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, page, requestType, status, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void reload(), 200);
    return () => window.clearTimeout(timeout);
  }, [reload]);

  useEffect(() => {
    setPage(1);
  }, [requestType, status, dateFrom, dateTo]);

  const openDetail = async (id: string) => {
    setDetail(null);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetail(await getRequestDetail(id));
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : t("feedback.detailLoadError"),
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const performAction = async (action: () => Promise<RequestDetail>) => {
    setActionLoading(true);
    setError("");
    try {
      setDetail(await action());
      await reload();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : t("feedback.actionError");
      setError(message);
      throw caught;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? page,
    pageSize: data?.page_size ?? 20,
    loading,
    error,
    reload,
    requestType,
    setRequestType,
    status,
    setStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    setPage,
    detail,
    detailLoading,
    detailError,
    actionLoading,
    openDetail,
    review: (id: string) => performAction(() => reviewRequest(id)),
    approve: (id: string) => performAction(() => approveRequest(id)),
    reject: (id: string, reason: string) =>
      performAction(() => rejectRequest(id, reason)),
    requestComplement: (id: string, reason: string) =>
      performAction(() => requestComplement(id, reason)),
  };
}
