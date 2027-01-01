import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/app/api-client";
import { getDashboard } from "@/features/dashboard/api";
import type { Dashboard } from "@/features/dashboard/types";

export type DashboardError =
  | { kind: "forbidden" }
  | { kind: "request"; message: string }
  | { kind: "unexpected" };

export function useDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DashboardError | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getDashboard());
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 403) {
        setError({ kind: "forbidden" });
      } else if (caught instanceof ApiError) {
        setError({ kind: "request", message: caught.message });
      } else {
        setError({ kind: "unexpected" });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
