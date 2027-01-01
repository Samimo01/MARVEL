import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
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
import { openSupportingDocument } from "@/features/requests/api";
import RequestReasonDialog from "@/features/requests/components/request-reason-dialog";
import RequestTable from "@/features/requests/components/request-table";
import {
  requestId,
  useRequests,
} from "@/features/requests/hooks/use-requests";
import type {
  ProcessingRequestListItem,
  RequestStatus,
} from "@/features/requests/types";

const requestStatuses: { value: RequestStatus; label: string }[] = [
  { value: "Submissive", label: "Soumise" },
  { value: "In_progress", label: "En cours" },
  { value: "Incomplete", label: "Complément demandé" },
  { value: "Accept", label: "Acceptée" },
  { value: "Refuse", label: "Refusée" },
];

export default function RequestsPage() {
  const {
    items,
    total,
    page,
    pageSize,
    loading,
    error,
    reload,
    requestType,
    setRequestType,
    status,
    setStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    setPage,
    detail,
    detailLoading,
    detailError,
    actionLoading,
    openDetail,
    review,
    approve,
    reject,
    requestComplement,
  } = useRequests();
  const { showToast } = useToast();
  const [detailOpen, setDetailOpen] = useState(false);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [reasonAction, setReasonAction] = useState<"reject" | "complement">(
    "reject",
  );
  const [selected, setSelected] = useState<ProcessingRequestListItem | null>(
    null,
  );

  const run = (
    action: () => Promise<unknown>,
    successMessage: string,
  ) => {
    void action()
      .then(() => showToast({ type: "success", message: successMessage }))
      .catch((caught) =>
        showToast({
          type: "error",
          message: caught instanceof Error ? caught.message : "Erreur.",
        }),
      );
  };

  const showDetail = (row: ProcessingRequestListItem) => {
    setDetailOpen(true);
    void openDetail(requestId(row));
  };

  const beginReasonAction = (
    row: ProcessingRequestListItem,
    action: "reject" | "complement",
  ) => {
    setSelected(row);
    setReasonAction(action);
    setReasonOpen(true);
  };

  const submitReason = async (reason: string) => {
    if (!selected) return;
    const id = requestId(selected);
    if (reasonAction === "reject") {
      await reject(id, reason);
      showToast({ type: "success", message: "Demande refusée." });
    } else {
      await requestComplement(id, reason);
      showToast({ type: "success", message: "Complément demandé." });
    }
  };

  const openDocument = (requestIdValue: string, documentId: string) => {
    void openSupportingDocument(requestIdValue, documentId).catch((caught) =>
        showToast({
          type: "error",
          message:
            caught instanceof Error
              ? caught.message
              : "Impossible d'ouvrir le justificatif.",
        }),
      );
  };

  const detailRequestId = detail ? requestId(detail) : "";

  return (
    <div>
      <PageHeading
        title="Demandes à traiter"
        description="Examinez les demandes d'aide et de bénévolat."
      />
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void reload()}
          >
            Réessayer
          </button>
        </p>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <select
          value={requestType}
          onChange={(event) =>
            setRequestType(
              event.target.value as
                | "all"
                | "individual"
                | "association"
                | "volunteer",
            )
          }
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par type de demande"
        >
          <option value="all">Tous les types</option>
          <option value="individual">Aide individuelle</option>
          <option value="association">Aide association</option>
          <option value="volunteer">Bénévolat</option>
        </select>
        <select
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as RequestStatus | "all")
          }
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par statut"
        >
          <option value="all">Tous les statuts</option>
          {requestStatuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => setDateFrom(event.target.value)}
          aria-label="Date de début"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
          aria-label="Date de fin"
        />
      </div>
      <RequestTable
        rows={items}
        loading={loading}
        actionLoading={actionLoading}
        onDetail={showDetail}
        onReview={(row) =>
          run(() => review(requestId(row)), "Demande prise en charge.")
        }
        onApprove={(row) => {
          if (window.confirm("Approuver cette demande ?")) {
            run(() => approve(requestId(row)), "Demande approuvée.");
          }
        }}
        onReject={(row) => beginReasonAction(row, "reject")}
        onComplement={(row) => beginReasonAction(row, "complement")}
      />
      <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
        <span>
          {total === 0 ? 0 : (page - 1) * pageSize + 1}–
          {Math.min(page * pageSize, total)} sur {total}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            Précédent
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page * pageSize >= total || loading}
            onClick={() => setPage(page + 1)}
          >
            Suivant
          </Button>
        </div>
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Détail de la demande</DialogTitle>
            <DialogDescription>
              Informations de la demande et justificatifs associés.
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
              <div className="grid gap-2 rounded-lg border p-4 text-sm sm:grid-cols-2">
                <p>
                  <strong>Type :</strong>{" "}
                  {detail.request_type === "volunteer"
                    ? "Bénévolat"
                    : detail.request.help_request_type === "individual"
                      ? "Aide individuelle"
                      : detail.request.help_request_type === "association"
                        ? "Aide association"
                        : "Aide"}
                </p>
                <p>
                  <strong>Statut :</strong> {detail.request.status}
                </p>
                <p>
                  <strong>Demandeur :</strong>{" "}
                  {detail.request.id_user_request ?? "—"}
                </p>
                <p>
                  <strong>Soumise le :</strong>{" "}
                  {new Date(detail.request.request_at).toLocaleString("fr-FR")}
                </p>
                {detail.request.status !== "Refuse" && (
                  <>
                    <p>
                      <strong>Réponse le :</strong>{" "}
                      {detail.request.reply_at
                        ? new Date(detail.request.reply_at).toLocaleString(
                            "fr-FR",
                          )
                        : "—"}
                    </p>
                    <p>
                      <strong>Motif :</strong> {detail.request.reason ?? "—"}
                    </p>
                  </>
                )}
                {detail.request_type === "volunteer" ? (
                  <>
                    <p>
                      <strong>Disponibilités :</strong>{" "}
                      {detail.request.availability ?? "—"}
                    </p>
                    <p>
                      <strong>Compétences :</strong>{" "}
                      {detail.request.skills.join(", ") || "—"}
                    </p>
                    <p className="sm:col-span-2">
                      <strong>Motivations :</strong>{" "}
                      {detail.request.motivations ?? "—"}
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      <strong>Besoin :</strong>{" "}
                      {detail.request.nature_need ?? "—"}
                    </p>
                    <p>
                      <strong>Adresse :</strong>{" "}
                      {detail.request.address ?? "—"}
                    </p>
                    {detail.request.help_request_type === "individual" && (
                      <>
                        <p>
                          <strong>Personnes :</strong>{" "}
                          {detail.request.number_of_people ?? "—"}
                        </p>
                        <p>
                          <strong>Composition du foyer :</strong>{" "}
                          {detail.request.household_composition ?? "—"}
                        </p>
                        <p>
                          <strong>Emploi :</strong>{" "}
                          {detail.request.employment_status ?? "—"}
                        </p>
                        <p>
                          <strong>Revenu :</strong>{" "}
                          {detail.request.income ?? "—"}
                        </p>
                      </>
                    )}
                    {detail.request.help_request_type === "association" && (
                      <>
                        <p>
                          <strong>Association :</strong>{" "}
                          {detail.request.denomination ?? "—"}
                        </p>
                        <p>
                          <strong>N° d'enregistrement :</strong>{" "}
                          {detail.request.registration_number ?? "—"}
                        </p>
                        <p>
                          <strong>Représentant :</strong>{" "}
                          {detail.request.representative_name ?? "—"}
                        </p>
                        <p>
                          <strong>Fonction :</strong>{" "}
                          {detail.request.representative_role ?? "—"}
                        </p>
                        <p>
                          <strong>Soutien public :</strong>{" "}
                          {detail.request.public_support ?? "—"}
                        </p>
                      </>
                    )}
                  </>
                )}
              </div>
              {detail.request.status === "Refuse" && (
                <section className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                  <h3 className="font-semibold text-red-800 dark:text-red-200">
                    Informations sur le refus
                  </h3>
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">
                        Réponse le
                      </p>
                      <p>
                        {detail.request.reply_at
                          ? new Date(detail.request.reply_at).toLocaleString(
                              "fr-FR",
                            )
                          : "—"}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="font-medium text-gray-700 dark:text-gray-300">
                        Motif
                      </p>
                      <p className="whitespace-pre-wrap">
                        {detail.request.reason ?? "—"}
                      </p>
                    </div>
                  </div>
                </section>
              )}
              <div>
                <h3 className="mb-2 font-medium">Justificatifs</h3>
                {detail.documents.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Aucun justificatif disponible pour cette demande.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {detail.documents.map((document) => (
                      <li
                        key={document.id_supp_doc}
                        className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
                      >
                        <span>{document.title ?? "Justificatif PDF"}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            openDocument(detailRequestId, document.id_supp_doc)
                          }
                        >
                          Ouvrir
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <RequestReasonDialog
        open={reasonOpen}
        onOpenChange={setReasonOpen}
        decision={reasonAction}
        pending={actionLoading}
        onSubmit={submitReason}
      />
    </div>
  );
}
