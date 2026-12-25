import { PageHeading } from "@/components/shared/feature-page";
import { Input } from "@/components/ui/input";
import { useStock } from "@/features/stock/hooks/use-stock";
import StockTable from "@/features/stock/components/stock-table";

export default function StockPage() {
  const {
    data,
    loading,
    search,
    setSearch,
    category,
    setCategory,
    status,
    setStatus,
    categories,
    statuses,
  } = useStock();

  return (
    <div>
      <PageHeading
        title="Stock"
        description="Consultez les quantités disponibles par catégorie."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px_220px]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un article"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par catégorie"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par état"
        >
          <option value="all">Tous les états</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <StockTable rows={data ?? []} loading={loading} />
    </div>
  );
}
