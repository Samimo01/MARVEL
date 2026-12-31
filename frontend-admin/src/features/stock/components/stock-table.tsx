import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import type { StockItem } from "@/features/stock/types";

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
        <div className="flex flex-wrap gap-2">
          <button className="text-xs text-gray-600" onClick={() => onDetail(row)}>
            Détail
          </button>
          <button className="text-xs text-brand-600" onClick={() => onEdit(row)}>
            Modifier
          </button>
          <button className="text-xs text-brand-600" onClick={() => onAdjust(row)}>
            Ajuster
          </button>
          {canDelete && (
            <button className="text-xs text-red-600" onClick={() => onDelete(row)}>
              Supprimer
            </button>
          )}
        </div>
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
