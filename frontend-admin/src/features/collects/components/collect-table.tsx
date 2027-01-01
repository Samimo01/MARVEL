import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { Collect } from "@/features/collects/types";
import { CheckCircleIcon, PencilIcon } from "@/icons";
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
  const columns: Column<CollectRow>[] = [
    { key: "place", label: "Lieu" },
    {
      key: "planned_at",
      label: "Date prévue",
      render: (r) => new Date(r.planned_at).toLocaleString("fr-FR"),
    },
    {
      key: "status",
      label: "Statut",
      render: (r) => <StatusPill value={r.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <TableActions
          actions={[
            ...(r.status === "Planned"
              ? [
                  {
                    label: "Modifier",
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(r),
                  },
                ]
              : []),
            ...(r.canConfirm
              ? [
                  {
                    label: "Confirmer la collecte",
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
      title="Collectes planifiées"
      rows={rows}
      columns={columns}
      loading={loading}
    />
  );
}
