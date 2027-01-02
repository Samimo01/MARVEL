import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/shared/toast-provider";
import { useTranslations } from "@/i18n";

export default function RequestReasonDialog({
  open,
  onOpenChange,
  decision,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  decision: "reject" | "complement";
  pending: boolean;
  onSubmit: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const { showToast } = useToast();
  const t = useTranslations("requests");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open, decision]);

  const submit = async () => {
    if (!reason.trim()) {
      setError(t("reasonDialog.reasonRequired"));
      return;
    }
    setError("");
    try {
      await onSubmit(reason.trim());
      showToast({
        type: "success",
        message: isRejection
          ? t("feedback.rejectSuccess")
          : t("feedback.complementSuccess"),
      });
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.reasonSubmitError"),
      });
    }
  };

  const isRejection = decision === "reject";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isRejection
              ? t("reasonDialog.rejectTitle")
              : t("reasonDialog.complementTitle")}
          </DialogTitle>
          <DialogDescription>{t("reasonDialog.description")}</DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t("reasonDialog.reasonPlaceholder")}
          aria-label={t("reasonDialog.reasonLabel")}
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("reasonDialog.cancel")}
          </Button>
          <Button
            variant={isRejection ? "destructive" : "default"}
            disabled={pending || !reason.trim()}
            onClick={() => void submit()}
          >
            {pending
              ? t("reasonDialog.pending")
              : isRejection
                ? t("actions.reject")
                : t("reasonDialog.send")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
