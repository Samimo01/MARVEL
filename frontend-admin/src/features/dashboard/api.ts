import { apiRequest } from "@/app/api-client";
import type { Dashboard } from "@/features/dashboard/types";

export const getDashboard = () =>
  apiRequest<Dashboard>("/admin/dashboard");
