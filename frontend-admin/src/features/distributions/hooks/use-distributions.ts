import { useMemo, useState } from "react";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { listDistributions } from "@/features/distributions/api";

export function useDistributions() {
  const resource = useAsyncResource(listDistributions);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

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
        item.id.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        item.beneficiary.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        item.items.toLocaleLowerCase("fr").includes(normalizedSearch);
      const matchesStatus = status === "all" || item.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [resource.data, search, status]);

  return {
    ...resource,
    data: filteredData,
    search,
    setSearch,
    status,
    setStatus,
    statuses,
  };
}
