import { useMemo, useState } from "react";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { listStockItems } from "@/features/stock/api";

export function useStock() {
  const resource = useAsyncResource(listStockItems);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");

  const categories = useMemo(
    () =>
      Array.from(
        new Set((resource.data ?? []).map((item) => item.category)),
      ).sort((a, b) => a.localeCompare(b, "fr")),
    [resource.data],
  );

  const statuses = useMemo(
    () =>
      Array.from(
        new Set((resource.data ?? []).map((item) => item.status)),
      ).sort((a, b) => a.localeCompare(b, "fr")),
    [resource.data],
  );

  const filteredData = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr");
    return (resource.data ?? []).filter((item) => {
      const matchesSearch =
        !normalizedSearch ||
        item.name.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        item.category.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        item.id.toLocaleLowerCase("fr").includes(normalizedSearch);
      const matchesCategory =
        category === "all" || item.category === category;
      const matchesStatus = status === "all" || item.status === status;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [category, resource.data, search, status]);

  return {
    ...resource,
    data: filteredData,
    search,
    setSearch,
    category,
    setCategory,
    status,
    setStatus,
    categories,
    statuses,
  };
}
