import { PageHeading, DataPanel, StatusPill } from "@/components/shared/feature-page";
import { DataLoadError } from "@/components/shared/data-load-error";
import { PageMeta } from "@/components/shared/page-meta";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import { translateCategoryName } from "@/features/natural-donations/categories";
import DonationChart from "@/features/dashboard/components/donation-chart";
import StatCard from "@/features/dashboard/components/stat-card";
import {
  CollectionDashboardView,
  StockDashboardView,
  TreasurerDashboardView,
} from "@/features/dashboard/components/role-dashboard-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  HandCoins,
  Megaphone,
  Package,
} from "lucide-react";
import { useLocale, useTranslations } from "@/i18n";
import type {
  CollectionDashboard,
  Dashboard,
  StockDashboard,
  TreasurerDashboard,
} from "@/features/dashboard/types";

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
    refuse: "rejected",
  };
  const key = statusKeys[status.toLowerCase()];
  return key ? t(`activity.statuses.${key}`) : status;
}

function formatDate(value: string | null, locale: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(locale);
}

function formatDecimal(value: string | number | null | undefined): number {
  return Number(value ?? 0);
}

export default function DashboardPage() {
  const { data, available, selected, loading, error, reload, selectDashboard } =
    useDashboard();
  const t = useTranslations("dashboard");
  const tCategories = useTranslations("naturalDonations");
  const locale = useLocale();

  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale).format(value);
  const formatAmount = (value: string | number | null | undefined) =>
    `${formatNumber(formatDecimal(value))} ${t("currency")}`;

  const errorMessage =
    error?.kind === "forbidden"
      ? t("feedback.forbidden")
      : error?.kind === "unexpected"
        ? t("feedback.loadError")
        : error?.message;

  const renderRoleSelector = () =>
    available.length > 1 ? (
      <div className="flex flex-wrap gap-2">
        {available.map((role) => (
          <Button
            key={role}
            type="button"
            variant={selected === role ? "default" : "outline"}
            onClick={() => selectDashboard(role)}
          >
            {t(`roles.${role}`)}
          </Button>
        ))}
      </div>
    ) : null;

  if (selected === "stock_manager" && data && "stock" in data) {
    return (
      <StockDashboardView
        data={data as StockDashboard}
        loading={loading}
        errorMessage={errorMessage}
        reload={reload}
        roleSelector={renderRoleSelector()}
        locale={locale}
        t={t}
        formatNumber={formatNumber}
      />
    );
  }

  if (selected === "collection_manager" && data && "requests" in data) {
    return (
      <CollectionDashboardView
        data={data as CollectionDashboard}
        loading={loading}
        errorMessage={errorMessage}
        reload={reload}
        roleSelector={renderRoleSelector()}
        locale={locale}
        t={t}
        formatNumber={formatNumber}
        formatAmount={formatAmount}
      />
    );
  }

  if (
    selected === "treasurer" &&
    data &&
    "donations" in data &&
    "expenses" in data
  ) {
    return (
      <TreasurerDashboardView
        data={data as TreasurerDashboard}
        loading={loading}
        errorMessage={errorMessage}
        reload={reload}
        roleSelector={renderRoleSelector()}
        locale={locale}
        t={t}
        formatNumber={formatNumber}
        formatAmount={formatAmount}
      />
    );
  }

  if (selected !== "admin") {
    return (
      <div className="min-w-0 space-y-6">
        <PageMeta title={t("meta.title")} description={t("meta.description")} />
        <PageHeading
          title={
            selected
              ? t(`roleHeadings.${selected}.title`)
              : t("heading.title")
          }
          description={
            selected
              ? t(`roleHeadings.${selected}.description`)
              : t("heading.description")
          }
          action={renderRoleSelector()}
        />
        {loading ? (
          <p role="status" className="text-sm text-gray-500 dark:text-gray-400">
            {t("feedback.loading")}
          </p>
        ) : (
          <DataLoadError
            message={errorMessage ?? t("feedback.loadError")}
            retryLabel={t("feedback.retry")}
            onRetry={reload}
            isRetrying={loading}
          />
        )}
      </div>
    );
  }

  const admin = (selected === "admin" ? data : null) as Dashboard | null;
  const financial =
    admin && "financial_donations" in admin
      ? admin.financial_donations
      : undefined;
  const natural =
    admin && "natural_donations" in admin
      ? admin.natural_donations
      : undefined;
  const campaigns =
    admin && "campaigns" in admin && "active_count" in admin.campaigns
      ? admin.campaigns
      : undefined;
  const pending =
    admin && "pending_actions" in admin ? admin.pending_actions : undefined;
  const recentActivities =
    admin && "recent_activity" in admin
      ? admin.recent_activity.map((item) => ({
          id: item.entity_id,
          label: t(`activity.types.${activityTypeKeys[item.entity_type]}`),
          detail: item.subtitle ?? "—",
          date: formatDate(item.occurred_at, locale),
          status: item.status,
          statusLabel: formatActivityStatus(item.status, t),
        }))
      : [];

  const financialTrend = (financial?.monthly ?? []).map((item) => ({
    month: item.month,
    amount: Number(item.amount),
  }));

  const naturalBreakdown = (natural?.by_category ?? []).map((item) => ({
    category: translateCategoryName(item.name, tCategories),
    quantity: Number(item.quantity),
  }));

  const stats = [
    {
      label: t("stats.financial.label"),
      value: loading
        ? "—"
        : `${formatNumber(Number(financial?.total_amount ?? 0))} ${t("currency")}`,
      helper: t("stats.financial.helper", { count: financial?.count ?? 0 }),
      icon: <HandCoins aria-hidden="true" />,
    },
    {
      label: t("stats.natural.label"),
      value: loading ? "—" : formatNumber(natural?.declared_count ?? 0),
      helper: t("stats.natural.helper"),
      icon: <Package aria-hidden="true" />,
    },
    {
      label: t("stats.campaigns.label"),
      value: loading ? "—" : formatNumber(campaigns?.active_count ?? 0),
      helper: t("stats.campaigns.helper"),
      icon: <Megaphone aria-hidden="true" />,
    },
    {
      label: t("stats.pending.label"),
      value: loading ? "—" : formatNumber(pending?.total ?? 0),
      helper: t("stats.pending.helper"),
      icon: <ClipboardList aria-hidden="true" />,
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      <PageMeta title={t("meta.title")} description={t("meta.description")} />
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
        action={renderRoleSelector()}
      />

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {errorMessage && (
          <DataLoadError
            message={errorMessage}
            retryLabel={t("feedback.retry")}
            onRetry={reload}
            isRetrying={loading}
            className="mb-0 sm:col-span-2 xl:col-span-4"
          />
        )}
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <DonationChart
        financial={financialTrend}
        natural={naturalBreakdown}
        showFinancial
        showNatural
        loading={loading}
        locale={locale}
      />

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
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

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{t("quickAccess.title")}</CardTitle>
          </CardHeader>
          <CardContent className="grid min-w-0 gap-3 text-sm text-gray-600 dark:text-gray-300">
            <p>{t("quickAccess.description")}</p>
            {data && "generated_at" in data && (
              <p className="text-xs text-gray-400">
                {t("quickAccess.generatedAt", {
                  date: formatDate(data.generated_at, locale),
                })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
