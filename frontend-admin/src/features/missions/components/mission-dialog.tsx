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
import type { Mission, MissionPayload } from "@/features/missions/types";
import { useEffect, useState } from "react";

export default function MissionDialog({
  open,
  onOpenChange,
  mission,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mission: Mission | null;
  onSave: (id: string | null, payload: MissionPayload) => Promise<void>;
}) {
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
      setError("La date de fin doit être postérieure à la date de début.");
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
            : "Impossible d’enregistrer la mission.",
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
            {mission ? "Modifier la mission" : "Créer une mission"}
          </DialogTitle>
          <DialogDescription>
            Les nouvelles missions sont créées en brouillon.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">
            Titre *
            <Input
              className="mt-1.5"
              maxLength={255}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Début
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Fin
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={finishAt}
              onChange={(event) => setFinishAt(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Nombre de places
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
            Compétences requises
            <Input
              className="mt-1.5"
              value={skills}
              onChange={(event) => setSkills(event.target.value)}
              placeholder="Premiers secours, logistique"
            />
          </label>
          <label className="block text-sm font-medium">
            Identifiant d’événement (facultatif)
            <Input
              className="mt-1.5"
              value={eventId}
              onChange={(event) => setEventId(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Identifiant de collecte (facultatif)
            <Input
              className="mt-1.5"
              value={collectId}
              onChange={(event) => setCollectId(event.target.value)}
            />
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button
            disabled={pending || title.trim().length === 0 || (seatNumber !== "" && Number(seatNumber) < 1)}
            onClick={() => void submit()}
          >
            Enregistrer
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
