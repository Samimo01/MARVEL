import { apiRequest } from "@/app/api-client";
import type {
  ObjectType,
  StockCreatePayload,
  StockItem,
  StockNaturalItem,
  StockQuantityPayload,
  StockUpdatePayload,
} from "@/features/stock/types";

export const listStockItems = (filters?: {
  search?: string;
  category?: string;
  object_type_id?: string;
}) =>
  apiRequest<StockItem[]>("/stocks", { query: filters });

export const getStock = (id: string) =>
  apiRequest<StockItem>(`/stocks/${id}`);

export const createStock = (payload: StockCreatePayload) =>
  apiRequest<StockItem>("/stocks", { method: "POST", body: payload });

export const updateStock = (id: string, payload: StockUpdatePayload) =>
  apiRequest<StockItem>(`/stocks/${id}`, { method: "PUT", body: payload });

export const adjustStockQuantity = (
  id: string,
  payload: StockQuantityPayload,
) =>
  apiRequest<StockItem>(`/stocks/${id}/quantity`, {
    method: "PATCH",
    body: payload,
  });

export const deleteStock = (id: string) =>
  apiRequest<void>(`/stocks/${id}`, { method: "DELETE" });

export const listStockNaturalItems = (id: string, search?: string) =>
  apiRequest<StockNaturalItem[]>(`/stocks/${id}/items`, {
    query: { search },
  });

export const listObjectTypes = () =>
  apiRequest<ObjectType[]>("/object-types");
