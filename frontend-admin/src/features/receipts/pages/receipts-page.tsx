import { PageHeading } from "@/components/shared/feature-page";
import { useReceipts } from "@/features/receipts/hooks/use-receipts";
import ReceiptTable from "@/features/receipts/components/receipt-table";
import { useToast } from "@/components/shared/toast-provider";
export default function ReceiptsPage() {
  const { rows, loading, error, reload, openReceipt } = useReceipts();
  const { showToast } = useToast();

  const handleOpen = async (id: string) => {
    try {
      await openReceipt(id);
      showToast({
        type: "success",
        message: "Reçu PDF ouvert dans un nouvel onglet.",
      });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : "Impossible d’afficher le reçu.",
      });
    }
  };

  return (
    <div>
      <PageHeading
        title="Reçus"
        description="Consultez les reçus PDF des dons financiers réussis directement dans votre navigateur."
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button type="button" onClick={() => void reload()}>Réessayer</button>
        </p>
      )}

      <ReceiptTable rows={rows} loading={loading} onOpen={(id) => void handleOpen(id)} />
    </div>
  );
}
