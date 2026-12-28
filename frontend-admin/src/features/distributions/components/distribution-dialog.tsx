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
import type { BeneficiaryFile } from "@/features/beneficiaries/types";
import type { StockItem } from "@/features/stock/types";
import type {
  Distribution,
  DistributionCreatePayload,
  DistributionUpdatePayload,
} from "@/features/distributions/types";

export default function DistributionDialog({
  open,
  onOpenChange,
  distribution,
  beneficiaries,
  stocks,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  distribution: Distribution | null;
  beneficiaries: BeneficiaryFile[];
  stocks: StockItem[];
  onSave: (
    payload: DistributionCreatePayload | DistributionUpdatePayload,
  ) => Promise<void>;
}) {
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [date, setDate] = useState("");
  const [stockId, setStockId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setBeneficiaryId(distribution?.id_ben_file ?? "");
    setDate(
      distribution?.distribution_date
        ? distribution.distribution_date.slice(0, 16)
        : "",
    );
    setStockId(distribution?.lines[0]?.id_stock ?? "");
    setQuantity(distribution?.lines[0]?.quantity ?? "");
    setError("");
  }, [distribution, open]);

  const submit = async () => {
    setPending(true);
    setError("");
    try {
      const payload = {
        id_ben_file: beneficiaryId,
        distribution_date: date ? new Date(date).toISOString() : null,
        lines: stockId && quantity ? [{ id_stock: stockId, quantity }] : [],
      };
      await onSave(payload);
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible d'enregistrer la distribution.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {distribution ? "Modifier la distribution" : "Nouvelle distribution"}
          </DialogTitle>
          <DialogDescription>
            Sélectionnez un dossier actif, un stock et une quantité.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Bénéficiaire *
            </label>
            <select
              value={beneficiaryId}
              onChange={(event) => setBeneficiaryId(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="">Sélectionner un dossier actif</option>
              {beneficiaries.map((beneficiary) => (
                <option
                  key={beneficiary.id_ben_file}
                  value={beneficiary.id_ben_file}
                >
                  {beneficiary.beneficiary.firstname}{" "}
                  {beneficiary.beneficiary.lastname}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Date prévue
            </label>
            <Input
              type="datetime-local"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Stock *</label>
            <select
              value={stockId}
              onChange={(event) => setStockId(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="">Sélectionner un stock</option>
              {stocks.map((stock) => (
                <option key={stock.id_stock} value={stock.id_stock}>
                  {stock.title} — {stock.available_quantity} disponible
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Quantité *
            </label>
            <Input
              type="number"
              min="0.01"
              step="0.01"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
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
            disabled={
              pending ||
              !beneficiaryId ||
              !stockId ||
              !quantity ||
              Number(quantity) <= 0
            }
            onClick={() => void submit()}
          >
            {distribution ? "Enregistrer" : "Créer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
