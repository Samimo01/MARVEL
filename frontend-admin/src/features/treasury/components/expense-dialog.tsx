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
      setError("Sélectionnez un événement.");
      return;
    }

    if (image && justificative.trim()) {
      setError("Choisissez un justificatif textuel ou une image, pas les deux.");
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
            : "Impossible d'enregistrer la dépense.",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{expense ? "Modifier la dépense" : "Nouvelle dépense"}</DialogTitle>
          <DialogDescription>
            {expense
              ? "Mettez à jour les informations et le justificatif."
              : "Enregistrez une dépense associée à un événement."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {!expense && (
            <label className="block text-sm font-medium">
              Événement *
              <select
                value={selectedEventId}
                onChange={(event) => setSelectedEventId(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
                disabled={eventsLoading && events.length === 0}
              >
                <option value="">Sélectionner un événement</option>
                {selectedEventId && !events.some((item) => item.id_event === selectedEventId) && (
                  <option value={selectedEventId}>{selectedEventId}</option>
                )}
                {events.map((item) => (
                  <option key={item.id_event} value={item.id_event}>{item.title}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-sm font-medium">
            Montant (DA) *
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
            Catégorie *
            <Input
              className="mt-1.5"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Date de l’opération *
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={transactionAt}
              onChange={(event) => setTransactionAt(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Justificatif textuel
            <Input
              className="mt-1.5"
              value={justificative}
              onChange={(event) => setJustificative(event.target.value)}
              placeholder="Référence ou note"
            />
          </label>
          <label className="block text-sm font-medium">
            Image du justificatif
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
              Consulter le justificatif actuel
            </a>
          )}
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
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
            Enregistrer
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
