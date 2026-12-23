import { PageHeading } from "@/components/shared/feature-page";
import { Input } from "@/components/ui/input";
import { useDistributions } from "@/features/distributions/hooks/use-distributions";
import DistributionTable from "@/features/distributions/components/distribution-table";
export default function DistributionsPage() {
  const {
    data,
    loading,
    search,
    setSearch,
    status,
    setStatus,
    statuses,
  } = useDistributions();
  return (
    <div>
      <PageHeading
        title="Distributions"
        description="Suivez la préparation et la remise des aides."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher une référence, un bénéficiaire ou un article"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par statut"
        >
          <option value="all">Tous les statuts</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <DistributionTable rows={data ?? []} loading={loading} />
    </div>
  );
}
