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
import { useToast } from "@/components/shared/toast-provider";
import type {
  ObjectType,
  StockCreatePayload,
  StockItem,
  StockUpdatePayload,
} from "@/features/stock/types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: StockItem | null;
  objectTypes: ObjectType[];
  onSave: (
    payload: StockCreatePayload | StockUpdatePayload,
  ) => Promise<void>;
};

export default function StockDialog({
  open,
  onOpenChange,
  stock,
  objectTypes,
  onSave,
}: Props) {
  const [idObject, setIdObject] = useState("");
  const [title, setTitle] = useState("");
  const [limitAlert, setLimitAlert] = useState("");
  const [pending, setPending] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setIdObject(stock?.id_object ?? "");
    setTitle(stock?.title ?? "");
    setLimitAlert(stock?.limit_alert ?? "");
  }, [open, stock]);

  const submit = async () => {
    setPending(true);
    try {
      if (stock) {
        await onSave({
          id_object: idObject || null,
          title: title.trim(),
          limit_alert: limitAlert.trim() || null,
        });
      } else {
        await onSave({
          id_object: idObject,
          title: title.trim(),
          limit_alert: limitAlert.trim() || null,
        } satisfies StockCreatePayload);
      }
      showToast({
        type: "success",
        message: stock ? "Stock mis à jour." : "Stock créé.",
      });
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error ? caught.message : "Impossible d'enregistrer.",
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
            {stock ? "Modifier le stock" : "Nouveau stock"}
          </DialogTitle>
          <DialogDescription>
            Définissez le type d'objet, le titre et le seuil d'alerte.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Type d'objet *
            </label>
            <select
              value={idObject}
              onChange={(event) => setIdObject(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="">Sélectionner un type</option>
              {objectTypes.map((objectType) => (
                <option key={objectType.id_object} value={objectType.id_object}>
                  {objectType.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Titre *
            </label>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Seuil d'alerte
            </label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={limitAlert}
              onChange={(event) => setLimitAlert(event.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button
            disabled={
              pending ||
              title.trim().length < 1 ||
              (!stock && idObject.length === 0)
            }
            onClick={() => void submit()}
          >
            {stock ? "Enregistrer" : "Créer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
