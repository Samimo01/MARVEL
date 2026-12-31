import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/app/api-client";
import { getDashboard } from "@/features/dashboard/api";
import type { Dashboard } from "@/features/dashboard/types";

export function useDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getDashboard());

    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 403) {
        setError("Ce tableau de bord est réservé aux administrateurs.");
      } else if (caught instanceof ApiError) {
        setError(caught.message);
      } else {
        setError("Impossible de charger le tableau de bord.");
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
