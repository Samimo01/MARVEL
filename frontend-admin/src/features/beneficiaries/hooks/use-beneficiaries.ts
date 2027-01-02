import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/app/auth/session-context";
import { ROLE } from "@/app/auth/permissions";
import {
  closeBeneficiary,
  getBeneficiary,
  listBeneficiaries,
  updateBeneficiaryStatus,
} from "@/features/beneficiaries/api";
import type {
  BeneficiaryFile,
  BeneficiaryFileDetail,
  BeneficiaryFileListResponse,
} from "@/features/beneficiaries/types";
import { useTranslations } from "@/i18n";

export function useBeneficiaries() {
  const t = useTranslations("beneficiaries");
  const { roles } = useSession();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [response, setResponse] = useState<BeneficiaryFileListResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<BeneficiaryFileDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setResponse(
        await listBeneficiaries({
          status: status === "all" ? undefined : status,
          search: search.trim() || undefined,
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
  }, [page, search, status, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void reload(), 250);
    return () => window.clearTimeout(timeout);
  }, [reload]);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const openDetail = async (row: BeneficiaryFile) => {
    setDetailLoading(true);
    setDetailError("");
    setDetail(null);
    try {
      setDetail(await getBeneficiary(row.id_ben_file));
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

  const runMutation = async (mutation: () => Promise<unknown>) => {
    await mutation();
    await reload();
  };

  const canManage =
    roles.includes(ROLE.collection) || roles.includes(ROLE.administrator);

  return {
    data: response?.items ?? [],
    total: response?.total ?? 0,
    page: response?.page ?? page,
    pageSize: response?.page_size ?? 20,
    loading,
    error,
    reload,
    search,
    setSearch,
    status,
    setStatus,
    statuses: ["activated", "Suspended", "Closed"],
    setPage,
    canManage,
    detail,
    detailLoading,
    detailError,
    openDetail,
    updateStatus: (id: string, nextStatus: "activated" | "Suspended") =>
      runMutation(() => updateBeneficiaryStatus(id, nextStatus)),
    close: (id: string) => runMutation(() => closeBeneficiary(id)),
  };
}
