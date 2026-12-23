import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import type { FinancialDonation } from "@/features/financial-donations/types";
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
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onDetail(r.id_don_f)}
            className="text-xs font-medium text-gray-600"
          >
            Détail
          </button>
          <button
            type="button"
            disabled={!r.canDownloadReceipt}
            onClick={() => onReceipt(r.id_don_f)}
            className="text-xs font-medium text-brand-600 disabled:cursor-not-allowed disabled:text-gray-300"
            title={r.canDownloadReceipt ? "Afficher le reçu PDF" : "Disponible après validation du paiement"}
          >
            Afficher le reçu
          </button>
        </div>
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
