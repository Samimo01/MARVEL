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
import type { CampaignEvent } from "@/features/campaigns/types";
import type { Collect } from "@/features/collects/types";
import type { Mission, MissionPayload } from "@/features/missions/types";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "@/i18n";

type EventOption = Pick<CampaignEvent, "id_event" | "title">;

export default function MissionDialog({
  open,
  onOpenChange,
  mission,
  events,
  eventsLoading,
  collects,
  collectsLoading,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mission: Mission | null;
  events: EventOption[];
  eventsLoading: boolean;
  collects: Collect[];
  collectsLoading: boolean;
  onSave: (id: string | null, payload: MissionPayload) => Promise<void>;
}) {
  const t = useTranslations("missions");
  const locale = useLocale();
  const [title, setTitle] = useState("");
  const [startAt, setStartAt] = useState("");
  const [finishAt, setFinishAt] = useState("");
  const [seatNumber, setSeatNumber] = useState("");
  const [skills, setSkills] = useState("");
  const [eventId, setEventId] = useState("");
  const [collectId, setCollectId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    setTitle(mission?.title ?? "");
    setStartAt(mission?.start_at ? toLocalDateTime(mission.start_at) : "");
    setFinishAt(mission?.finish_at ? toLocalDateTime(mission.finish_at) : "");
    setSeatNumber(mission?.seat_number?.toString() ?? "");
    setSkills(mission?.required_skills.join(", ") ?? "");
    setEventId(mission?.id_event ?? "");
    setCollectId(mission?.id_collect ?? "");
    setError("");
  }, [mission, open]);

  const submit = async () => {
    if (startAt && finishAt && new Date(finishAt) <= new Date(startAt)) {
      setError(t("dialog.invalidDateOrder"));
      return;
    }

    setPending(true);
    setError("");
    try {
      await onSave(mission?.id_mission ?? null, {
        title: title.trim(),
        start_at: startAt ? new Date(startAt).toISOString() : null,
        finish_at: finishAt ? new Date(finishAt).toISOString() : null,
        seat_number: seatNumber ? Number(seatNumber) : null,
        required_skills: skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
        id_event: eventId.trim() || null,
        id_collect: collectId.trim() || null,
      });
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("dialog.saveError"),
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
            {mission ? t("dialog.editTitle") : t("dialog.createTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("dialog.description")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">
            {t("dialog.title")} *
            <Input
              className="mt-1.5"
              maxLength={255}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.start")}
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.finish")}
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={finishAt}
              onChange={(event) => setFinishAt(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.seats")}
            <Input
              className="mt-1.5"
              type="number"
              min="1"
              step="1"
              value={seatNumber}
              onChange={(event) => setSeatNumber(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.skills")}
            <Input
              className="mt-1.5"
              value={skills}
              onChange={(event) => setSkills(event.target.value)}
              placeholder={t("dialog.skillsPlaceholder")}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.eventIdOptional")}
            <select
              className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 px-3 dark:border-gray-700 dark:bg-gray-900"
              value={eventId}
              disabled={eventsLoading}
              onChange={(event) => setEventId(event.target.value)}
            >
              <option value="">
                {eventsLoading
                  ? t("dialog.loadingEvents")
                  : t("dialog.noEvent")}
              </option>
              {events.map((event) => (
                <option key={event.id_event} value={event.id_event}>
                  {event.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {t("dialog.collectIdOptional")}
            <select
              className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 px-3 dark:border-gray-700 dark:bg-gray-900"
              value={collectId}
              disabled={collectsLoading}
              onChange={(event) => setCollectId(event.target.value)}
            >
              <option value="">
                {collectsLoading
                  ? t("dialog.loadingCollects")
                  : t("dialog.noCollect")}
              </option>
              {collects.map((collect) => (
                <option key={collect.id_collect} value={collect.id_collect}>
                  {collect.place} —{" "}
                  {new Date(collect.planned_at).toLocaleString(locale)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("dialog.cancel")}
          </Button>
          <Button
            disabled={pending || title.trim().length === 0 || (seatNumber !== "" && Number(seatNumber) < 1)}
            onClick={() => void submit()}
          >
            {pending ? t("dialog.saving") : t("dialog.save")}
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
