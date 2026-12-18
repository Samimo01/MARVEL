import { useAsyncResource } from "@/hooks/use-async-resource";
import { listReceipts, openReceipt } from "@/features/receipts/api";

export function useReceipts() {
  const resource = useAsyncResource(listReceipts);
  const rows = (resource.data ?? []).map((donation) => ({
    ...donation,
    canDownload: donation.status === "Success",
  }));

  return { ...resource, rows, openReceipt };
}
