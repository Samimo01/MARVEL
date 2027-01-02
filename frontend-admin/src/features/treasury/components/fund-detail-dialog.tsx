import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Fund } from "@/features/treasury/types";
import { useLocale, useTranslations } from "@/i18n";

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
  const t = useTranslations("treasury");
  const locale = useLocale();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("detail.title")}</DialogTitle>
          <DialogDescription>{t("detail.description")}</DialogDescription>
        </DialogHeader>
        {loading && <p role="status">{t("feedback.loading")}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {fund && !loading && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-gray-500">{t("detail.identifier")}</dt>
              <dd className="font-mono">{fund.id_fund}</dd>
            </div>
            <div>
              <dt className="text-gray-500">{t("detail.amount")}</dt>
              <dd>
                {Number(fund.amount).toLocaleString(locale)} {t("currency")}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">{t("detail.category")}</dt>
              <dd>{fund.category ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">{t("detail.date")}</dt>
              <dd>{new Date(fund.transaction_at).toLocaleString(locale)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-gray-500">{t("detail.event")}</dt>
              <dd>{eventName ?? fund.id_event ?? "—"}</dd>
              {eventNameError && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {t("detail.eventUnavailable")}: {eventNameError}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <dt className="text-gray-500">{t("detail.proof")}</dt>
              <dd>
                {fund.justificative?.startsWith("http") ? (
                  <a
                    href={fund.justificative}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-600 underline"
                  >
                    {t("detail.openProof")}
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
