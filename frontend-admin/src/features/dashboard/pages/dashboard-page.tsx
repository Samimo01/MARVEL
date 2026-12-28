import {
  PageHeading,
  DataPanel,
  StatusPill,
} from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
// import { useSession } from "@/app/auth/session-context";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import DonationChart from "@/features/dashboard/components/donation-chart";
import StatCard from "@/features/dashboard/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
export default function DashboardPage() {
  const { data, loading, error, reload } = useDashboard();
  // const { user } = useSession();
  const financial = data?.financial_donations;
  const natural = data?.natural_donations;
  const campaigns = data?.campaigns;
  const pending = data?.pending_actions;

  const financialTrend = (financial?.monthly ?? []).map((item) => ({
    month: item.month,
    amount: Number(item.amount),
  }));

  const naturalBreakdown = (natural?.by_category ?? []).map((item) => ({
    category: item.name,
    quantity: Number(item.quantity),
  }));

  const recentActivities = (data?.recent_activity ?? []).map((item) => ({
    id: item.entity_id,
    label: item.title,
    detail: item.subtitle ?? "—",
    date: new Date(item.occurred_at).toLocaleString("fr-FR"),
    status: item.status,
  }));

  const stats = [
    {
      label: "Dons financiers",
      value: loading
        ? "—"
        : `${Number(financial?.total_amount ?? 0).toLocaleString("fr-FR")} DA`,
      helper: `${financial?.count ?? 0} dons enregistrés`,
      icon: "↗",
    },
    {
      label: "Dons en nature",
      value: loading ? "—" : String(natural?.declared_count ?? 0),
      helper: "Déclarations reçues",
      icon: "▣",
    },
    {
      label: "Campagnes actives",
      value: loading ? "—" : String(campaigns?.active_count ?? 0),
      helper: "Campagnes en cours",
      icon: "◎",
    },
    {
      label: "Actions à traiter",
      value: loading ? "—" : String(pending?.total ?? 0),
      helper: "Éléments en attente",
      icon: "◷",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      <PageMeta
        title="Tableau de bord MARVEL"
        description="Vue d'ensemble des activités de l'association."
      />
      <PageHeading
        title="Tableau de bord"
        description="Voici un aperçu de l'activité de votre association."
      />

      {/* Statistiques */}
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {error && (
          <div
            role="alert"
            className="sm:col-span-2 xl:col-span-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300"
          >
            {error}{" "}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => void reload()}
            >
              Réessayer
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
      />

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Activité récente */}
        <div className="min-w-0">
          <DataPanel
            title="Activité récente"
            description="Derniers événements enregistrés"
            rows={recentActivities}
            loading={loading}
            empty="Aucune activité récente."
            columns={[
              {
                key: "label",
                label: "Activité",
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
              { key: "date", label: "Date" },
              {
                key: "status",
                label: "Statut",
                render: (row) => <StatusPill value={String(row.status)} />,
              },
            ]}
          />
        </div>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Accès rapide</CardTitle>
          </CardHeader>
          <CardContent className="grid min-w-0 gap-3 text-sm text-gray-600 dark:text-gray-300">
            <p>
              Utilisez le menu latéral pour accéder aux modules correspondant à
              vos rôles.
            </p>
            {data?.generated_at && (
              <p className="text-xs text-gray-400">
                Dernière génération :{" "}
                {new Date(data.generated_at).toLocaleString("fr-FR")}
              </p>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
