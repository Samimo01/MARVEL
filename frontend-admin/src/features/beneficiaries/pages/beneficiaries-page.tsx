import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBeneficiaries } from "@/features/beneficiaries/hooks/use-beneficiaries";
import BeneficiaryTable from "@/features/beneficiaries/components/beneficiary-table";
import BeneficiaryDetailDialog from "@/features/beneficiaries/components/beneficiary-detail-dialog";
import type { BeneficiaryFile } from "@/features/beneficiaries/types";

export default function BeneficiariesPage() {
  const {
    data,
    loading,
    error,
    reload,
    total,
    page,
    pageSize,
    search,
    setSearch,
    status,
    setStatus,
    statuses,
    setPage,
    canManage,
    detail,
    detailLoading,
    detailError,
    openDetail,
    updateStatus,
    close,
  } = useBeneficiaries();
  const { showToast } = useToast();
  const [detailOpen, setDetailOpen] = useState(false);

  const reportError = (caught: unknown, fallback: string) => {
    showToast({
      type: "error",
      message: caught instanceof Error ? caught.message : fallback,
    });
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
      reportError(caught, errorMessage);
    }
  };

  const showDetail = (row: BeneficiaryFile) => {
    setDetailOpen(true);
    void openDetail(row);
  };

  return (
    <div>
      <PageHeading
        title="Bénéficiaires"
        description="Suivi des dossiers bénéficiaires de l'association."
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button type="button" className="font-medium underline" onClick={() => void reload()}>
            Réessayer
          </button>
        </p>
      )}

      {/* Elements filtrage */}
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un bénéficiaire"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par statut"
        >
          <option value="all">Tous les statuts</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item === "activated"
                ? "Actif"
                : item === "Suspended"
                  ? "Suspendu"
                  : "Clôturé"}
            </option>
          ))}
        </select>
      </div>

      <BeneficiaryTable
        rows={data}
        loading={loading}
        canManage={canManage}
        onDetail={showDetail}
        onSuspend={(row) => {
          if (window.confirm("Suspendre ce dossier bénéficiaire ?")) {
            void runAction(
              () => updateStatus(row.id_ben_file, "Suspended"),
              "Dossier bénéficiaire suspendu.",
              "Impossible de suspendre.",
            );
          }
        }}
        onReactivate={(row) => {
          if (window.confirm("Réactiver ce dossier bénéficiaire ?")) {
            void runAction(
              () => updateStatus(row.id_ben_file, "activated"),
              "Dossier bénéficiaire réactivé.",
              "Impossible de réactiver.",
            );
          }
        }}
        onClose={(row) => {
          if (window.confirm("Clôturer définitivement ce dossier ?")) {
            void runAction(
              () => close(row.id_ben_file),
              "Dossier bénéficiaire clôturé.",
              "Impossible de clôturer.",
            );
          }
        }}
      />

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
        <span>
          {total === 0 ? 0 : (page - 1) * pageSize + 1}-
          {Math.min(page * pageSize, total)} sur {total}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Précédent
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page * pageSize >= total}
            onClick={() => setPage(page + 1)}
          >
            Suivant
          </Button>
        </div>
      </div>

      <BeneficiaryDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        detail={detail}
        loading={detailLoading}
        error={detailError}
      />
    </div>
  );
}
