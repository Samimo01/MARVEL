import { DataPanel, type Column } from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { Receipt } from "@/features/receipts/types";
import { DownloadIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";
type ReceiptRow = Receipt & { canDownload: boolean };

export default function ReceiptTable({
  rows,
  loading,
  onOpen,
}: {
  rows: ReceiptRow[];
  loading: boolean;
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("receipts");
  const locale = useLocale();
  const statusLabels: Record<string, string> = {
    success: t("statuses.success"),
    pending: t("statuses.pending"),
    failure: t("statuses.failure"),
    failed: t("statuses.failure"),
  };
  const columns: Column<ReceiptRow>[] = [
    {
      key: "id_don_f",
      label: t("table.donationReference"),
      render: (row) => <span className="font-mono text-xs">{row.id_don_f}</span>,
    },
    {
      key: "is_anonymous",
      label: t("table.donor"),
      render: (row) =>
        row.is_anonymous ? t("donor.anonymous") : t("donor.identified"),
    },
    {
      key: "amount",
      label: t("table.amount"),
      render: (row) =>
        `${Number(row.amount).toLocaleString(locale)} ${t("currency")}`,
    },
    {
      key: "paid_at",
      label: t("table.paidAt"),
      render: (row) => row.paid_at
        ? new Date(row.paid_at).toLocaleDateString(locale)
        : "—",
    },
    {
      key: "status",
      label: t("table.status"),
      render: (row) => statusLabels[row.status.toLowerCase()] ?? row.status,
    },
    {
      key: "actions",
      label: t("table.receipt"),
      render: (row) => (
        <TableActions
          actions={[
            {
              label: t("actions.openPdf"),
              icon: <DownloadIcon />,
              variant: "primary",
              disabled: !row.canDownload,
              onClick: () => onOpen(row.id_don_f),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <DataPanel
      title={t("table.title")}
      description={t("table.description")}
      rows={rows}
      columns={columns}
      loading={loading}
      loadingLabel={t("feedback.loading")}
      empty={t("table.empty")}
    />
  );
}
