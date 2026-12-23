import { useMemo, useState } from "react";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { listBeneficiaries } from "@/features/beneficiaries/api";

export function useBeneficiaries() {
  const resource = useAsyncResource(listBeneficiaries);
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("all");
  const [status, setStatus] = useState("all");

  const areas = useMemo(
    () =>
      Array.from(
        new Set((resource.data ?? []).map((item) => item.area)),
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
        item.id.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        item.name.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        item.area.toLocaleLowerCase("fr").includes(normalizedSearch);
      const matchesArea = area === "all" || item.area === area;
      const matchesStatus = status === "all" || item.status === status;
      return matchesSearch && matchesArea && matchesStatus;
    });
  }, [area, resource.data, search, status]);

  return {
    ...resource,
    data: filteredData,
    search,
    setSearch,
    area,
    setArea,
    status,
    setStatus,
    areas,
    statuses,
  };
}
