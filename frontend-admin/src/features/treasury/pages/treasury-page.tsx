import { useMemo, useState, type FormEvent } from "react";
import {
  PageHeading,
  DataPanel,
  type Column,
} from "@/components/shared/feature-page";
import { DataLoadError } from "@/components/shared/data-load-error";
import { TableActions } from "@/components/shared/table-actions";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTreasury } from "@/features/treasury/hooks/use-treasury";
import BudgetCards from "@/features/treasury/components/budget-cards";
import ExpenseDialog from "@/features/treasury/components/expense-dialog";
import FundDetailDialog from "@/features/treasury/components/fund-detail-dialog";
import type { Fund, TreasuryEvent } from "@/features/treasury/types";
import { EyeIcon, PencilIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";

export default function TreasuryPage() {
  const t = useTranslations("treasury");
  const locale = useLocale();
  const {
    budget,
    funds,
    events,
    eventsLoading,
    eventsError,
    loading,
    error,
    reload,
    export: download,
    getFund,
    getTreasuryEvent,
    listExpenses,
    createExpense,
    updateExpense,
  } = useTreasury();
  const { showToast } = useToast();
  const [eventId, setEventId] = useState("");
  const [expenseRows, setExpenseRows] = useState<Fund[]>([]);
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseError, setExpenseError] = useState("");
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Fund | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [selectedFund, setSelectedFund] = useState<Fund | null>(null);
  const [selectedEventName, setSelectedEventName] = useState<string | null>(null);
  const [eventNameError, setEventNameError] = useState("");

  const eventOptions = useMemo(() => {
    const options = new Map<string, TreasuryEvent>();
    (events ?? []).forEach((event) => options.set(event.id_event, event));
    (funds ?? []).forEach((fund) => {
      if (fund.id_event && !options.has(fund.id_event)) {
        options.set(fund.id_event, {
          id_event: fund.id_event,
          id_campaign: "",
          title: t("events.linkedFund", { id: fund.id_event.slice(0, 8) }),
        });
      }
    });
    return [...options.values()];
  }, [events, funds, t]);

  const loadExpenses = async (
    event?: FormEvent<HTMLFormElement>,
    eventIdOverride?: string,
  ) => {
    event?.preventDefault();
    const selectedEventId = (eventIdOverride ?? eventId).trim();
    if (!selectedEventId) {
      setExpenseError(t("feedback.selectEventRequired"));
      return;
    }

    setExpenseLoading(true);
    setExpenseError("");
    setExpenseRows([]);
    try {
      const result = await listExpenses(selectedEventId, {
        category: category.trim() || undefined,
        start_date: startDate ? new Date(startDate).toISOString() : undefined,
        end_date: endDate ? new Date(endDate).toISOString() : undefined,
        limit: 50,
        offset: 0,
      });
      setExpenseRows(result);
    } catch (caught) {
      setExpenseError(
        caught instanceof Error
          ? caught.message
          : t("feedback.expensesLoadError"),
      );
    } finally {
      setExpenseLoading(false);
    }
  };

  const showFundDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setEventNameError("");
    setSelectedEventName(null);
    setSelectedFund(null);
    try {
      const fund = await getFund(id);
      setSelectedFund(fund);
      if (fund.id_event) {
        const knownEvent = events?.find((event) => event.id_event === fund.id_event);
        if (knownEvent) {
          setSelectedEventName(knownEvent.title);
        } else {
          try {
            const event = await getTreasuryEvent(fund.id_event);
            setSelectedEventName(event.title);
          } catch (caught) {
            setEventNameError(
              caught instanceof Error
                ? caught.message
                : t("feedback.eventNameLoadError"),
            );
          }
        }
      }
    } catch (caught) {
      setDetailError(
        caught instanceof Error ? caught.message : t("feedback.detailLoadError"),
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const saveExpense = async (
    selectedEventId: string,
    expenseId: string | null,
    formData: FormData,
  ) => {
    if (expenseId) {
      await updateExpense(selectedEventId, expenseId, formData);
      showToast({ type: "success", message: t("feedback.expenseUpdateSuccess") });
    } else {
      await createExpense(selectedEventId, formData);
      showToast({ type: "success", message: t("feedback.expenseCreateSuccess") });
    }
    setEventId(selectedEventId);
    setExpenseDialogOpen(false);
    await reload();
    await loadExpenses(undefined, selectedEventId);
  };

  const exportReport = async (format: "csv" | "xlsx" | "pdf") => {
    try {
      await download(format);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.exportError"),
      });
    }
  };

  const operationColumns: Column<Fund>[] = [
    {
      key: "transaction_at",
      label: t("table.date"),
      render: (row) => new Date(row.transaction_at).toLocaleDateString(locale),
    },
    { key: "category", label: t("table.category") },
    {
      key: "amount",
      label: t("table.amount"),
      render: (row) => `${Number(row.amount).toLocaleString(locale)} ${t("currency")}`,
    },
    {
      key: "id_event",
      label: t("table.event"),
      render: (row) => row.id_event ? `${row.id_event.slice(0, 8)}…` : "—",
    },
    {
      key: "actions",
      label: t("table.details"),
      render: (row) => (
        <TableActions
          actions={[
            {
              label: t("actions.details"),
              icon: <EyeIcon />,
              onClick: () => void showFundDetail(row.id_fund),
            },
          ]}
        />
      ),
    },
  ];

  const expenseColumns: Column<Fund>[] = [
    {
      key: "transaction_at",
      label: t("table.date"),
      render: (row) => new Date(row.transaction_at).toLocaleString(locale),
    },
    { key: "category", label: t("table.category") },
    {
      key: "amount",
      label: t("table.amount"),
      render: (row) => `${Number(row.amount).toLocaleString(locale)} ${t("currency")}`,
    },
    {
      key: "justificative",
      label: t("table.proof"),
      render: (row) => row.justificative?.startsWith("http")
        ? (
          <a href={row.justificative} target="_blank" rel="noreferrer" className="text-brand-600 underline">
            {t("actions.details")}
          </a>
        )
        : row.justificative ?? "—",
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (row) => (
        <TableActions
          actions={[
            {
              label: t("actions.details"),
              icon: <EyeIcon />,
              onClick: () => void showFundDetail(row.id_fund),
            },
            {
              label: t("actions.edit"),
              icon: <PencilIcon />,
              variant: "primary",
              onClick: () => {
                setEditingExpense(row);
                setExpenseDialogOpen(true);
              },
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void exportReport("csv")}>
              {t("actions.exportCsv")}
            </Button>
            <Button variant="outline" onClick={() => void exportReport("xlsx")}>
              {t("actions.exportExcel")}
            </Button>
            <Button variant="outline" onClick={() => void exportReport("pdf")}>
              {t("actions.exportPdf")}
            </Button>
            <Button
              onClick={() => {
                setEditingExpense(null);
                setExpenseDialogOpen(true);
              }}
            >
              {t("actions.createExpense")}
            </Button>
          </div>
        }
      />

      {error && (
        <DataLoadError
          message={error}
          retryLabel={t("feedback.retry")}
          onRetry={reload}
          isRetrying={loading}
        />
      )}
      {budget && <BudgetCards budget={budget} />}

      <DataPanel
        title={t("table.operationsTitle")}
        description={t("table.operationsDescription")}
        rows={funds ?? []}
        columns={operationColumns}
        loading={loading}
        loadingLabel={t("feedback.loading")}
        empty={t("table.noOperations")}
      />

      <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
        <h2 className="text-lg font-semibold">{t("expenses.title")}</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {t("expenses.description")}
        </p>

        {eventsError && (
          <DataLoadError
            message={`${t("feedback.eventsLoadError")}: ${eventsError}`}
            retryLabel={t("feedback.retry")}
            onRetry={reload}
            isRetrying={eventsLoading}
            className="mt-4"
          />
        )}

        <form onSubmit={(event) => void loadExpenses(event)} className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <label className="text-sm xl:col-span-2">
            {t("filters.event")}
            <select
              value={eventOptions.some((item) => item.id_event === eventId) ? eventId : ""}
              onChange={(event) => setEventId(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
              disabled={eventsLoading && eventOptions.length === 0}
            >
              <option value="">
                {eventsLoading
                  ? t("filters.loadingEvents")
                  : t("filters.selectEvent")}
              </option>
              {eventOptions.map((item) => (
                <option key={item.id_event} value={item.id_event}>{item.title}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            {t("filters.category")}
            <Input className="mt-1.5" value={category} onChange={(event) => setCategory(event.target.value)} />
          </label>
          <label className="text-sm">
            {t("filters.startDate")}
            <Input className="mt-1.5" type="datetime-local" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label className="text-sm">
            {t("filters.endDate")}
            <Input className="mt-1.5" type="datetime-local" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={!eventId.trim() || expenseLoading}>
              {t("filters.show")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCategory("");
                setStartDate("");
                setEndDate("");
                setExpenseRows([]);
              }}
            >
              {t("filters.clear")}
            </Button>
          </div>
        </form>

        {expenseError && (
          <DataLoadError
            message={expenseError}
            retryLabel={t("feedback.retry")}
            onRetry={() => loadExpenses(undefined, eventId)}
            isRetrying={expenseLoading}
            className="mt-4"
          />
        )}

        <div className="mt-5">
          <DataPanel
            title={t("expenses.tableTitle")}
            description={
              expenseRows.length
                ? t("expenses.forEvent", {
                    event:
                      eventOptions.find((item) => item.id_event === eventId)
                        ?.title ?? eventId,
                  })
                : undefined
            }
            rows={expenseRows}
            columns={expenseColumns}
            loading={expenseLoading}
            loadingLabel={t("feedback.loading")}
            empty={t("expenses.empty")}
          />
        </div>
      </section>

      <ExpenseDialog
        open={expenseDialogOpen}
        onOpenChange={setExpenseDialogOpen}
        eventId={eventId}
        events={eventOptions}
        eventsLoading={eventsLoading}
        expense={editingExpense}
        onSave={saveExpense}
      />

      <FundDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        fund={selectedFund}
        eventName={selectedEventName}
        eventNameError={eventNameError}
        loading={detailLoading}
        error={detailError}
      />
    </div>
  );
}
