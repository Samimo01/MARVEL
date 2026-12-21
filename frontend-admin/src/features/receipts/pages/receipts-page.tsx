import { PageHeading } from "@/components/shared/feature-page";
import { useReceipts } from "@/features/receipts/hooks/use-receipts";
import ReceiptTable from "@/features/receipts/components/receipt-table";
import { useState } from "react";
export default function ReceiptsPage() {
  const { rows, loading, error, reload, openReceipt } = useReceipts();
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const handleOpen = async (id: string) => {
    setMessage("");
    setActionError("");
    try {
      await openReceipt(id);
      setMessage("Reçu PDF ouvert dans un nouvel onglet.");
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : "Impossible d’afficher le reçu.",
      );
    }
  };

  return (
    <div>
      <PageHeading
        title="Reçus"
        description="Consultez les reçus PDF des dons financiers réussis directement dans votre navigateur."
      />

      {message && <p role="status" className="mb-4 text-sm text-brand-600">{message}</p>}
      {actionError && <p role="alert" className="mb-4 text-sm text-red-600">{actionError}</p>}
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button type="button" onClick={() => void reload()}>Réessayer</button>
        </p>
      )}

      <ReceiptTable rows={rows} loading={loading} onOpen={(id) => void handleOpen(id)} />
    </div>
  );
}
