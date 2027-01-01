import {
  PageHeading,
  DataPanel,
  StatusPill,
} from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
// import { useSession } from "@/app/auth/session-context";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import { translateCategoryName } from "@/features/natural-donations/categories";
import DonationChart from "@/features/dashboard/components/donation-chart";
import StatCard from "@/features/dashboard/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocale, useTranslations } from "@/i18n";

const activityTypeKeys = {
  natural_don: "naturalDonation",
  campaign: "campaign",
  collect: "collect",
} as const;

function formatActivityStatus(
  status: string,
  t: ReturnType<typeof useTranslations>,
) {
  const statusKeys: Record<string, string> = {
    declare: "declared",
    declared: "declared",
    pending: "pending",
    in_progress: "inProgress",
    done: "done",
    received: "received",
    validated: "validated",
    rejected: "rejected",
    refuse: "rejected"
  };
  const key = statusKeys[status.toLowerCase()];
  return key ? t(`activity.statuses.${key}`) : status;
}

export default function DashboardPage() {
  const { data, loading, error, reload } = useDashboard();
  const t = useTranslations("dashboard");
  const tCategories = useTranslations("naturalDonations");
  const locale = useLocale();
  // const { user } = useSession();
  const financial = data?.financial_donations;
  const natural = data?.natural_donations;
  const campaigns = data?.campaigns;
  const pending = data?.pending_actions;
  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale).format(value);

  const financialTrend = (financial?.monthly ?? []).map((item) => ({
    month: item.month,
    amount: Number(item.amount),
  }));

  const naturalBreakdown = (natural?.by_category ?? []).map((item) => ({
    category: translateCategoryName(item.name, tCategories),
    quantity: Number(item.quantity),
  }));

  const recentActivities = (data?.recent_activity ?? []).map((item) => ({
    id: item.entity_id,
    label: t(`activity.types.${activityTypeKeys[item.entity_type]}`),
    detail: item.subtitle ?? "—",
    date: new Date(item.occurred_at).toLocaleString(locale),
    status: item.status,
    statusLabel: formatActivityStatus(item.status, t),
  }));

  const stats = [
    {
      label: t("stats.financial.label"),
      value: loading
        ? "—"
        : `${formatNumber(Number(financial?.total_amount ?? 0))} ${t("currency")}`,
      helper: t("stats.financial.helper", { count: financial?.count ?? 0 }),
      icon: "↗",
    },
    {
      label: t("stats.natural.label"),
      value: loading ? "—" : formatNumber(natural?.declared_count ?? 0),
      helper: t("stats.natural.helper"),
      icon: "▣",
    },
    {
      label: t("stats.campaigns.label"),
      value: loading ? "—" : formatNumber(campaigns?.active_count ?? 0),
      helper: t("stats.campaigns.helper"),
      icon: "◎",
    },
    {
      label: t("stats.pending.label"),
      value: loading ? "—" : formatNumber(pending?.total ?? 0),
      helper: t("stats.pending.helper"),
      icon: "◷",
    },
  ];

  const errorMessage =
    error?.kind === "forbidden"
      ? t("feedback.forbidden")
      : error?.kind === "unexpected"
        ? t("feedback.loadError")
        : error?.message;

  return (
    <div className="min-w-0 space-y-6">
      <PageMeta
        title={t("meta.title")}
        description={t("meta.description")}
      />
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {errorMessage && (
          <div
            role="alert"
            className="sm:col-span-2 xl:col-span-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300"
          >
            {errorMessage}{" "}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => void reload()}
            >
              {t("feedback.retry")}
            </button>
          </div>
        )}

        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <DonationChart
        financial={financialTrend}
        natural={naturalBreakdown}
        showFinancial={true}
        showNatural={true}
        loading={loading}
        locale={locale}
      />

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Activité récente */}
        <div className="min-w-0">
          <DataPanel
            title={t("activity.title")}
            description={t("activity.description")}
            rows={recentActivities}
            loading={loading}
            loadingLabel={t("feedback.loading")}
            empty={t("activity.empty")}
            columns={[
              {
                key: "label",
                label: t("activity.columns.activity"),
                render: (row) => (
                  <div className="min-w-0">
                    <p className="break-words font-medium text-gray-800 dark:text-white">
                      {String(row.label)}
                    </p>
                    <p className="mt-1 break-words text-xs text-gray-400">
                      {String(row.detail)}
                    </p>
                  </div>
                ),
              },
              { key: "date", label: t("activity.columns.date") },
              {
                key: "status",
                label: t("activity.columns.status"),
                render: (row) => (
                  <StatusPill
                    value={String(row.statusLabel)}
                    colorValue={String(row.status)}
                  />
                ),
              },
            ]}
          />
        </div>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{t("quickAccess.title")}</CardTitle>
          </CardHeader>
          <CardContent className="grid min-w-0 gap-3 text-sm text-gray-600 dark:text-gray-300">
            <p>{t("quickAccess.description")}</p>
            {data?.generated_at && (
              <p className="text-xs text-gray-400">
                {t("quickAccess.generatedAt", {
                  date: new Date(data.generated_at).toLocaleString(locale),
                })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
