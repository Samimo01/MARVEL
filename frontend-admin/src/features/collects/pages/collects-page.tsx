import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { useCollects } from "@/features/collects/hooks/use-collects";
import CollectTable from "@/features/collects/components/collect-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Collect } from "@/features/collects/types";

export default function CollectsPage() {
  const { rows, loading, error, confirm, reload, updateCollect } = useCollects();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<(Collect & { canConfirm: boolean }) | null>(null);
  const [plannedAt, setPlannedAt] = useState("");
  const [place, setPlace] = useState("");
  const [saving, setSaving] = useState(false);

  const handle = async (id: string) => {
    if (!window.confirm("Confirmer la réception de cette collecte ?")) {
      return;
    }

    try {
      await confirm(id);
      showToast({ type: "success", message: "Collecte confirmée." });
    } catch (e) {
      showToast({
        type: "error",
        message: e instanceof Error ? e.message : "Erreur.",
      });
    }
  };

  const openEdit = (collect: Collect & { canConfirm: boolean }) => {
    setEditing(collect);
    setPlace(collect.place);
    const date = new Date(collect.planned_at);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 16);
    setPlannedAt(local);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);

    try {
      await updateCollect(editing.id_collect, {
        planned_at: new Date(plannedAt).toISOString(),
        place: place.trim(),
      });
      setEditing(null);
      showToast({ type: "success", message: "Collecte mise à jour." });

    } catch (caught) {
      showToast({
        type: "error",
        message: caught instanceof Error ? caught.message : "Erreur.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="Collectes"
        description="Consultez les collectes planifiées et confirmez leur réception."
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button onClick={reload}>Réessayer</button>
        </p>
      )}

      <CollectTable
        rows={rows}
        loading={loading}
        onConfirm={(id) => void handle(id)}
        onEdit={(row) => openEdit(row)}
      />
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier la collecte</DialogTitle>
            <DialogDescription>
              Modifiez la date prévue ou le lieu de collecte.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              type="datetime-local"
              value={plannedAt}
              onChange={(event) => setPlannedAt(event.target.value)}
            />
            <Input
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              placeholder="Lieu de collecte"
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>
                Annuler
              </Button>
              <Button
                disabled={saving || !plannedAt || !place.trim()}
                onClick={() => void saveEdit()}
              >
                Enregistrer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
