import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FinancialDonation, PaymentStatus } from "@/features/financial-donations/types";

export default function DonationDetailDialog({
  open,
  onOpenChange,
  donation,
  paymentStatus,
  loading,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  donation: FinancialDonation | null;
  paymentStatus: PaymentStatus | null;
  loading: boolean;
  error: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        
        <DialogHeader>
          <DialogTitle>Détail du don financier</DialogTitle>
          <DialogDescription>
            Informations du don et état de paiement retournés par le backend.
          </DialogDescription>
        </DialogHeader>
        
        {loading && <p role="status">Chargement…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        {donation && !loading && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-gray-500">Référence</dt>
              <dd className="font-mono">{donation.id_don_f}</dd>
            </div>

            <div>
              <dt className="text-gray-500">Montant</dt>
              <dd>{Number(donation.amount).toLocaleString("fr-FR")} DA</dd>
            </div>

            <div>
              <dt className="text-gray-500">Statut de paiement</dt>
              <dd>{paymentStatus?.status ?? donation.status}</dd>
            </div>

            <div>
              <dt className="text-gray-500">Payé le</dt>
              <dd>
                {paymentStatus?.paid_at
                  ? new Date(paymentStatus.paid_at).toLocaleString("fr-FR")
                  : "—"}
              </dd>
            </div>

            <div>
              <dt className="text-gray-500">Référence de paiement</dt>
              <dd>{paymentStatus?.reference_payment ?? donation.reference_payment ?? "—"}</dd>
            </div>

            <div>
              <dt className="text-gray-500">Campagne</dt>
              <dd className="font-mono">{donation.id_campaign}</dd>
            </div>

            {donation.failure_reason && (
              <div className="sm:col-span-2">
                <dt className="text-gray-500">Motif d’échec</dt>
                <dd>{donation.failure_reason}</dd>
              </div>
            )}
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}
