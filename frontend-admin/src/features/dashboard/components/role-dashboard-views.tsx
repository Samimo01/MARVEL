import type { ReactNode } from "react";
import { DataLoadError } from "@/components/shared/data-load-error";
import {
  DataPanel,
  PageHeading,
} from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
import StatCard from "@/features/dashboard/components/stat-card";
import type {
  CollectionDashboard,
  DashboardRole,
  StockDashboard,
  TreasurerDashboard,
} from "@/features/dashboard/types";
import { useTranslations } from "@/i18n";
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  CircleDollarSign,
  HandCoins,
  Megaphone,
  Package,
  PackageCheck,
  Receipt,
  Truck,
  UserCheck,
  Wallet,
} from "lucide-react";

type ViewProps = {
  loading: boolean;
  errorMessage: string | undefined;
  reload: () => Promise<void>;
  roleSelector: ReactNode;
  locale: string;
  t: ReturnType<typeof useTranslations>;
  formatNumber: (value: number) => string;
};

function formatDate(value: string | null, locale: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(locale);
}

function formatDecimal(value: string | number | null | undefined): number {
  return Number(value ?? 0);
}

export function StockDashboardView({
  data,
  loading,
  errorMessage,
  reload,
  roleSelector,
  locale,
  t,
  formatNumber,
}: ViewProps & { data: StockDashboard }) {
  return (
    <DashboardShell
      role="stock_manager"
      loading={loading}
      errorMessage={errorMessage}
      reload={reload}
      roleSelector={roleSelector}
      t={t}
      cards={[
        {
          label: t("roleStats.stock.total"),
          value: loading ? "—" : formatNumber(data.stock.total_items),
          helper: t("roleStats.stock.totalHelper"),
          icon: <Package aria-hidden="true" />,
        },
        {
          label: t("roleStats.stock.outOfStock"),
          value: loading ? "—" : formatNumber(data.stock.out_of_stock_count),
          helper: t("roleStats.stock.outOfStockHelper"),
          icon: <AlertTriangle aria-hidden="true" />,
        },
        {
          label: t("roleStats.stock.toReceive"),
          value: loading ? "—" : formatNumber(data.natural_donations.to_receive),
          helper: t("roleStats.stock.toReceiveHelper"),
          icon: <PackageCheck aria-hidden="true" />,
        },
        {
          label: t("roleStats.stock.distributed"),
          value:
            loading
              ? "—"
              : formatNumber(formatDecimal(data.distributions.distributed_quantity)),
          helper: t("roleStats.stock.distributedHelper"),
          icon: <Truck aria-hidden="true" />,
        },
      ]}
      panels={[
        <DataPanel
          key="critical"
          title={t("rolePanels.stock.critical.title")}
          description={t("rolePanels.stock.critical.description")}
          rows={data.stock.critical}
          loading={loading}
          loadingLabel={t("feedback.loading")}
          empty={t("rolePanels.stock.critical.empty")}
          columns={[
            { key: "title", label: t("rolePanels.stock.critical.columns.item") },
            {
              key: "available_quantity",
              label: t("rolePanels.stock.critical.columns.quantity"),
              render: (row) =>
                formatNumber(formatDecimal(row.available_quantity)),
            },
            {
              key: "limit_alert",
              label: t("rolePanels.stock.critical.columns.limit"),
              render: (row) =>
                row.limit_alert === null
                  ? "—"
                  : formatNumber(formatDecimal(row.limit_alert)),
            },
          ]}
        />,
        <DataPanel
          key="collects"
          title={t("rolePanels.stock.collects.title")}
          rows={data.collects.upcoming}
          loading={loading}
          loadingLabel={t("feedback.loading")}
          empty={t("rolePanels.stock.collects.empty")}
          badge={
            loading
              ? undefined
              : t("rolePanels.stock.collects.late", {
                  count: data.collects.late_count,
                })
          }
          columns={[
            { key: "place", label: t("rolePanels.stock.collects.columns.place") },
            {
              key: "planned_at",
              label: t("rolePanels.stock.collects.columns.date"),
              render: (row) => formatDate(row.planned_at, locale),
            },
          ]}
        />,
      ]}
    />
  );
}

export function CollectionDashboardView({
  data,
  loading,
  errorMessage,
  reload,
  roleSelector,
  locale,
  t,
  formatNumber,
  formatAmount,
}: ViewProps & {
  data: CollectionDashboard;
  formatAmount: (value: string | number | null | undefined) => string;
}) {
  return (
    <DashboardShell
      role="collection_manager"
      loading={loading}
      errorMessage={errorMessage}
      reload={reload}
      roleSelector={roleSelector}
      t={t}
      cards={[
        {
          label: t("roleStats.collection.requests"),
          value: loading ? "—" : formatNumber(data.requests.to_process_total),
          helper: t("roleStats.collection.requestsHelper"),
          icon: <ClipboardList aria-hidden="true" />,
        },
        {
          label: t("roleStats.collection.campaigns"),
          value: loading
            ? "—"
            : formatNumber(data.campaigns.active.length),
          helper: t("roleStats.collection.campaignsHelper"),
          icon: <Megaphone aria-hidden="true" />,
        },
        {
          label: t("roleStats.collection.signIns"),
          value: loading
            ? "—"
            : formatNumber(data.sign_ins.to_validate_count ?? 0),
          helper: t("roleStats.collection.signInsHelper"),
          icon: <UserCheck aria-hidden="true" />,
        },
        {
          label: t("roleStats.collection.missions"),
          value: loading
            ? "—"
            : formatNumber(data.missions.understaffed_48h_count),
          helper: t("roleStats.collection.missionsHelper"),
          icon: <CalendarClock aria-hidden="true" />,
        },
      ]}
      panels={[
        <DataPanel
          key="campaigns"
          title={t("rolePanels.collection.campaigns.title")}
          rows={data.campaigns.active}
          loading={loading}
          loadingLabel={t("feedback.loading")}
          empty={t("rolePanels.collection.campaigns.empty")}
          columns={[
            {
              key: "title",
              label: t("rolePanels.collection.campaigns.columns.title"),
            },
            {
              key: "balance",
              label: t("rolePanels.collection.campaigns.columns.balance"),
              render: (row) => formatAmount(row.balance),
            },
            {
              key: "progress_rate",
              label: t("rolePanels.collection.campaigns.columns.progress"),
              render: (row) =>
                row.progress_rate === null
                  ? "—"
                  : `${formatNumber(row.progress_rate)} %`,
            },
          ]}
        />,
        <DataPanel
          key="missions"
          title={t("rolePanels.collection.missions.title")}
          rows={data.missions.next}
          loading={loading}
          loadingLabel={t("feedback.loading")}
          empty={t("rolePanels.collection.missions.empty")}
          columns={[
            {
              key: "title",
              label: t("rolePanels.collection.missions.columns.title"),
            },
            {
              key: "start_at",
              label: t("rolePanels.collection.missions.columns.date"),
              render: (row) => formatDate(row.start_at, locale),
            },
            {
              key: "validated_sign_ins",
              label: t("rolePanels.collection.missions.columns.validated"),
            },
          ]}
        />,
      ]}
    />
  );
}

