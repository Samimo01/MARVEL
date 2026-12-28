import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import type { BeneficiaryFile } from "@/features/beneficiaries/types";

export default function BeneficiaryTable({
  rows,
  loading,
  canManage,
  onDetail,
  onSuspend,
  onReactivate,
  onClose,
}: {
  rows: BeneficiaryFile[];
  loading: boolean;
  canManage: boolean;
  onDetail: (row: BeneficiaryFile) => void;
  onSuspend: (row: BeneficiaryFile) => void;
  onReactivate: (row: BeneficiaryFile) => void;
  onClose: (row: BeneficiaryFile) => void;
}) {
  const columns: Column<BeneficiaryFile>[] = [
    {
      key: "id_ben_file",
      label: "Référence",
      render: (row) => row.id_ben_file.slice(0, 8),
    },
    {
      key: "beneficiary",
      label: "Bénéficiaire",
      render: (row) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white">
            {row.beneficiary.firstname} {row.beneficiary.lastname}
          </p>
          <p className="text-xs text-gray-400">
            {row.beneficiary.email}
          </p>
        </div>
      ),
    },
    {
      key: "address",
      label: "Localité",
      render: (row) => row.origin_request.address ?? "—",
    },
    {
      key: "status",
      label: "Statut",
      render: (row) => (
        <StatusPill
          value={
            row.status === "activated"
              ? "Actif"
              : row.status === "Suspended"
                ? "Suspendu"
                : "Clôturé"
          }
        />
      ),
    },
    {
      key: "created_at",
      label: "Créé le",
      render: (row) => new Date(row.created_at).toLocaleDateString("fr-FR"),
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="text-xs text-gray-600"
            onClick={() => onDetail(row)}
          >
            Détail
          </button>
          {canManage && row.status === "activated" && (
            <button
              type="button"
              className="text-xs text-warning-600"
              onClick={() => onSuspend(row)}
            >
              Suspendre
            </button>
          )}
          {canManage && row.status === "Suspended" && (
            <button
              type="button"
              className="text-xs text-brand-600"
              onClick={() => onReactivate(row)}
            >
              Réactiver
            </button>
          )}
          {canManage && row.status !== "Closed" && (
            <button
              type="button"
              className="text-xs text-red-600"
              onClick={() => onClose(row)}
            >
              Clôturer
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataPanel
      title="Bénéficiaires"
      description="Dossiers bénéficiaires enregistrés"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucun dossier ne correspond aux filtres."
    />
  );
}
