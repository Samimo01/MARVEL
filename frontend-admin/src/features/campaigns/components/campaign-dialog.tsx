import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/shared/toast-provider";
import type { Campaign, CampaignPayload } from "@/features/campaigns/types";
import { useEffect, useState } from "react";
import { useTranslations } from "@/i18n";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: Campaign | null;
  onSave: (payload: CampaignPayload) => Promise<void>;
};

export default function CampaignDialog({
  open,
  onOpenChange,
  campaign,
  onSave,
}: Props) {
  const t = useTranslations("campaigns");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [startAt, setStartAt] = useState("");
  const [finishAt, setFinishAt] = useState("");
  const [categories, setCategories] = useState("");
  const [pending, setPending] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setTitle(campaign?.title ?? "");
    setDescription(campaign?.description ?? "");
    setGoal(campaign?.goal?.toString() ?? "");
    setStartAt(campaign?.start_at ? toLocalDateTime(campaign.start_at) : "");
    setFinishAt(campaign?.finish_at ? toLocalDateTime(campaign.finish_at) : "");
    setCategories(campaign?.categories?.join(", ") ?? "");
  }, [campaign, open]);

  const submit = async () => {
    setPending(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || null,
        goal: goal ? Number(goal) : null,
        start_at: startAt ? new Date(startAt).toISOString() : null,
        finish_at: finishAt ? new Date(finishAt).toISOString() : null,
        categories: categories
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
      });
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
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {campaign ? t("dialog.editTitle") : t("dialog.createTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("dialog.description")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium">
              {t("dialog.titleLabel")} *
            </label>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium">
              {t("dialog.descriptionLabel")}
            </label>
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {t("dialog.goalLabel", { currency: t("currency") })}
            </label>
            <Input type="number" min="0" step="0.01" value={goal} onChange={(event) => setGoal(event.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {t("dialog.categoriesLabel")}
            </label>
            <Input
              value={categories}
              onChange={(event) => setCategories(event.target.value)}
              placeholder={t("dialog.categoriesPlaceholder")}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {t("dialog.startLabel")}
            </label>
            <Input type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {t("dialog.endLabel")}
            </label>
            <Input type="datetime-local" value={finishAt} onChange={(event) => setFinishAt(event.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("dialog.cancel")}
          </Button>
          <Button disabled={pending || title.trim().length < 3} onClick={() => void submit()}>
            {pending
              ? t("dialog.saving")
              : campaign
                ? t("dialog.save")
                : t("dialog.create")}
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
