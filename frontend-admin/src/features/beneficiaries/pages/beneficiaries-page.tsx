import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { TablePagination } from "@/components/shared/table-pagination";
import { useToast } from "@/components/shared/toast-provider";
import { Input } from "@/components/ui/input";
import { useBeneficiaries } from "@/features/beneficiaries/hooks/use-beneficiaries";
import BeneficiaryTable from "@/features/beneficiaries/components/beneficiary-table";
import BeneficiaryDetailDialog from "@/features/beneficiaries/components/beneficiary-detail-dialog";
import type { BeneficiaryFile } from "@/features/beneficiaries/types";
import { useTranslations } from "@/i18n";

export default function BeneficiariesPage() {
  const t = useTranslations("beneficiaries");
  const {
    data,
    loading,
    error,
    reload,
    total,
    page,
    pageSize,
    search,
    setSearch,
    status,
    setStatus,
    statuses,
    setPage,
    canManage,
    detail,
    detailLoading,
    detailError,
    openDetail,
    updateStatus,
    close,
  } = useBeneficiaries();
  const { showToast } = useToast();
  const [detailOpen, setDetailOpen] = useState(false);

  const reportError = (caught: unknown, fallback: string) => {
    showToast({
      type: "error",
      message: caught instanceof Error ? caught.message : fallback,
    });
  };

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
    errorMessage: string,
  ) => {
    try {
      await action();
      showToast({ type: "success", message: successMessage });
    } catch (caught) {
      reportError(caught, errorMessage);
    }
  };

  const showDetail = (row: BeneficiaryFile) => {
    setDetailOpen(true);
    void openDetail(row);
  };

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void reload()}
          >
            {t("feedback.retry")}
          </button>
        </p>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("filters.search")}
          aria-label={t("filters.search")}
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label={t("filters.status")}
        >
          <option value="all">{t("filters.allStatuses")}</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {t(
                `statuses.${item === "activated" ? "active" : item === "Suspended" ? "suspended" : "closed"}`,
              )}
            </option>
          ))}
        </select>
      </div>

      <BeneficiaryTable
        rows={data}
        loading={loading}
        canManage={canManage}
        onDetail={showDetail}
        onSuspend={(row) => {
          if (window.confirm(t("confirm.suspend"))) {
            void runAction(
              () => updateStatus(row.id_ben_file, "Suspended"),
              t("feedback.suspendSuccess"),
              t("feedback.suspendError"),
            );
          }
        }}
        onReactivate={(row) => {
          if (window.confirm(t("confirm.reactivate"))) {
            void runAction(
              () => updateStatus(row.id_ben_file, "activated"),
              t("feedback.reactivateSuccess"),
              t("feedback.reactivateError"),
            );
          }
        }}
        onClose={(row) => {
          if (window.confirm(t("confirm.close"))) {
            void runAction(
              () => close(row.id_ben_file),
              t("feedback.closeSuccess"),
              t("feedback.closeError"),
            );
          }
        }}
      />

      <TablePagination
        summary={t("pagination.range", {
          from: total === 0 ? 0 : (page - 1) * pageSize + 1,
          to: Math.min(page * pageSize, total),
          total,
        })}
        previousLabel={t("pagination.previous")}
        nextLabel={t("pagination.next")}
        previousDisabled={page <= 1 || loading}
        nextDisabled={page * pageSize >= total || loading}
        onPrevious={() => setPage(page - 1)}
        onNext={() => setPage(page + 1)}
      />

      <BeneficiaryDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        detail={detail}
        loading={detailLoading}
        error={detailError}
      />
    </div>
  );
}
