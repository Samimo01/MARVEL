import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress-bar";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Campaign } from "@/features/campaigns/types";
import { useLocale, useTranslations } from "@/i18n";

type Gauge = {
  goal: number | null;
  collected: number;
  percentage: number;
};
type Donation = {
  id_don_f: string;
  amount: number;
  status: string;
  created_at: string;
  is_anonymous: boolean;
};

export default function CampaignDetailDialog({
  open,
  onOpenChange,
  campaign,
  gauge,
  donations,
  loading,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: Campaign | null;
  gauge: Gauge | null;
  donations: Donation[];
  loading: boolean;
  error: string;
}) {
  const t = useTranslations("campaigns");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    draft: "draft",
    in_progress: "inProgress",
    published: "published",
    success: "completed",
    closed: "closed",
    invisible: "inactive",
  };
  const donationStatusKeys: Record<string, string> = {
    success: "succeeded",
    received: "received",
    pending: "pending",
    failed: "failed",
    refused: "refused",
  };
  const formatAmount = (amount: number) =>
    `${new Intl.NumberFormat(locale).format(amount)} ${t("currency")}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {campaign?.title ?? t("detail.defaultTitle")}
          </DialogTitle>
          <DialogDescription>
            {campaign?.description ?? t("detail.defaultDescription")}
          </DialogDescription>
        </DialogHeader>
        {loading && (
          <p className="text-sm text-gray-500">{t("feedback.loading")}</p>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {campaign && !loading && (
          <div className="space-y-5">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p>
                <span className="text-gray-500">{t("detail.status")}:</span>{" "}
                {statusKeys[campaign.status.toLowerCase()]
                  ? t(`statuses.${statusKeys[campaign.status.toLowerCase()]}`)
                  : campaign.status}
              </p>
              <p>
                <span className="text-gray-500">{t("detail.goal")}:</span>{" "}
                {gauge?.goal ? formatAmount(Number(gauge.goal)) : "—"}
              </p>
              <p>
                <span className="text-gray-500">{t("detail.collected")}:</span>{" "}
                {gauge ? formatAmount(Number(gauge.collected)) : "—"}
              </p>
              <p>
                <span className="text-gray-500">{t("detail.progress")}:</span>{" "}
                {gauge
                  ? `${new Intl.NumberFormat(locale, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    }).format(gauge.percentage)} %`
                  : "—"}
              </p>
              {gauge && (
                <Progress
                  aria-label={t("detail.progress")}
                  className="w-full sm:col-span-2"
                  value={Math.min(Math.max(gauge.percentage, 0), 100)}
                />
              )}
              {campaign.closure_reason && (
                <p className="sm:col-span-2">
                  <span className="text-gray-500">
                    {t("detail.closureReason")}:
                  </span>{" "}
                  {campaign.closure_reason}
                </p>
              )}
            </div>
            <div>
              <h3 className="mb-3 font-medium">{t("detail.donations")}</h3>
              {donations.length === 0 ? (
                <p className="text-sm text-gray-500">
                  {t("detail.emptyDonations")}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="w-full min-w-[480px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                        <TableCell isHeader scope="col">
                          {t("detail.donationColumns.amount")}
                        </TableCell>
                        <TableCell isHeader scope="col">
                          {t("detail.donationColumns.status")}
                        </TableCell>
                        <TableCell isHeader scope="col">
                          {t("detail.donationColumns.date")}
                        </TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {donations.map((donation) => (
                        <TableRow key={donation.id_don_f}>
                          <TableCell>{formatAmount(Number(donation.amount))}</TableCell>
                          <TableCell>
                            {donationStatusKeys[donation.status.toLowerCase()]
                              ? t(
                                  `donationStatuses.${donationStatusKeys[donation.status.toLowerCase()]}`,
                                )
                              : donation.status}
                          </TableCell>
                          <TableCell>
                            {new Date(donation.created_at).toLocaleDateString(
                              locale,
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
