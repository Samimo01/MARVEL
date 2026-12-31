import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { StockItem } from "@/features/stock/types";

export default function StockAdjustDialog({
  open,
  onOpenChange,
  stock,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: StockItem | null;
  onSave: (quantity: string, reason: string) => Promise<void>;
}) {
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setQuantity(stock?.available_quantity ?? "");
    setReason("");
    setError("");
  }, [open, stock]);

  const submit = async () => {
    setPending(true);
    setError("");
    try {
      await onSave(quantity, reason);
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Impossible d'ajuster.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajuster la quantité</DialogTitle>
          <DialogDescription>
            Cette opération remplace la quantité disponible du stock.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Nouvelle quantité *
            </label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Motif *
            </label>
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Inventaire, correction..."
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button
            disabled={pending || quantity.trim() === "" || reason.trim() === ""}
            onClick={() => void submit()}
          >
            Ajuster
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
