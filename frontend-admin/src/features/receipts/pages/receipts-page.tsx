import { PageHeading } from "@/components/shared/feature-page";
import { useReceipts } from "@/features/receipts/hooks/use-receipts";
import ReceiptTable from "@/features/receipts/components/receipt-table";
import { useToast } from "@/components/shared/toast-provider";
import { useTranslations } from "@/i18n";

export default function ReceiptsPage() {
  const t = useTranslations("receipts");
  const { rows, loading, error, reload, openReceipt } = useReceipts();
  const { showToast } = useToast();

  const handleOpen = async (id: string) => {
    try {
      await openReceipt(id);
      showToast({
        type: "success",
        message: t("feedback.openSuccess"),
      });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.openError"),
      });
    }
  };

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button type="button" onClick={() => void reload()}>
            {t("feedback.retry")}
          </button>
        </p>
      )}

      <ReceiptTable
        rows={rows}
        loading={loading}
        onOpen={(id) => void handleOpen(id)}
      />
    </div>
  );
}
