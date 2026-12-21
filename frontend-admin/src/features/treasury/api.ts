import { apiRequest, apiDownload } from "@/app/api-client";
import type {
  Budget,
  ExpenseFilters,
  Fund,
  TreasuryEvent,
} from "@/features/treasury/types";

export const getBudgetSummary = () => apiRequest<Budget>("/treasury/budget");
export const listFunds = () => apiRequest<Fund[]>("/funds");
export const getFund = (id: string) => apiRequest<Fund>(`/funds/${id}`);

export const listTreasuryEvents = () =>
  apiRequest<TreasuryEvent[]>("/catalogue/events");
export const getTreasuryEvent = (id: string) =>
  apiRequest<TreasuryEvent>(`/catalogue/events/${id}`);
export const listExpenses = (eventId: string, filters?: ExpenseFilters) =>
  apiRequest<Fund[]>(`/funds/${eventId}/expenses`, { query: filters });
export const createExpense = (eventId: string, payload: FormData) =>
  apiRequest<Fund>(`/funds/${eventId}/expenses`, {
    method: "POST",
    body: payload,
  });

export const updateExpense = (
  eventId: string,
  fundId: string,
  payload: FormData,
) =>
  apiRequest<Fund>(`/funds/${eventId}/expenses/${fundId}`, {
    method: "PUT",
    body: payload,
  });

export const exportTreasury = (format: "csv" | "xlsx" | "pdf") => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-"); // ajout de l'horodatage dans le nom du rapport à télécharger

  return apiDownload(
    "/treasury/export",
    `rapport-tresorerie-${timestamp}.${format}`,
    { format },
  );
};
