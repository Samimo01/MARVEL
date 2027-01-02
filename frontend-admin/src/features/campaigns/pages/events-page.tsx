import { useState } from "react";
import { DataLoadError } from "@/components/shared/data-load-error";
import { PageHeading, DataPanel, type Column } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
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
import { useLocale, useTranslations } from "@/i18n";

type EventRow = CampaignEvent;

const donationTypeOptions = [
  { value: "Nature", labelKey: "donationTypes.nature" },
  { value: "Mixed", labelKey: "donationTypes.mixed" },
  { value: "Finnancial", labelKey: "donationTypes.finnancial" },
] as const;

export default function EventsPage() {
  const t = useTranslations("campaigns.events");
  const locale = useLocale();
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
  const campaignTitles = new Map(
    campaignOptions.map((campaign) => [campaign.id_campaign, campaign.title]),
  );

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
      showToast({ type: "success", message: t("feedback.saveSuccess") });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.saveError"),
      });
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t("feedback.confirmDelete"))) return;
    try {
      await removeEvent(id);
      showToast({ type: "success", message: t("feedback.deleteSuccess") });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.deleteError"),
      });
    }
  };

  const columns: Column<EventRow>[] = [
    { key: "title", label: t("table.event") },
    {
      key: "campaign",
      label: t("table.campaign"),
      render: (row) => campaignTitles.get(row.id_campaign) ?? row.id_campaign,
    },
    { key: "place", label: t("table.place"), render: (row) => row.place ?? "—" },
    {
      key: "event_at",
      label: t("table.date"),
      render: (row) =>
        row.event_at ? new Date(row.event_at).toLocaleString(locale) : "—",
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (row) => (
        <TableActions
          actions={[
            {
              label: t("actions.edit"),
              icon: <PencilIcon />,
              variant: "primary",
              onClick: () => openEdit(row),
            },
            {
              label: t("actions.delete"),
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
      <PageMeta title={t("meta.title")} description={t("meta.description")} />
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
        action={<Button onClick={openCreate}>{t("actions.create")}</Button>}
      />

      {error && (
        <DataLoadError
          message={error}
          retryLabel={t("feedback.retry")}
          onRetry={reload}
          isRetrying={loading}
        />
      )}
      <DataPanel
        title={t("table.title")}
        description={t("table.description")}
        rows={rows}
        columns={columns}
        loading={loading}
        loadingLabel={t("feedback.loading")}
        empty={t("table.empty")}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("dialog.editTitle") : t("dialog.createTitle")}
            </DialogTitle>
            <DialogDescription>{t("dialog.description")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {!editing && (
              <div className="sm:col-span-2">
                <label htmlFor="event-campaign" className="mb-1.5 block text-sm font-medium">
                  {t("dialog.campaign")} *
                </label>
                <select
                  id="event-campaign"
                  className="h-11 w-full rounded-[10px] border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                  value={campaignId}
                  onChange={(event) => setCampaignId(event.target.value)}
                >
                  <option value="">{t("dialog.selectCampaign")}</option>
                  {campaignOptions.map((campaign) => (
                    <option key={campaign.id_campaign} value={campaign.id_campaign}>{campaign.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="event-title" className="mb-1.5 block text-sm font-medium">
                {t("dialog.title")} *
              </label>
              <Input id="event-title" value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                {t("dialog.descriptionLabel")}
              </label>
              <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t("dialog.date")}
              </label>
              <Input type="datetime-local" value={eventAt} onChange={(event) => setEventAt(event.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t("dialog.place")}
              </label>
              <Input value={place} onChange={(event) => setPlace(event.target.value)} />
            </div>
            <div>
              <label htmlFor="event-donation-type" className="mb-1.5 block text-sm font-medium">
                {t("dialog.expectedDonationTypes")}
              </label>
              <select
                id="event-donation-type"
                className="h-11 w-full rounded-[10px] border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                value={types}
                onChange={(event) => setTypes(event.target.value)}
              >
                <option value="">{t("dialog.selectDonationType")}</option>
                {types &&
                  !donationTypeOptions.some((option) => option.value === types) && (
                    <option value={types}>{types}</option>
                  )}
                {donationTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t("dialog.goalLabel", { currency: t("currency") })}
              </label>
              <Input type="number" min="0" step="0.01" value={goal} onChange={(event) => setGoal(event.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("dialog.cancel")}
            </Button>
            <Button
              disabled={title.trim().length < 1 || (!editing && !campaignId)}
              onClick={() => void save()}
            >
              {t("dialog.save")}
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
