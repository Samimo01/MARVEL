import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { Collect } from "@/features/collects/types";
import { CheckCircleIcon, PencilIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";
type CollectRow = Collect & { canConfirm: boolean };
export default function CollectTable({
  rows,
  loading,
  onConfirm,
  onEdit,
}: {
  rows: CollectRow[];
  loading: boolean;
  onConfirm: (id: string) => void;
  onEdit: (row: CollectRow) => void;
}) {
  const t = useTranslations("collects");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    planned: "planned",
    done: "done",
    received: "done",
  };
  const translateStatus = (status: string) => {
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`statuses.${key}`) : status;
  };

  const columns: Column<CollectRow>[] = [
    { key: "place", label: t("table.place") },
    {
      key: "planned_at",
      label: t("table.plannedAt"),
      render: (r) => new Date(r.planned_at).toLocaleString(locale),
    },
    {
      key: "status",
      label: t("table.status"),
      render: (r) => (
        <StatusPill value={translateStatus(r.status)} colorValue={r.status} />
      ),
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (r) => (
        <TableActions
          actions={[
            ...(r.status === "Planned"
              ? [
                  {
                    label: t("actions.edit"),
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(r),
                  },
                ]
              : []),
            ...(r.canConfirm
              ? [
                  {
                    label: t("actions.confirm"),
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onConfirm(r.id_collect),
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
      rows={rows}
      columns={columns}
      loading={loading}
      loadingLabel={t("feedback.loading")}
      empty={t("table.empty")}
    />
  );
}
