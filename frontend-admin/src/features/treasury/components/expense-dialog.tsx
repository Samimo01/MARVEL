import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/shared/toast-provider";
import type { Fund, TreasuryEvent } from "@/features/treasury/types";
import { useEffect, useState } from "react";
import { useTranslations } from "@/i18n";

export default function ExpenseDialog({
  open,
  onOpenChange,
  eventId,
  events,
  eventsLoading,
  expense,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  events: TreasuryEvent[];
  eventsLoading: boolean;
  expense?: Fund | null;
  onSave: (eventId: string, expenseId: string | null, formData: FormData) => Promise<void>;
}) {
  const t = useTranslations("treasury");
  const [selectedEventId, setSelectedEventId] = useState(eventId);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [transactionAt, setTransactionAt] = useState("");
  const [justificative, setJustificative] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    setSelectedEventId(expense?.id_event ?? eventId);
    setAmount(expense ? String(Math.abs(Number(expense.amount))) : "");
    setCategory(expense?.category ?? "");
    setTransactionAt(
      expense?.transaction_at ? toLocalDateTime(expense.transaction_at) : "",
    );
    setJustificative("");
    setImage(null);
    setError("");
  }, [expense, eventId, open]);

  const submit = async () => {
    if (!selectedEventId.trim()) {
      setError(t("dialog.selectEventRequired"));
      return;
    }

    if (image && justificative.trim()) {
      setError(t("dialog.singleProofRequired"));
      return;
    }

    const formData = new FormData();
    formData.append("amount", amount);
    formData.append("category", category.trim());
    formData.append("transaction_at", new Date(transactionAt).toISOString());
    if (justificative.trim()) formData.append("justificative", justificative.trim());
    if (image) formData.append("image", image);

    setPending(true);
    setError("");
    try {
      await onSave(selectedEventId, expense?.id_fund ?? null, formData);
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.saveError"),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {expense ? t("dialog.editTitle") : t("dialog.createTitle")}
          </DialogTitle>
          <DialogDescription>
            {expense
              ? t("dialog.editDescription")
              : t("dialog.createDescription")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {!expense && (
            <label className="block text-sm font-medium">
              {t("dialog.event")} *
              <select
                value={selectedEventId}
                onChange={(event) => setSelectedEventId(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
                disabled={eventsLoading && events.length === 0}
              >
                <option value="">
                  {eventsLoading
                    ? t("dialog.loadingEvents")
                    : t("dialog.selectEvent")}
                </option>
                {selectedEventId &&
                  !events.some((item) => item.id_event === selectedEventId) && (
                    <option value={selectedEventId}>
                      {t("dialog.linkedEventFallback", {
                        id: selectedEventId.slice(0, 8),
                      })}
                    </option>
                  )}
                {events.map((item) => (
                  <option key={item.id_event} value={item.id_event}>{item.title}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-sm font-medium">
            {t("dialog.amount", { currency: t("currency") })} *
            <Input
              className="mt-1.5"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.category")} *
            <Input
              className="mt-1.5"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.transactionDate")} *
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={transactionAt}
              onChange={(event) => setTransactionAt(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.textProof")}
            <Input
              className="mt-1.5"
              value={justificative}
              onChange={(event) => setJustificative(event.target.value)}
              placeholder={t("dialog.proofPlaceholder")}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.proofImage")}
            <Input
              className="mt-1.5"
              type="file"
              accept="image/*"
              onChange={(event) => setImage(event.target.files?.[0] ?? null)}
            />
          </label>
          {expense?.justificative?.startsWith("http") && !image && (
            <a
              href={expense.justificative}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-brand-600 underline"
            >
              {t("dialog.viewCurrentProof")}
            </a>
          )}
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("dialog.cancel")}
          </Button>
          <Button
            disabled={
              pending ||
              Number(amount) <= 0 ||
              !category.trim() ||
              !transactionAt ||
              !selectedEventId.trim()
            }
            onClick={() => void submit()}
          >
            {t("dialog.save")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function toLocalDateTime(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
