import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { FinancialDonation } from "@/features/financial-donations/types";
import type { Campaign } from "@/features/campaigns/types";
import { DownloadIcon, EyeIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";
type DonationRow = FinancialDonation & { canDownloadReceipt: boolean };
type CampaignOption = Pick<Campaign, "id_campaign" | "title">;

export default function DonationTable({
  rows,
  campaigns,
  loading,
  onReceipt,
  onDetail,
}: {
  rows: DonationRow[];
  campaigns: CampaignOption[];
  loading: boolean;
  onReceipt: (id: string) => void;
  onDetail: (id: string) => void;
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
  const campaignTitles = new Map(
    campaigns.map((campaign) => [campaign.id_campaign, campaign.title]),
  );

  const columns: Column<DonationRow>[] = [
    {
      key: "id_don_f",
      label: t("table.reference"),
      render: (r) => (
        <span className="font-mono text-xs">{r.id_don_f.slice(0, 8)}…</span>
      ),
    },
    {
      key: "amount",
      label: t("table.amount"),
      render: (r) => (
        <strong>
          {new Intl.NumberFormat(locale).format(Number(r.amount))}{" "}
          {t("currency")}
        </strong>
      ),
    },
    {
      key: "campaign",
      label: t("table.campaign"),
      render: (r) => campaignTitles.get(r.id_campaign) ?? r.id_campaign,
    },
    {
      key: "created_at",
      label: t("table.date"),
      render: (r) => new Date(r.created_at).toLocaleDateString(locale),
    },
    {
      key: "status",
      label: t("table.status"),
      render: (r) => (
        <StatusPill value={translateStatus(r.status)} colorValue={r.status} />
      ),
    },
    {
      key: "is_anonymous",
      label: t("table.donor"),
      render: (r) =>
        r.is_anonymous ? t("donor.anonymous") : t("donor.identified"),
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (r) => (
        <TableActions
          actions={[
            {
              label: t("actions.detail"),
              icon: <EyeIcon />,
              onClick: () => onDetail(r.id_don_f),
            },
            {
              label: t("actions.showReceipt"),
              tooltip: r.canDownloadReceipt
                ? t("actions.receiptTooltip")
                : t("actions.receiptUnavailable"),
              icon: <DownloadIcon />,
              variant: "primary",
              disabled: !r.canDownloadReceipt,
              onClick: () => onReceipt(r.id_don_f),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <DataPanel
      title={t("table.title")}
      description={t("table.description")}
      rows={rows}
      columns={columns}
      loading={loading}
      loadingLabel={t("feedback.loading")}
      empty={t("table.empty")}
    />
  );
}
