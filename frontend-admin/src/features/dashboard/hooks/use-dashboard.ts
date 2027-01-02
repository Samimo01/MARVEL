import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/app/api-client";
import {
  getAvailableDashboards,
  getCollectionDashboard,
  getDashboard,
  getStockDashboard,
  getTreasurerDashboard,
} from "@/features/dashboard/api";
import type {
  DashboardRole,
  RoleDashboard,
} from "@/features/dashboard/types";

export type DashboardError =
  | { kind: "forbidden" }
  | { kind: "request"; message: string }
  | { kind: "unexpected" };

export function useDashboard() {
  const [data, setData] = useState<RoleDashboard | null>(null);
  const [available, setAvailable] = useState<DashboardRole[]>([]);
  const [selected, setSelected] = useState<DashboardRole | null>(null);
  const selectedRef = useRef<DashboardRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DashboardError | null>(null);

  const loadDashboard = useCallback(async (role: DashboardRole) => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      if (role === "admin") setData(await getDashboard());
      else if (role === "stock_manager") setData(await getStockDashboard());
      else if (role === "collection_manager")
        setData(await getCollectionDashboard());
      else if (role === "treasurer")
        setData(await getTreasurerDashboard());
      else setData(null);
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

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAvailableDashboards();
      const roleOptions = response.available.filter(
        (role): role is DashboardRole =>
          role === "admin" ||
          role === "stock_manager" ||
          role === "collection_manager" ||
          role === "treasurer",
      );
      setAvailable(roleOptions);

      let role = selectedRef.current;
      if (!role || !roleOptions.includes(role)) {
        role =
          roleOptions.includes("admin")
            ? "admin"
            : roleOptions.includes("stock_manager")
              ? "stock_manager"
              : roleOptions.includes("collection_manager")
                ? "collection_manager"
                : roleOptions.includes("treasurer")
                  ? "treasurer"
                  : null;
      }

      if (!role) {
        setData(null);
        setSelected(null);
        setError({ kind: "forbidden" });
        return;
      }

      setSelected(role);
      selectedRef.current = role;
      await loadDashboard(role);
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
  }, [loadDashboard]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selectDashboard = useCallback(
    (role: DashboardRole) => {
      setSelected(role);
      selectedRef.current = role;
      void loadDashboard(role);
    },
    [loadDashboard],
  );

  return {
    data,
    available,
    selected,
    loading,
    error,
    reload,
    selectDashboard,
  };
}
