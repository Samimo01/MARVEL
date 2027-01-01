import { useState } from "react";
import { PageHeading, DataPanel, type Column } from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import { useToast } from "@/components/shared/toast-provider";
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
import { useCampaignEvents } from "@/features/campaigns/hooks/use-campaign-events";
import type { CampaignEvent, CampaignEventPayload } from "@/features/campaigns/types";
import { PencilIcon, TrashBinIcon } from "@/icons";

type EventRow = CampaignEvent;

export default function EventsPage() {
  const {
    events: rows,
    campaignOptions,
    loading,
    error,
    reload,
    create,
    update,
    remove: removeEvent,
  } = useCampaignEvents();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CampaignEvent | null>(null);
  const [campaignId, setCampaignId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [types, setTypes] = useState("");
  const [eventAt, setEventAt] = useState("");
  const [place, setPlace] = useState("");
  const [goal, setGoal] = useState("");

  const openCreate = () => {
    setEditing(null);
    setCampaignId("");
    setTitle("");
    setDescription("");
    setTypes("");
    setEventAt("");
    setPlace("");
    setGoal("");
    setOpen(true);
  };

  const openEdit = (row: CampaignEvent) => {
    setEditing(row);
    setCampaignId(row.id_campaign);
    setTitle(row.title);
    setDescription(row.description ?? "");
    setTypes(row.expected_donation_types ?? "");
    setEventAt(row.event_at ? toLocalDateTime(row.event_at) : "");
    setPlace(row.place ?? "");
    setGoal(row.goal?.toString() ?? "");
    setOpen(true);
  };

  const save = async () => {
    const payload: CampaignEventPayload = {
      title: title.trim(),
      description: description.trim() || null,
      expected_donation_types: types.trim() || null,
      event_at: eventAt ? new Date(eventAt).toISOString() : null,
      place: place.trim() || null,
      goal: goal ? Number(goal) : null,
    };

    try {
      if (editing) {
        await update(editing.id_event, payload);
      } else {
        await create(campaignId, payload);
      }
      setOpen(false);
      showToast({ type: "success", message: "Événement enregistré." });

    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer.",
      });
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Supprimer cet événement ?")) return;
    try {
      await removeEvent(id);
    showToast({ type: "success", message: "Événement supprimé." });
    } catch (caught) {
    showToast({
      type: "error",
      message:
        caught instanceof Error
          ? caught.message
          : "Impossible de supprimer.",
    });
    }
  };

  const columns: Column<EventRow>[] = [
    { key: "title", label: "Événement" },
    { key: "place", label: "Lieu", render: (row) => row.place ?? "—" },
    {
      key: "event_at",
      label: "Date",
      render: (row) => row.event_at ? new Date(row.event_at).toLocaleString("fr-FR") : "—",
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <TableActions
          actions={[
            {
              label: "Modifier",
              icon: <PencilIcon />,
              variant: "primary",
              onClick: () => openEdit(row),
            },
            {
              label: "Supprimer",
              icon: <TrashBinIcon />,
              variant: "destructive",
              onClick: () => void remove(row.id_event),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeading
        title="Événements"
        description="Gérez les événements rattachés aux campagnes."
        action={<Button onClick={openCreate}>Nouvel événement</Button>}
      />

      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error} <button onClick={() => void reload()}>Réessayer</button></p>}
      <DataPanel title="Événements de collecte" rows={rows} columns={columns} loading={loading} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier l'événement" : "Nouvel événement"}</DialogTitle>
            <DialogDescription>Informations opérationnelles de l'événement.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {!editing && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium">Campagne *</label>
                <select
                  className="h-11 w-full rounded-[10px] border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                  value={campaignId}
                  onChange={(event) => setCampaignId(event.target.value)}
                >
                  <option value="">Sélectionner une campagne</option>
                  {campaignOptions.map((campaign) => (
                    <option key={campaign.id_campaign} value={campaign.id_campaign}>{campaign.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">Titre *</label>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">Description</label>
              <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Date</label>
              <Input type="datetime-local" value={eventAt} onChange={(event) => setEventAt(event.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Lieu</label>
              <Input value={place} onChange={(event) => setPlace(event.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Types de dons attendus</label>
              <Input value={types} onChange={(event) => setTypes(event.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Objectif (DA)</label>
              <Input type="number" min="0" step="0.01" value={goal} onChange={(event) => setGoal(event.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button
              disabled={title.trim().length < 1 || (!editing && !campaignId)}
              onClick={() => void save()}
            >
              Enregistrer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function toLocalDateTime(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
