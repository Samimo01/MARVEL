import { apiRequest } from "@/app/api-client";
import type {
  AvailableDashboards,
  CollectionDashboard,
  Dashboard,
  StockDashboard,
  TreasurerDashboard,
} from "@/features/dashboard/types";

export const getDashboard = () =>
  apiRequest<Dashboard>("/admin/dashboard");

export const getAvailableDashboards = () =>
  apiRequest<AvailableDashboards>("/dashboard/me");

export const getStockDashboard = (
  query?: { from?: string; to?: string },
) =>
  apiRequest<StockDashboard>("/dashboard/stock-manager", { query });

export const getCollectionDashboard = (
  query?: { from?: string; to?: string },
) =>
  apiRequest<CollectionDashboard>("/dashboard/collection-manager", { query });

export const getTreasurerDashboard = (
  query?: { from?: string; to?: string },
) =>
  apiRequest<TreasurerDashboard>("/dashboard/treasurer", { query });
