import { StatusPill } from "@/components/shared/feature-page";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BeneficiaryFileDetail } from "@/features/beneficiaries/types";

type BeneficiaryDetailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: BeneficiaryFileDetail | null;
  loading: boolean;
  error: string;
};

export default function BeneficiaryDetailDialog({
  open,
  onOpenChange,
  detail,
  loading,
  error,
}: BeneficiaryDetailDialogProps) {

  const requestOriginLabels = detail
    ? [
      { label: "Besoin", value: detail.origin_request.nature_need ?? "—" },
      { label: "Localité", value: detail.origin_request.address ?? "—" },
      { label: "Statut", value: detail.origin_request.status },
      {
        label: "Date de la demande",
        value: new Date(detail.origin_request.request_at).toLocaleDateString("fr-FR"),
      },
      {
        label: "Date de réponse",
        value: detail.origin_request.reply_at
          ? new Date(detail.origin_request.reply_at).toLocaleDateString("fr-FR")
          : "—",
      },
      { label: "Motif", value: detail.origin_request.reason ?? "—" },
      { label: "Type de demande", value: detail.origin_request.help_request_type ?? "—" },
      { label: "Dénomination", value: detail.origin_request.denomination ?? "—" },
      {
        label: "Numéro d'immatriculation",
        value: detail.origin_request.registration_number ?? "—",
      },
      { label: "Représentant", value: detail.origin_request.representative_name ?? "—" },
      {
        label: "Fonction du représentant",
        value: detail.origin_request.representative_role ?? "—",
      },
      { label: "Soutien public", value: detail.origin_request.public_support ?? "—" },
      { label: "Nombre de personnes", value: detail.origin_request.number_of_people ?? "—" },
      {
        label: "Composition du foyer",
        value: detail.origin_request.household_composition ?? "—",
      },
      {
        label: "Situation professionnelle",
        value: detail.origin_request.employment_status ?? "—",
      },
      { label: "Revenus", value: detail.origin_request.income ?? "—" },
    ]
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Dossier bénéficiaire</DialogTitle>
          <DialogDescription>
            Informations du bénéficiaire, demande d'origine et distributions.
          </DialogDescription>
        </DialogHeader>

        {loading && <p role="status">Chargement…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        {detail && !loading && (
          <div className="space-y-5">

            {/* Nom + Statut dossier (cloturé, suspendu, ...) */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {detail?.beneficiary.firstname} {detail?.beneficiary.lastname}
                </p>
                <p className="text-sm text-gray-500">{detail?.beneficiary.email}</p>
              </div>
              <StatusPill
                value={
                  detail?.status === "activated"
                    ? "Actif"
                    : detail?.status === "Suspended"
                      ? "Suspendu"
                      : "Clôturé"
                }
              />
            </div>

            <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
              <p><strong>Téléphone :</strong> {detail?.beneficiary.tel ?? "—"}</p>
              <p><strong>Création du dossier :</strong> {new Date(detail?.created_at).toLocaleDateString("fr-FR")}</p>
            </div>

            {/* Champs request origin */}
            <div>
              <h3 className="mb-2 font-medium">Origine de demande</h3>
              <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
                {requestOriginLabels.map(({ label, value }) => (
                  <p key={label}>
                    <strong>{label} :</strong> {value}
                  </p>
                ))}
              </div>
            </div>

            {/*Distributions reçues */}
            <div>
              <h3 className="mb-2 font-medium">Distributions reçues</h3>
              {detail?.distributions_received.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune distribution enregistrée.</p>
              ) : (
                <div className="divide-y rounded-lg border">
                  {detail?.distributions_received.map((distribution) => (
                    <div key={distribution.id_distribution} className="px-4 py-3 text-sm">
                      <div className="flex justify-between gap-3">
                        <span>{distribution.status}</span>
                        <span className="text-gray-500">
                          {distribution.distribution_date
                            ? new Date(distribution.distribution_date).toLocaleDateString("fr-FR")
                            : "Date non définie"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-400">
                        {distribution.lines.length} ligne(s)
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
