import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FinancialDonation, PaymentStatus } from "@/features/financial-donations/types";
import { useLocale, useTranslations } from "@/i18n";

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
  const t = useTranslations("financialDonations");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    failure: "failure",
    failed: "failure",
    pending: "pending",
    success: "success",
    paid: "success",
  };
  const translateStatus = (status: string) => {
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`statuses.${key}`) : status;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        
        <DialogHeader>
          <DialogTitle>{t("detail.title")}</DialogTitle>
          <DialogDescription>
            {t("detail.description")}
          </DialogDescription>
        </DialogHeader>
        
        {loading && <p role="status">{t("feedback.loading")}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        {donation && !loading && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-gray-500">{t("detail.reference")}</dt>
              <dd className="font-mono">{donation.id_don_f}</dd>
            </div>

            <div>
              <dt className="text-gray-500">{t("detail.amount")}</dt>
              <dd>
                {new Intl.NumberFormat(locale).format(Number(donation.amount))}{" "}
                {t("currency")}
              </dd>
            </div>

            <div>
              <dt className="text-gray-500">{t("detail.paymentStatus")}</dt>
              <dd>
                {translateStatus(paymentStatus?.status ?? donation.status)}
              </dd>
            </div>

            <div>
              <dt className="text-gray-500">{t("detail.paidAt")}</dt>
              <dd>
                {paymentStatus?.paid_at
                  ? new Date(paymentStatus.paid_at).toLocaleString(locale)
                  : "—"}
              </dd>
            </div>

            <div>
              <dt className="text-gray-500">{t("detail.paymentReference")}</dt>
              <dd>{paymentStatus?.reference_payment ?? donation.reference_payment ?? "—"}</dd>
            </div>

            <div>
              <dt className="text-gray-500">{t("detail.campaign")}</dt>
              <dd className="font-mono">{donation.id_campaign}</dd>
            </div>

            {donation.failure_reason && (
              <div className="sm:col-span-2">
                <dt className="text-gray-500">{t("detail.failureReason")}</dt>
                <dd>{donation.failure_reason}</dd>
              </div>
            )}
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}
