import { useState } from "react";
import { DataLoadError } from "@/components/shared/data-load-error";
import { PageHeading } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
import { useToast } from "@/components/shared/toast-provider";
import { useCampaigns } from "@/features/campaigns/hooks/use-campaigns";
import CampaignTable from "@/features/campaigns/components/campaign-table";
import { Button } from "@/components/ui/button";
import CampaignDialog from "@/features/campaigns/components/campaign-dialog";
import CampaignDetailDialog from "@/features/campaigns/components/campaign-detail-dialog";
import type { Campaign } from "@/features/campaigns/types";
import { useTranslations } from "@/i18n";

export default function CampaignsPage() {
  const t = useTranslations("campaigns");
  const { rows, loading, error, publish, close, reload, create, update, deactivate, remove, getDetail, getGauge, getDonations } = useCampaigns();
  const { showToast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailCampaign, setDetailCampaign] = useState<Campaign | null>(null);
  const [gauge, setGauge] = useState<{ goal: number | null; collected: number; percentage: number } | null>(null);
  const [detailDonations, setDetailDonations] = useState<Array<{ id_don_f: string; amount: number; status: string; created_at: string; is_anonymous: boolean }>>([]);
  
  const run = async (action: () => Promise<void>, successMessage: string) => {
    try {
      await action();
      showToast({ type: "success", message: successMessage });
    } catch (e) {
      showToast({
        type: "error",
        message: e instanceof Error ? e.message : t("feedback.unexpected"),
      });
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setGauge(null);
    setDetailDonations([]);

    try {
      const [campaign, campaignGauge, donations] = await Promise.all([
        getDetail(id),
        getGauge(id),
        getDonations(id),
      ]);
      setDetailCampaign(campaign);
      setGauge(campaignGauge);
      setDetailDonations(donations);
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : t("feedback.detailLoadError"),
      );
    } finally {
      setDetailLoading(false);
    }
  };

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
      <CampaignTable
        rows={rows}
        loading={loading}
        onPublish={(id) =>
          void run(() => publish(id), t("feedback.publishSuccess"))
        }
        onClose={(id) => {
          if (window.confirm(t("feedback.confirmClose")))
            void run(() => close(id), t("feedback.closeSuccess"));
        }}
        onDetail={(id) => void openDetail(id)}
        onEdit={(row) => {
          setEditing(row);
          setFormOpen(true);
        }}
        onDeactivate={(id) => {
          if (window.confirm(t("feedback.confirmDeactivate")))
            void run(() => deactivate(id), t("feedback.deactivateSuccess"));
        }}
        onDelete={(id) => {
          if (window.confirm(t("feedback.confirmDelete")))
            void run(() => remove(id), t("feedback.deleteSuccess"));
        }}
      />

      <CampaignDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editing}
        onSave={async (payload) => {
          if (editing) {
            await update(editing.id_campaign, payload);
            showToast({
              type: "success",
              message: t("feedback.updateSuccess"),
            });
          } else {
            await create(payload);
            showToast({ type: "success", message: t("feedback.createSuccess") });
          }
        }}
      />

      <CampaignDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        campaign={detailCampaign}
        gauge={gauge}
        donations={detailDonations}
        loading={detailLoading}
        error={detailError}
      />
    </div>
  );
}
