import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Fund } from "@/features/treasury/types";

export default function FundDetailDialog({
  open,
  onOpenChange,
  fund,
  eventName,
  eventNameError,
  loading,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fund: Fund | null;
  eventName: string | null;
  eventNameError: string;
  loading: boolean;
  error: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Détail de l’opération financière</DialogTitle>
          <DialogDescription>Informations enregistrées dans la trésorerie.</DialogDescription>
        </DialogHeader>
        {loading && <p role="status">Chargement…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {fund && !loading && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-gray-500">Identifiant</dt>
              <dd className="font-mono">{fund.id_fund}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Montant</dt>
              <dd>{Number(fund.amount).toLocaleString("fr-FR")} DA</dd>
            </div>
            <div>
              <dt className="text-gray-500">Catégorie</dt>
              <dd>{fund.category ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Date</dt>
              <dd>{new Date(fund.transaction_at).toLocaleString("fr-FR")}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-gray-500">Événement</dt>
              <dd>{eventName ?? fund.id_event ?? "—"}</dd>
              {eventNameError && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  Nom de l’événement indisponible : {eventNameError}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <dt className="text-gray-500">Justificatif</dt>
              <dd>
                {fund.justificative?.startsWith("http") ? (
                  <a
                    href={fund.justificative}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-600 underline"
                  >
                    Ouvrir le justificatif
                  </a>
                ) : (
                  fund.justificative ?? "—"
                )}
              </dd>
            </div>
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}
