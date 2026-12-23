import { PageHeading } from "@/components/shared/feature-page";
import { Input } from "@/components/ui/input";
import { useBeneficiaries } from "@/features/beneficiaries/hooks/use-beneficiaries";
import BeneficiaryTable from "@/features/beneficiaries/components/beneficiary-table";

export default function BeneficiariesPage() {
  const {
    data,
    loading,
    search,
    setSearch,
    area,
    setArea,
    status,
    setStatus,
    areas,
    statuses,
  } = useBeneficiaries();

  return (
    <div>
      <PageHeading
        title="Bénéficiaires"
        description="Suivi des dossiers bénéficiaires de l'association."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px_220px]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un dossier ou une localité"
        />
        <select
          value={area}
          onChange={(event) => setArea(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par localité"
        >
          <option value="all">Toutes les localités</option>
          {areas.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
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

      <BeneficiaryTable rows={data ?? []} loading={loading} />
    </div>
  );
}