export function TreasurerDashboardView({
  data,
  loading,
  errorMessage,
  reload,
  roleSelector,
  t,
  formatNumber,
  formatAmount,
}: ViewProps & {
  data: TreasurerDashboard;
  formatAmount: (value: string | number | null | undefined) => string;
}) {
  return (
    <DashboardShell
      role="treasurer"
      loading={loading}
      errorMessage={errorMessage}
      reload={reload}
      roleSelector={roleSelector}
      t={t}
      cards={[
        {
          label: t("roleStats.treasurer.donations"),
          value: loading ? "—" : formatAmount(data.donations.total_amount),
          helper: t("roleStats.treasurer.donationsHelper"),
          icon: <HandCoins aria-hidden="true" />,
        },
        {
          label: t("roleStats.treasurer.expenses"),
          value: loading ? "—" : formatAmount(data.expenses.period_total),
          helper: t("roleStats.treasurer.expensesHelper"),
          icon: <Receipt aria-hidden="true" />,
        },
        {
          label: t("roleStats.treasurer.balance"),
          value: loading
            ? "—"
            : formatAmount(data.balance.global),
          helper: t("roleStats.treasurer.balanceHelper"),
          icon: <Wallet aria-hidden="true" />,
        },
        {
          label: t("roleStats.treasurer.pending"),
          value: loading
            ? "—"
            : formatAmount(data.donations.pending.amount),
          helper: t("roleStats.treasurer.pendingHelper"),
          icon: <CircleDollarSign aria-hidden="true" />,
        },
      ]}
      panels={[
        <DataPanel
          key="campaigns"
          title={t("rolePanels.treasurer.campaigns.title")}
          rows={data.campaigns.balances}
          loading={loading}
          loadingLabel={t("feedback.loading")}
          empty={t("rolePanels.treasurer.campaigns.empty")}
          columns={[
            {
              key: "title",
              label: t("rolePanels.treasurer.campaigns.columns.title"),
            },
            {
              key: "balance",
              label: t("rolePanels.treasurer.campaigns.columns.balance"),
              render: (row) => formatAmount(row.balance),
            },
            {
              key: "donors_count",
              label: t("rolePanels.treasurer.campaigns.columns.donors"),
            },
            {
              key: "progress_rate",
              label: t("rolePanels.treasurer.campaigns.columns.progress"),
              render: (row) =>
                row.progress_rate === null
                  ? "—"
                  : `${formatNumber(row.progress_rate)} %`,
            },
          ]}
        />,
        <DataPanel
          key="eventExpenses"
          title={t("rolePanels.treasurer.events.title")}
          rows={data.events.expenses}
          loading={loading}
          loadingLabel={t("feedback.loading")}
          empty={t("rolePanels.treasurer.events.empty")}
          columns={[
            {
              key: "title",
              label: t("rolePanels.treasurer.events.columns.event"),
            },
            {
              key: "campaign_title",
              label: t("rolePanels.treasurer.events.columns.campaign"),
              render: (row) => row.campaign_title ?? "—",
            },
            {
              key: "amount",
              label: t("rolePanels.treasurer.events.columns.amount"),
              render: (row) => formatAmount(row.amount),
            },
          ]}
        />,
      ]}
    />
  );
}

function DashboardShell({
  role,
  loading,
  errorMessage,
  reload,
  roleSelector,
  t,
  cards,
  panels,
}: {
  role: DashboardRole;
  loading: boolean;
  errorMessage: string | undefined;
  reload: () => Promise<void>;
  roleSelector: ReactNode;
  t: ReturnType<typeof useTranslations>;
  cards: Array<{
    label: string;
    value: string;
    helper: string;
    icon: ReactNode;
  }>;
  panels: ReactNode[];
}) {
  return (
    <div className="min-w-0 space-y-6">
      <PageMeta title={t("meta.title")} description={t("meta.description")} />
      <PageHeading
        title={t(`roleHeadings.${role}.title`)}
        description={t(`roleHeadings.${role}.description`)}
        action={roleSelector}
      />
      {errorMessage && (
        <DataLoadError
          message={errorMessage}
          retryLabel={t("feedback.retry")}
          onRetry={reload}
          isRetrying={loading}
        />
      )}
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>
      <div className="grid min-w-0 gap-6 xl:grid-cols-2">{panels}</div>
    </div>
  );
}
