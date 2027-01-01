import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { FinancialDonation } from "@/features/financial-donations/types";
import { DownloadIcon, EyeIcon } from "@/icons";
type DonationRow = FinancialDonation & { canDownloadReceipt: boolean };

export default function DonationTable({
  rows,
  loading,
  onReceipt,
  onDetail,
}: {
  rows: DonationRow[];
  loading: boolean;
  onReceipt: (id: string) => void;
  onDetail: (id: string) => void;
}) {
  const columns: Column<DonationRow>[] = [
    {
      key: "id_don_f",
      label: "Référence",
      render: (r) => (
        <span className="font-mono text-xs">{r.id_don_f.slice(0, 8)}…</span>
      ),
    },
    {
      key: "amount",
      label: "Montant",
      render: (r) => (
        <strong>{Number(r.amount).toLocaleString("fr-FR")} DA</strong>
      ),
    },
    {
      key: "created_at",
      label: "Date",
      render: (r) => new Date(r.created_at).toLocaleDateString("fr-FR"),
    },
    {
      key: "status",
      label: "Statut",
      render: (r) => <StatusPill value={r.status} />,
    },
    {
      key: "is_anonymous",
      label: "Donateur",
      render: (r) => (r.is_anonymous ? "Anonyme" : "Identifié"),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => onDetail(r.id_don_f),
            },
            {
              label: "Afficher le reçu",
              tooltip: r.canDownloadReceipt
                ? "Afficher le reçu PDF"
                : "Disponible après validation du paiement",
              icon: <DownloadIcon />,
              variant: "primary",
              disabled: !r.canDownloadReceipt,
              onClick: () => onReceipt(r.id_don_f),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <DataPanel
      title="Dons financiers"
      description="Dons enregistrés dans le backend"
      rows={rows}
      columns={columns}
      loading={loading}
    />
  );
}
