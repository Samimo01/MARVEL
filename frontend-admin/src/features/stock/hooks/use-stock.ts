import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "@/app/auth/session-context";
import { ROLE } from "@/app/auth/permissions";
import {
  adjustStockQuantity,
  createStock,
  deleteStock,
  getStock,
  listObjectTypes,
  listStockItems,
  listStockNaturalItems,
  updateStock,
} from "@/features/stock/api";
import type {
  ObjectType,
  StockCreatePayload,
  StockItem,
  StockQuantityPayload,
  StockUpdatePayload,
} from "@/features/stock/types";
import { useLocale, useTranslations } from "@/i18n";

export function useStock() {
  const t = useTranslations("stock");
  const locale = useLocale();
  const { roles } = useSession();
  const [data, setData] = useState<StockItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [objectTypes, setObjectTypes] = useState<ObjectType[]>([]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await listStockItems({
        search: search.trim() || undefined,
        category: category === "all" ? undefined : category,
      });
      setData(rows);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : t("feedback.listLoadError"),
      );
    } finally {
      setLoading(false);
    }
  }, [category, search, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void reload(), 250);
    return () => window.clearTimeout(timeout);
  }, [reload]);

  useEffect(() => {
    void listObjectTypes()
      .then(setObjectTypes)
      .catch((caught) =>
        setError(
          caught instanceof Error
            ? caught.message
            : t("feedback.objectTypesLoadError"),
        ),
      );
  }, [t]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          (data ?? [])
            .map((item) => item.category)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b, locale)),
    [data, locale],
  );

  const filteredData = useMemo(() => {
    if (status === "all") return data ?? [];
    return (data ?? []).filter((item) => {
      const quantity = Number(item.available_quantity);
      const limit = item.limit_alert === null ? null : Number(item.limit_alert);
      if (status === "low") return limit !== null && quantity <= limit;
      if (status === "available") return limit === null || quantity > limit;
      return true;
    });
  }, [data, status]);

  const runMutation = async (mutation: () => Promise<unknown>) => {
    await mutation();
    await reload();
  };

  return {
    data: filteredData,
    loading,
    error,
    reload,
    search,
    setSearch,
    category,
    setCategory,
    status,
    setStatus,
    categories,
    statuses: ["available", "low"],
    objectTypes,
    canDelete: roles.includes(ROLE.administrator),
    create: (payload: StockCreatePayload) =>
      runMutation(() => createStock(payload)),
    update: (id: string, payload: StockUpdatePayload) =>
      runMutation(() => updateStock(id, payload)),
    adjust: (id: string, payload: StockQuantityPayload) =>
      runMutation(() => adjustStockQuantity(id, payload)),
    remove: (id: string) => runMutation(() => deleteStock(id)),
    getDetail: getStock,
    listItems: listStockNaturalItems,
    setData,
  };
}
