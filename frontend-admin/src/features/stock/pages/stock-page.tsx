import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStock } from "@/features/stock/hooks/use-stock";
import StockTable from "@/features/stock/components/stock-table";
import StockDialog from "@/features/stock/components/stock-dialog";
import StockAdjustDialog from "@/features/stock/components/stock-adjust-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { StockItem, StockNaturalItem } from "@/features/stock/types";
import { translateCategoryName } from "@/features/natural-donations/categories";
import { useTranslations } from "@/i18n";

export default function StockPage() {
  const t = useTranslations("stock");
  const tCategories = useTranslations("naturalDonations");
  const {
    data,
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
    statuses,
    objectTypes,
    canDelete,
    create,
    update,
    adjust,
    remove,
    listItems,
  } = useStock();
  const { showToast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editing, setEditing] = useState<StockItem | null>(null);
  const [detail, setDetail] = useState<StockItem | null>(null);
  const [detailItems, setDetailItems] = useState<StockNaturalItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const openDetail = async (row: StockItem) => {
    setDetail(row);
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetailItems(await listItems(row.id_stock));
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : t("feedback.detailLoadError"),
      );
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            {t("actions.create")}
          </Button>
        }
      />

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            onClick={() => void reload()}
            className="font-medium underline"
          >
            {t("feedback.retry")}
          </button>
        </p>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px_220px]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("filters.search")}
          aria-label={t("filters.search")}
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label={t("filters.category")}
        >
          <option value="all">{t("filters.allCategories")}</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {translateCategoryName(item, tCategories)}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label={t("filters.status")}
        >
          <option value="all">{t("filters.allStatuses")}</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {t(item === "available" ? "statuses.available" : "statuses.low")}
            </option>
          ))}
        </select>
      </div>

      <StockTable
        rows={data ?? []}
        loading={loading}
        canDelete={canDelete}
        onDetail={(row) => void openDetail(row)}
        onEdit={(row) => {
          setEditing(row);
          setFormOpen(true);
        }}
        onAdjust={(row) => {
          setEditing(row);
          setAdjustOpen(true);
        }}
        onDelete={(row) => {
          if (window.confirm(t("confirm.delete", { title: row.title }))) {
            void remove(row.id_stock)
              .then(() =>
                showToast({
                  type: "success",
                  message: t("feedback.deleteSuccess"),
                }),
              )
              .catch((caught) =>
                showToast({
                  type: "error",
                  message:
                    caught instanceof Error
                      ? caught.message
                      : t("feedback.deleteError"),
                }),
              );
          }
        }}
      />

      <StockDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        stock={editing}
        objectTypes={objectTypes}
        onSave={(payload) =>
          editing
            ? update(editing.id_stock, payload)
            : "id_object" in payload && typeof payload.id_object === "string"
              ? create({
                  id_object: payload.id_object,
                  title: typeof payload.title === "string" ? payload.title : "",
                  limit_alert: payload.limit_alert ?? null,
                })
              : Promise.reject(new Error(t("dialog.objectTypeRequired")))
        }
      />

      <StockAdjustDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        stock={editing}
        onSave={(quantity, reason) =>
          editing
            ? adjust(editing.id_stock, { quantity, reason })
            : Promise.resolve()
        }
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detail?.title ?? t("detail.title")}</DialogTitle>
            <DialogDescription>
              {detail?.category
                ? t("detail.category", {
                    category: translateCategoryName(
                      detail.category,
                      tCategories,
                    ),
                  })
                : t("detail.itemsStored")}
            </DialogDescription>
          </DialogHeader>
          {detailLoading && <p role="status">{t("feedback.loading")}</p>}
          {detailError && (
            <p role="alert" className="text-sm text-red-600">
              {detailError}
            </p>
          )}
          {!detailLoading &&
            !detailError &&
            (detailItems.length === 0 ? (
              <p className="text-sm text-gray-500">{t("detail.noItems")}</p>
            ) : (
              <div className="divide-y rounded-lg border border-gray-100 dark:border-gray-800">
                {detailItems.map((item) => (
                  <div key={item.id_nat} className="px-4 py-3">
                    <p className="font-medium">
                      {item.description ?? t("detail.noDescription")}
                    </p>
                    <p className="text-xs text-gray-500">
                      {t("detail.receivedQuantity")}:{" "}
                      {item.received_quantity ?? "—"}
                    </p>
                  </div>
                ))}
              </div>
            ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}
