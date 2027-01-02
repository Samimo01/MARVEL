import { useState } from "react";
import { DataLoadError } from "@/components/shared/data-load-error";
import { PageHeading } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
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
import { useTranslations } from "@/i18n";

export default function CollectsPage() {
  const t = useTranslations("collects");
  const { rows, loading, error, confirm, reload, updateCollect } = useCollects();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<(Collect & { canConfirm: boolean }) | null>(null);
  const [plannedAt, setPlannedAt] = useState("");
  const [place, setPlace] = useState("");
  const [saving, setSaving] = useState(false);

  const handle = async (id: string) => {
    if (!window.confirm(t("confirm.reception"))) {
      return;
    }

    try {
      await confirm(id);
      showToast({ type: "success", message: t("feedback.confirmSuccess") });
    } catch (e) {
      showToast({
        type: "error",
        message: e instanceof Error ? e.message : t("feedback.unexpected"),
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
      showToast({ type: "success", message: t("feedback.updateSuccess") });

    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.unexpected"),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageMeta
        title={t("meta.title")}
        description={t("meta.description")}
      />
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />

      {error && (
        <DataLoadError
          message={error}
          retryLabel={t("feedback.retry")}
          onRetry={reload}
          isRetrying={loading}
        />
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
            <DialogTitle>{t("dialog.title")}</DialogTitle>
            <DialogDescription>
              {t("dialog.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <label className="block text-sm font-medium">
              {t("dialog.plannedAt")}
              <Input
                className="mt-1.5"
              type="datetime-local"
              value={plannedAt}
              onChange={(event) => setPlannedAt(event.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              {t("dialog.place")}
              <Input
                className="mt-1.5"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              placeholder={t("dialog.placePlaceholder")}
              />
            </label>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>
                {t("dialog.cancel")}
              </Button>
              <Button
                disabled={saving || !plannedAt || !place.trim()}
                onClick={() => void saveEdit()}
              >
                {saving ? t("dialog.saving") : t("dialog.save")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
