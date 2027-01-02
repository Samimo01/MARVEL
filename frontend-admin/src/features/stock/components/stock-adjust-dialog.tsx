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
import type { StockItem } from "@/features/stock/types";
import { useTranslations } from "@/i18n";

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
  const t = useTranslations("stock");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setQuantity(stock?.available_quantity ?? "");
    setReason("");
  }, [open, stock]);

  const submit = async () => {
    setPending(true);
    try {
      await onSave(quantity, reason);
      showToast({ type: "success", message: t("feedback.adjustSuccess") });
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error ? caught.message : t("feedback.adjustError"),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("adjust.title")}</DialogTitle>
          <DialogDescription>{t("adjust.description")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {t("adjust.quantity")} *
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
              {t("adjust.reason")} *
            </label>
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t("adjust.reasonPlaceholder")}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("adjust.cancel")}
          </Button>
          <Button
            disabled={pending || quantity.trim() === "" || reason.trim() === ""}
            onClick={() => void submit()}
          >
            {t("adjust.submit")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
