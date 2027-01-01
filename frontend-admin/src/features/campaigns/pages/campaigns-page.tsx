import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { useCampaigns } from "@/features/campaigns/hooks/use-campaigns";
import CampaignTable from "@/features/campaigns/components/campaign-table";
import { Button } from "@/components/ui/button";
import CampaignDialog from "@/features/campaigns/components/campaign-dialog";
import CampaignDetailDialog from "@/features/campaigns/components/campaign-detail-dialog";
import type { Campaign } from "@/features/campaigns/types";

export default function CampaignsPage() {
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
        message: e instanceof Error ? e.message : "Erreur.",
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
        caught instanceof Error ? caught.message : "Impossible de charger la campagne.",
      );

    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="Campagnes"
        description="Créez, publiez et suivez les campagnes de collecte."
        action={
          <Button onClick={openCreate}>Nouvelle campagne</Button>
        }
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button onClick={reload}>Réessayer</button>
        </p>
      )}
      <CampaignTable
        rows={rows}
        loading={loading}
        onPublish={(id) => void run(() => publish(id), "Campagne publiée.")}
        onClose={(id) => {
          if (window.confirm("Clôturer cette campagne ?"))
            void run(() => close(id), "Campagne clôturée.");
        }}
        onDetail={(id) => void openDetail(id)}
        onEdit={(row) => {
          setEditing(row);
          setFormOpen(true);
        }}
        onDeactivate={(id) => {
          if (window.confirm("Désactiver cette campagne ?"))
            void run(() => deactivate(id), "Campagne désactivée.");
        }}
        onDelete={(id) => {
          if (window.confirm("Supprimer définitivement cette campagne ?"))
            void run(() => remove(id), "Campagne supprimée.");
        }}
      />

      <CampaignDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editing}
        onSave={async (payload) => {
          if (editing) {
            await update(editing.id_campaign, payload);
            showToast({ type: "success", message: "Campagne mise à jour." });
          } else {
            await create(payload);
            showToast({ type: "success", message: "Campagne créée." });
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
