import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { StockItem } from "@/features/stock/types";
import { ArrowLeftRightIcon, EyeIcon, PencilIcon, TrashBinIcon } from "@/icons";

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
  const columns: Column<StockItem>[] = [
    { key: "title", label: "Article" },
    { key: "category", label: "Catégorie", render: (row) => row.category ?? "—" },
    {
      key: "available_quantity",
      label: "Quantité",
      render: (r) => (
        <strong>
          {Number(r.available_quantity).toLocaleString("fr-FR")}
        </strong>
      ),
    },
    {
      key: "limit_alert",
      label: "État",
      render: (row) => {
        const quantity = Number(row.available_quantity);
        const limit = row.limit_alert === null ? null : Number(row.limit_alert);
        const status =
          limit !== null && quantity <= limit ? "Stock faible" : "Disponible";
        return <StatusPill value={status} />;
      },
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => onDetail(row),
            },
            {
              label: "Modifier",
              icon: <PencilIcon />,
              variant: "primary",
              onClick: () => onEdit(row),
            },
            {
              label: "Ajuster",
              icon: <ArrowLeftRightIcon />,
              variant: "primary",
              onClick: () => onAdjust(row),
            },
            ...(canDelete
              ? [
                  {
                    label: "Supprimer",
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
      title="État du stock"
      description="Quantités disponibles et seuils d'alerte"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucun article ne correspond aux filtres."
    />
  );
}
