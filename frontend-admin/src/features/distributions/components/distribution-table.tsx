import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import type { DistributionListItem } from "@/features/distributions/types";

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
  const columns: Column<DistributionListItem>[] = [
    {
      key: "id_distribution",
      label: "Référence",
      render: (row) => row.id_distribution.slice(0, 8),
    },
    {
      key: "id_ben_file",
      label: "Dossier",
      render: (row) => beneficiaryNames.get(row.id_ben_file) ?? "Nom indisponible",
    },
    {
      key: "distribution_date",
      label: "Date",
      render: (row) =>
        row.distribution_date
          ? new Date(row.distribution_date).toLocaleString("fr-FR")
          : "Non définie",
    },
    {
      key: "status",
      label: "Statut",
      render: (row) => (
        <StatusPill
          value={
            row.status === "Planned"
              ? "Planifiée"
              : row.status === "Exited"
                ? "Stock sorti"
                : row.status === "Delivered_confirmed"
                  ? "Distribuée"
                  : "Annulée"
          }
        />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          <button className="text-xs text-gray-600" onClick={() => onDetail(row)}>
            Détail
          </button>
          {canPerformStockActions && row.status === "Planned" && (
            <>
              <button className="text-xs text-brand-600" onClick={() => onEdit(row)}>
                Modifier
              </button>
              <button className="text-xs text-brand-600" onClick={() => onStockOut(row)}>
                Sortir du stock
              </button>
            </>
          )}
          {canPerformStockActions && row.status === "Exited" && (
            <button className="text-xs text-brand-600" onClick={() => onConfirm(row)}>
              Confirmer
            </button>
          )}
          {canPerformStockActions &&
            row.status !== "Canceled" &&
            row.status !== "Delivered_confirmed" && (
              <button className="text-xs text-red-600" onClick={() => onCancel(row)}>
                Annuler
              </button>
            )}
        </div>
      ),
    },
  ];

  return (
    <DataPanel
      title="Distributions"
      description="Préparation, sortie de stock et remise"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucune distribution ne correspond au filtre."
    />
  );
}
