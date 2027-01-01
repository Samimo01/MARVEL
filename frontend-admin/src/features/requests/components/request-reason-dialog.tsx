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

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open, decision]);

  const submit = async () => {
    if (!reason.trim()) {
      setError("Le motif est obligatoire.");
      return;
    }
    setError("");
    try {
      await onSubmit(reason.trim());
      showToast({
        type: "success",
        message: isRejection
          ? "Demande refusée."
          : "Complément demandé.",
      });
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : "La demande n'a pas pu être traitée. Consultez le message affiché sur la page.",
      });
    }
  };

  const isRejection = decision === "reject";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isRejection ? "Refuser la demande" : "Demander un complément"}
          </DialogTitle>
          <DialogDescription>
            Indiquez le motif qui sera communiqué au demandeur.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Motif obligatoire"
          aria-label="Motif"
        />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button
            variant={isRejection ? "destructive" : "default"}
            disabled={pending || !reason.trim()}
            onClick={() => void submit()}
          >
            {pending ? "Traitement…" : isRejection ? "Refuser" : "Envoyer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
