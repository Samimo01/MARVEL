import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { DistributionListItem } from "@/features/distributions/types";
import { useLocale, useTranslations } from "@/i18n";
import {
  CheckCircleIcon,
  EyeIcon,
  PencilIcon,
  UploadIcon,
  XIcon,
} from "@/icons";

export default function DistributionTable({
  rows,
  beneficiaryNames,
  loading,
  canPerformStockActions,
  onDetail,
  onEdit,
  onStockOut,
  onConfirm,
  onCancel,
}: {
  rows: DistributionListItem[];
  beneficiaryNames: ReadonlyMap<string, string>;
  loading: boolean;
  canPerformStockActions: boolean;
  onDetail: (row: DistributionListItem) => void;
  onEdit: (row: DistributionListItem) => void;
  onStockOut: (row: DistributionListItem) => void;
  onConfirm: (row: DistributionListItem) => void;
  onCancel: (row: DistributionListItem) => void;
}) {
  const t = useTranslations("distributions");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    Planned: "planned",
    Exited: "stockExited",
    Delivered_confirmed: "delivered",
    Canceled: "canceled",
  };
  const statusLabel = (status: string) => {
    const key = statusKeys[status];
    return key ? t(`statuses.${key}`) : status;
  };
  const columns: Column<DistributionListItem>[] = [
    {
      key: "id_distribution",
      label: t("table.reference"),
      render: (row) => row.id_distribution.slice(0, 8),
    },
    {
      key: "id_ben_file",
      label: t("table.beneficiary"),
      render: (row) =>
        beneficiaryNames.get(row.id_ben_file) ??
        t("detail.beneficiaryUnavailable"),
    },
    {
      key: "distribution_date",
      label: t("table.date"),
      render: (row) =>
        row.distribution_date
          ? new Date(row.distribution_date).toLocaleString(locale)
          : t("detail.dateUndefined"),
    },
    {
      key: "status",
      label: t("table.status"),
      render: (row) => (
        <StatusPill value={statusLabel(row.status)} colorValue={row.status} />
      ),
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (row) => (
        <TableActions
          actions={[
            {
              label: t("actions.details"),
              icon: <EyeIcon />,
              onClick: () => onDetail(row),
            },
            ...(canPerformStockActions && row.status === "Planned"
              ? [
                  {
                    label: t("actions.edit"),
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(row),
                  },
                  {
                    label: t("actions.stockOut"),
                    icon: <UploadIcon />,
                    variant: "primary" as const,
                    onClick: () => onStockOut(row),
                  },
                ]
              : []),
            ...(canPerformStockActions && row.status === "Exited"
              ? [
                  {
                    label: t("actions.confirm"),
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onConfirm(row),
                  },
                ]
              : []),
            ...(canPerformStockActions &&
            row.status !== "Canceled" &&
            row.status !== "Delivered_confirmed"
              ? [
                  {
                    label: t("actions.cancel"),
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onCancel(row),
                  },
                ]
              : []),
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
