import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import { useDistributions } from "@/features/distributions/hooks/use-distributions";
import DistributionTable from "@/features/distributions/components/distribution-table";
import DistributionDialog from "@/features/distributions/components/distribution-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  Distribution,
  DistributionListItem,
} from "@/features/distributions/types";
import { useLocale, useTranslations } from "@/i18n";

export default function DistributionsPage() {
  const t = useTranslations("distributions");
  const locale = useLocale();
  const {
    data,
    loading,
    error,
    reload,
    status,
    setStatus,
    statuses,
    stocks,
    beneficiaries,
    beneficiaryNames: additionalBeneficiaryNames,
    detail,
    detailLoading,
    detailError,
    openDetail,
    canManage,
    canPerformStockActions,
    create,
    update,
    stockOut,
    confirm,
    cancel,
  } = useDistributions();
  const { showToast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editing, setEditing] = useState<Distribution | null>(null);
  const beneficiaryNameById = new Map(
    beneficiaries.map((beneficiary) => [
      beneficiary.id_ben_file,
      `${beneficiary.beneficiary.firstname} ${beneficiary.beneficiary.lastname}`.trim(),
    ]),
  );
  Object.entries(additionalBeneficiaryNames).forEach(([id, name]) => {
    beneficiaryNameById.set(id, name);
  });
  const stockTitleById = new Map(
    stocks.map((stock) => [stock.id_stock, stock.title]),
  );
  const detailBeneficiary = detail
    ? beneficiaryNameById.get(detail.id_ben_file)
    : undefined;
  const statusKeys: Record<string, string> = {
    Planned: "planned",
    Exited: "stockExited",
    Delivered_confirmed: "delivered",
    Canceled: "canceled",
  };
  const statusLabel = (value: string) => {
    const key = statusKeys[value];
    return key ? t(`statuses.${key}`) : value;
  };

  const showDetail = (row: DistributionListItem) => {
    setDetailOpen(true);
    void openDetail(row.id_distribution);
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
      showToast({
        type: "error",
        message: caught instanceof Error ? caught.message : errorMessage,
      });
    }
  };

  const openEdit = async (row: DistributionListItem) => {
    const full = await openDetail(row.id_distribution);
    if (full) {
      setEditing(full);
      setFormOpen(true);
    }
  };

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
        action={
          canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              {t("actions.create")}
            </Button>
          ) : undefined
        }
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
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label={t("filters.status")}
        >
          <option value="all">{t("filters.allStatuses")}</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {statusLabel(item)}
            </option>
          ))}
        </select>
      </div>
      <DistributionTable
        rows={data}
        beneficiaryNames={beneficiaryNameById}
        loading={loading}
        canPerformStockActions={canPerformStockActions}
        onDetail={showDetail}
        onEdit={(row) => void openEdit(row)}
        onStockOut={(row) => {
          if (window.confirm(t("confirm.stockOut"))) {
            void runAction(
              () => stockOut(row.id_distribution),
              t("feedback.stockOutSuccess"),
              t("feedback.stockOutError"),
            );
          }
        }}
        onConfirm={(row) => {
          if (window.confirm(t("confirm.confirmDelivery"))) {
            void runAction(
              () => confirm(row.id_distribution),
              t("feedback.confirmSuccess"),
              t("feedback.confirmError"),
            );
          }
        }}
        onCancel={(row) => {
          if (window.confirm(t("confirm.cancel"))) {
            void runAction(
              () => cancel(row.id_distribution),
              t("feedback.cancelSuccess"),
              t("feedback.cancelError"),
            );
          }
        }}
      />

      <DistributionDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        distribution={editing}
        beneficiaries={beneficiaries}
        stocks={stocks}
        onSave={async (payload) => {
          if (editing) {
            await update(editing.id_distribution, payload);
            showToast({
              type: "success",
              message: t("feedback.updateSuccess"),
            });
          } else {
            await create(payload as never);
            showToast({
              type: "success",
              message: t("feedback.createSuccess"),
            });
          }
        }}
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("detail.title")}</DialogTitle>
            <DialogDescription>{t("detail.description")}</DialogDescription>
          </DialogHeader>

          {detailLoading && <p role="status">{t("feedback.loading")}</p>}
          {detailError && (
            <p role="alert" className="text-sm text-red-600">
              {detailError}
            </p>
          )}

          {detail && !detailLoading && (
            <div className="space-y-4">
              <p className="text-sm">
                <strong>{t("detail.beneficiary")} :</strong>{" "}
                {detailBeneficiary ?? t("detail.beneficiaryUnavailable")}
              </p>
              <p className="text-sm">
                <strong>{t("detail.date")} :</strong>{" "}
                {detail.distribution_date
                  ? new Date(detail.distribution_date).toLocaleString(locale)
                  : t("detail.dateUndefined")}
              </p>
              <p className="text-sm">
                <strong>{t("detail.status")} :</strong>{" "}
                {statusLabel(detail.status)}
              </p>

              {detail.lines.length === 0 ? (
                <p className="text-sm text-gray-500">{t("detail.noLines")}</p>
              ) : (
                <div className="divide-y rounded-lg border">
                  {detail.lines.map((line) => (
                    <div
                      key={line.id_distribution_line}
                      className="px-4 py-3 text-sm"
                    >
                      {stockTitleById.get(line.id_stock) ??
                        t("detail.stockUnavailable")}{" "}
                      — {t("detail.quantity")}{" "}
                      {Number(line.quantity).toLocaleString(locale)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
