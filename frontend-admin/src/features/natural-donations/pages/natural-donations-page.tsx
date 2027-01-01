import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { useNaturalDonations } from "@/features/natural-donations/hooks/use-natural-donations";
import NaturalDonationTable from "@/features/natural-donations/components/natural-donation-table";
import NaturalDonationDialog from "@/features/natural-donations/components/natural-donation-dialog";
import type { NaturalDonationDetail } from "@/features/natural-donations/types";

export default function NaturalDonationsPage() {
  const { rows, loading, error, validate, reject, stockIn, reload, getDetail, planCollection, updateReception } =
    useNaturalDonations();

  const { showToast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [detail, setDetail] = useState<NaturalDonationDetail | null>(null);

  const run = async (fn: () => Promise<void>, successMessage: string) => {
    try {
      await fn();
      showToast({ type: "success", message: successMessage });
    } catch (e) {
      showToast({
        type: "error",
        message: e instanceof Error ? e.message : "Erreur.",
      });
    }
  };

  const openDetail = async (id: string) => {
    setDialogOpen(true);
    setDialogLoading(true);
    setDialogError("");
    setDetail(null);
    try {
      setDetail(await getDetail(id));
    } catch (caught) {
      setDialogError(caught instanceof Error ? caught.message : "Impossible de charger le détail.");
    } finally {
      setDialogLoading(false);
    }
  };

  const closeDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) setDetail(null);
  };

  return (
    <div>
      <PageHeading
        title="Dons en nature"
        description="Validez les déclarations, organisez leur réception et suivez les entrées en stock."
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button onClick={reload}>Réessayer</button>
        </p>
      )}

      <NaturalDonationTable
        rows={rows}
        loading={loading}
        onValidate={(id) => void run(() => validate(id), "Don en nature validé.")}
        onReject={(id) => {
          const reason = window.prompt(
            "Motif du refus (5 caractères minimum) :",
          );
          if (reason) void run(() => reject(id, reason), "Don en nature refusé.");
        }}
        onStockIn={(id) => {
          if (
            window.confirm(
              "Confirmer l'entrée en stock des articles conformes ?",
            )
          )
            void run(() => stockIn(id), "Articles ajoutés au stock.");
        }}
        onDetail={(id) => void openDetail(id)}
        onPlan={(row) => void openDetail(row.id_don_n)}
      />

      <NaturalDonationDialog
        open={dialogOpen}
        onOpenChange={closeDialog}
        detail={detail}
        loading={dialogLoading}
        error={dialogError}
        onPlan={async (plannedAt, address) => {
          if (!detail) return;
          await planCollection(detail.id_don_n, plannedAt, address);
          setDetail(await getDetail(detail.id_don_n));
        }}
        onReception={async (itemId, payload) => {
          if (!detail) return;
          await updateReception(detail.id_don_n, itemId, payload);
          setDetail(await getDetail(detail.id_don_n));
        }}
      />
    </div>
  );
}
