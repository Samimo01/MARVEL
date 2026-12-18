import { DataPanel, type Column } from "@/components/shared/feature-page";
import type { Receipt } from "@/features/receipts/types";
type ReceiptRow = Receipt & { canDownload: boolean };

export default function ReceiptTable({
  rows,
  loading,
  onOpen,
}: {
  rows: ReceiptRow[];
  loading: boolean;
  onOpen: (id: string) => void;
}) {
  const columns: Column<ReceiptRow>[] = [
    {
      key: "id_don_f",
      label: "Référence du don",
      render: (row) => <span className="font-mono text-xs">{row.id_don_f}</span>,
    },
    {
      key: "is_anonymous",
      label: "Donateur",
      render: (row) => row.is_anonymous ? "Anonyme" : "Identifié",
    },
    {
      key: "amount",
      label: "Montant",
      render: (row) => `${Number(row.amount).toLocaleString("fr-FR")} DA`,
    },
    {
      key: "paid_at",
      label: "Date de paiement",
      render: (row) => row.paid_at
        ? new Date(row.paid_at).toLocaleDateString("fr-FR")
        : "—",
    },
    { key: "status", label: "Statut" },
    {
      key: "actions",
      label: "Reçu",
      render: (row) => (
        <button
          type="button"
          disabled={!row.canDownload}
          onClick={() => onOpen(row.id_don_f)}
          className="text-xs font-medium text-brand-600 disabled:cursor-not-allowed disabled:text-gray-300"
        >
          Afficher le PDF
        </button>
      ),
    },
  ];

  return (
    <DataPanel
      title="Reçus"
      description="Reçus des dons financiers réussis. Chaque document est généré par le backend au téléchargement."
      rows={rows}
      columns={columns}
      loading={loading}
    />
  );
}
