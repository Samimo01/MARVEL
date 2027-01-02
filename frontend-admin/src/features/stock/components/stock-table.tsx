import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import { translateCategoryName } from "@/features/natural-donations/categories";
import type { StockItem } from "@/features/stock/types";
import { ArrowLeftRightIcon, EyeIcon, PencilIcon, TrashBinIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";

export default function StockTable({
  rows,
  loading,
  canDelete,
  onDetail,
  onEdit,
  onAdjust,
  onDelete,
}: {
  rows: StockItem[];
  loading: boolean;
  canDelete: boolean;
  onDetail: (row: StockItem) => void;
  onEdit: (row: StockItem) => void;
  onAdjust: (row: StockItem) => void;
  onDelete: (row: StockItem) => void;
}) {
  const t = useTranslations("stock");
  const tCategories = useTranslations("naturalDonations");
  const locale = useLocale();
  const columns: Column<StockItem>[] = [
    { key: "title", label: t("table.item") },
    {
      key: "category",
      label: t("table.category"),
      render: (row) =>
        row.category ? translateCategoryName(row.category, tCategories) : "—",
    },
    {
      key: "available_quantity",
      label: t("table.quantity"),
      render: (r) => (
        <strong>{Number(r.available_quantity).toLocaleString(locale)}</strong>
      ),
    },
    {
      key: "limit_alert",
      label: t("table.status"),
      render: (row) => {
        const quantity = Number(row.available_quantity);
        const limit = row.limit_alert === null ? null : Number(row.limit_alert);
        const low = limit !== null && quantity <= limit;
        return (
          <StatusPill
            value={t(low ? "statuses.low" : "statuses.available")}
            colorValue={low ? "low" : "available"}
          />
        );
      },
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
            {
              label: t("actions.edit"),
              icon: <PencilIcon />,
              variant: "primary",
              onClick: () => onEdit(row),
            },
            {
              label: t("actions.adjust"),
              icon: <ArrowLeftRightIcon />,
              variant: "primary",
              onClick: () => onAdjust(row),
            },
            ...(canDelete
              ? [
                  {
                    label: t("actions.delete"),
                    icon: <TrashBinIcon />,
                    variant: "destructive" as const,
                    onClick: () => onDelete(row),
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
