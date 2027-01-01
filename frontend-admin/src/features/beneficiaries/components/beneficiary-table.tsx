import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { BeneficiaryFile } from "@/features/beneficiaries/types";
import { CheckCircleIcon, EyeIcon, LockIcon, XIcon } from "@/icons";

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
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => onDetail(row),
            },
            ...(canManage && row.status === "activated"
              ? [
                  {
                    label: "Suspendre",
                    icon: <LockIcon />,
                    variant: "warning" as const,
                    onClick: () => onSuspend(row),
                  },
                ]
              : []),
            ...(canManage && row.status === "Suspended"
              ? [
                  {
                    label: "Réactiver",
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onReactivate(row),
                  },
                ]
              : []),
            ...(canManage && row.status !== "Closed"
              ? [
                  {
                    label: "Clôturer",
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onClose(row),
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
      title="Bénéficiaires"
      description="Dossiers bénéficiaires enregistrés"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucun dossier ne correspond aux filtres."
    />
  );
}
