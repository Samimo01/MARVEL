import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import { useDistributions } from "@/features/distributions/hooks/use-distributions";
import DistributionTable from "@/features/distributions/components/distribution-table";
import DistributionDialog from "@/features/distributions/components/distribution-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Distribution, DistributionListItem } from "@/features/distributions/types";
export default function DistributionsPage() {
  const {
    data,
    loading,
    error,
    reload,
    status,
    setStatus,
    statuses,
    stocks,
    beneficiaries,
    beneficiaryNames: additionalBeneficiaryNames,
    detail,
    detailLoading,
    detailError,
    openDetail,
    canManage,
    canPerformStockActions,
    create,
    update,
    stockOut,
    confirm,
    cancel,
  } = useDistributions();
  const { showToast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editing, setEditing] = useState<Distribution | null>(null);
  const beneficiaryNameById = new Map(
    beneficiaries.map((beneficiary) => [
      beneficiary.id_ben_file,
      `${beneficiary.beneficiary.firstname} ${beneficiary.beneficiary.lastname}`.trim(),
    ]),
  );
  Object.entries(additionalBeneficiaryNames).forEach(([id, name]) => {
    beneficiaryNameById.set(id, name);
  });
  const stockTitleById = new Map(
    stocks.map((stock) => [stock.id_stock, stock.title]),
  );
  const detailBeneficiary = detail
    ? beneficiaryNameById.get(detail.id_ben_file)
    : undefined;

  const showDetail = (row: DistributionListItem) => {
    setDetailOpen(true);
    void openDetail(row.id_distribution);
  };

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
    errorMessage: string,
  ) => {
    try {
      await action();
      showToast({ type: "success", message: successMessage });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error ? caught.message : errorMessage,
      });
    }
  };

  const openEdit = async (row: DistributionListItem) => {
    const full = await openDetail(row.id_distribution);
    if (full) {
      setEditing(full);
      setFormOpen(true);
    }
  };

  return (
    <div>
      <PageHeading
        title="Distributions"
        description="Suivez la préparation et la remise des aides."
        action={
          canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              Nouvelle distribution
            </Button>
          ) : undefined
        }
      />
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button type="button" className="font-medium underline" onClick={() => void reload()}>
            Réessayer
          </button>
        </p>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px]">
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par statut"
        >
          <option value="all">Tous les statuts</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item === "Planned"
                ? "Planifiée"
                : item === "Exited"
                  ? "Stock sorti"
                  : item === "Delivered_confirmed"
                    ? "Distribuée"
                    : "Annulée"}
            </option>
          ))}
        </select>
      </div>
      <DistributionTable
        rows={data}
        beneficiaryNames={beneficiaryNameById}
        loading={loading}
        canPerformStockActions={canPerformStockActions}
        onDetail={showDetail}
        onEdit={(row) => void openEdit(row)}
        onStockOut={(row) => {
          if (window.confirm("Effectuer la sortie de stock ?")) {
            void runAction(
              () => stockOut(row.id_distribution),
              "Sortie de stock effectuée.",
              "Sortie impossible.",
            );
          }
        }}
        onConfirm={(row) => {
          if (window.confirm("Confirmer la remise au bénéficiaire ?")) {
            void runAction(
              () => confirm(row.id_distribution),
              "Distribution confirmée.",
              "Confirmation impossible.",
            );
          }
        }}
        onCancel={(row) => {
          if (window.confirm("Annuler cette distribution ?")) {
            void runAction(
              () => cancel(row.id_distribution),
              "Distribution annulée.",
              "Annulation impossible.",
            );
          }
        }}
      />

      <DistributionDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        distribution={editing}
        beneficiaries={beneficiaries}
        stocks={stocks}
        onSave={async (payload) => {
          if (editing) {
            await update(editing.id_distribution, payload);
            showToast({ type: "success", message: "Distribution mise à jour." });
          } else {
            await create(payload as never);
            showToast({ type: "success", message: "Distribution créée." });
          }
        }}
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Distribution</DialogTitle>
            <DialogDescription>
              Statut, date prévue et lignes de stock.
            </DialogDescription>
          </DialogHeader>

          {detailLoading && <p role="status">Chargement…</p>}
          {detailError && (
            <p role="alert" className="text-sm text-red-600">
              {detailError}
            </p>
          )}

          {detail && !detailLoading && (
            <div className="space-y-4">
              <p className="text-sm">
                <strong>Dossier :</strong>{" "}
                {detailBeneficiary ?? "Nom indisponible"}
              </p>
              <p className="text-sm">
                <strong>Date :</strong>{" "}
                {detail.distribution_date
                  ? new Date(detail.distribution_date).toLocaleString("fr-FR")
                  : "Non définie"}
              </p>
              <p className="text-sm">
                <strong>Statut :</strong> {detail.status}
              </p>

              <div className="divide-y rounded-lg border">
                {detail.lines.map((line) => (
                  <div key={line.id_distribution_line} className="px-4 py-3 text-sm">
                    {stockTitleById.get(line.id_stock) ??
                      "Nom d'article indisponible"}{" "}
                    — quantité{" "}
                    {line.quantity}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
