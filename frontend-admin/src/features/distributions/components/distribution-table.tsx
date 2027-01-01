import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { DistributionListItem } from "@/features/distributions/types";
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
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => onDetail(row),
            },
            ...(canPerformStockActions && row.status === "Planned"
              ? [
                  {
                    label: "Modifier",
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(row),
                  },
                  {
                    label: "Sortir du stock",
                    icon: <UploadIcon />,
                    variant: "primary" as const,
                    onClick: () => onStockOut(row),
                  },
                ]
              : []),
            ...(canPerformStockActions && row.status === "Exited"
              ? [
                  {
                    label: "Confirmer",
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
                    label: "Annuler",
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
      title="Distributions"
      description="Préparation, sortie de stock et remise"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucune distribution ne correspond au filtre."
    />
  );
}
