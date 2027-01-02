import { useState } from "react";
import { DataLoadError } from "@/components/shared/data-load-error";
import { PageHeading } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
import { useToast } from "@/components/shared/toast-provider";
import { useNaturalDonations } from "@/features/natural-donations/hooks/use-natural-donations";
import NaturalDonationTable from "@/features/natural-donations/components/natural-donation-table";
import NaturalDonationDialog from "@/features/natural-donations/components/natural-donation-dialog";
import type { NaturalDonationDetail } from "@/features/natural-donations/types";
import { useTranslations } from "@/i18n";

export default function NaturalDonationsPage() {
  const t = useTranslations("naturalDonations");
  const { rows, loading, error, validate, reject, stockIn, reload, getDetail, planCollection, updateReception } =
    useNaturalDonations();

  const { showToast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [detail, setDetail] = useState<NaturalDonationDetail | null>(null);

  const run = async (fn: () => Promise<void>, successMessage: string) => {
    try {
      await fn();
      showToast({ type: "success", message: successMessage });
    } catch (e) {
      showToast({
        type: "error",
        message: e instanceof Error ? e.message : t("feedback.unexpected"),
      });
    }
  };

  const openDetail = async (id: string) => {
    setDialogOpen(true);
    setDialogLoading(true);
    setDialogError("");
    setDetail(null);
    try {
      setDetail(await getDetail(id));
    } catch (caught) {
      setDialogError(
        caught instanceof Error
          ? caught.message
          : t("feedback.detailLoadError"),
      );
    } finally {
      setDialogLoading(false);
    }
  };

  const closeDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) setDetail(null);
  };

  return (
    <div>
      <PageMeta title={t("meta.title")} description={t("meta.description")} />
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />

      {error && (
        <DataLoadError
          message={error}
          retryLabel={t("feedback.retry")}
          onRetry={reload}
          isRetrying={loading}
        />
      )}

      <NaturalDonationTable
        rows={rows}
        loading={loading}
        onValidate={(id) =>
          void run(() => validate(id), t("feedback.validateSuccess"))
        }
        onReject={(id) => {
          const reason = window.prompt(t("feedback.rejectPrompt"));
          if (reason)
            void run(() => reject(id, reason), t("feedback.rejectSuccess"));
        }}
        onStockIn={(id) => {
          if (window.confirm(t("feedback.confirmStockIn")))
            void run(() => stockIn(id), t("feedback.stockInSuccess"));
        }}
        onDetail={(id) => void openDetail(id)}
        onPlan={(row) => void openDetail(row.id_don_n)}
      />

      <NaturalDonationDialog
        open={dialogOpen}
        onOpenChange={closeDialog}
        detail={detail}
        loading={dialogLoading}
        error={dialogError}
        onPlan={async (plannedAt, address) => {
          if (!detail) return;
          await planCollection(detail.id_don_n, plannedAt, address);
          setDetail(await getDetail(detail.id_don_n));
        }}
        onReception={async (itemId, payload) => {
          if (!detail) return;
          await updateReception(detail.id_don_n, itemId, payload);
          setDetail(await getDetail(detail.id_don_n));
        }}
      />
    </div>
  );
}
