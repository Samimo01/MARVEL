import { useMemo, useState, type FormEvent } from "react";
import {
  PageHeading,
  DataPanel,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTreasury } from "@/features/treasury/hooks/use-treasury";
import BudgetCards from "@/features/treasury/components/budget-cards";
import ExpenseDialog from "@/features/treasury/components/expense-dialog";
import FundDetailDialog from "@/features/treasury/components/fund-detail-dialog";
import type { Fund, TreasuryEvent } from "@/features/treasury/types";
import { EyeIcon, PencilIcon } from "@/icons";

export default function TreasuryPage() {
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
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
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
          title: `Événement lié à une opération (${fund.id_event.slice(0, 8)}…)`,
        });
      }
    });
    return [...options.values()];
  }, [events, funds]);

  const loadExpenses = async (
    event?: FormEvent<HTMLFormElement>,
    eventIdOverride?: string,
  ) => {
    event?.preventDefault();
    const selectedEventId = (eventIdOverride ?? eventId).trim();
    if (!selectedEventId) {
      setExpenseError("Sélectionnez un événement.");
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
          : "Impossible de charger les dépenses de cet événement.",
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
                : "Impossible de charger le nom de l’événement.",
            );
          }
        }
      }
    } catch (caught) {
      setDetailError(
        caught instanceof Error ? caught.message : "Impossible de charger l’opération.",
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
    setActionError("");
    try {
      if (expenseId) {
        await updateExpense(selectedEventId, expenseId, formData);
        setMessage("Dépense mise à jour.");
      } else {
        await createExpense(selectedEventId, formData);
        setMessage("Dépense enregistrée.");
      }
      setEventId(selectedEventId);
      setExpenseDialogOpen(false);
      await reload();
      await loadExpenses(undefined, selectedEventId);
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : "Impossible d’enregistrer la dépense.",
      );
      throw caught;
    }
  };

  const exportReport = async (format: "csv" | "xlsx" | "pdf") => {
    setActionError("");
    try {
      await download(format);
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : "Impossible d’exporter le rapport.",
      );
    }
  };

  const operationColumns: Column<Fund>[] = [
    {
      key: "transaction_at",
      label: "Date",
      render: (row) => new Date(row.transaction_at).toLocaleDateString("fr-FR"),
    },
    { key: "category", label: "Catégorie" },
    {
      key: "amount",
      label: "Montant",
      render: (row) => `${Number(row.amount).toLocaleString("fr-FR")} DA`,
    },
    {
      key: "id_event",
      label: "Événement",
      render: (row) => row.id_event ? `${row.id_event.slice(0, 8)}…` : "—",
    },
    {
      key: "actions",
      label: "Détail",
      render: (row) => (
        <TableActions
          actions={[
            {
              label: "Consulter",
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
      label: "Date",
      render: (row) => new Date(row.transaction_at).toLocaleString("fr-FR"),
    },
    { key: "category", label: "Catégorie" },
    {
      key: "amount",
      label: "Montant",
      render: (row) => `${Number(row.amount).toLocaleString("fr-FR")} DA`,
    },
    {
      key: "justificative",
      label: "Justificatif",
      render: (row) => row.justificative?.startsWith("http")
        ? (
          <a href={row.justificative} target="_blank" rel="noreferrer" className="text-brand-600 underline">
            Consulter
          </a>
        )
        : row.justificative ?? "—",
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => void showFundDetail(row.id_fund),
            },
            {
              label: "Modifier",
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
        title="Trésorerie"
        description="Consultez les opérations, le budget et les dépenses associées aux événements."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void exportReport("csv")}>Exporter CSV</Button>
            <Button variant="outline" onClick={() => void exportReport("xlsx")}>Exporter Excel</Button>
            <Button variant="outline" onClick={() => void exportReport("pdf")}>Exporter PDF</Button>
            <Button
              onClick={() => {
                setEditingExpense(null);
                setExpenseDialogOpen(true);
              }}
            >
              Nouvelle dépense
            </Button>
          </div>
        }
      />

      {message && <p role="status" className="mb-4 text-sm text-brand-600">{message}</p>}
      {actionError && <p role="alert" className="mb-4 text-sm text-red-600">{actionError}</p>}
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button type="button" onClick={() => void reload()}>Réessayer</button>
        </p>
      )}
      {budget && <BudgetCards budget={budget} />}

      <DataPanel
        title="Opérations financières"
        description="Montants et totaux affichés."
        rows={funds ?? []}
        columns={operationColumns}
        loading={loading}
      />

      <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
        <h2 className="text-lg font-semibold">Dépenses par événement</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Les événements proposés sont ceux à venir et ceux déjà associés à des opérations.
        </p>

        {eventsError && (
          <p role="alert" className="mt-2 text-sm text-amber-700">
            La liste des événements à venir n’a pas pu être chargée : {eventsError}
          </p>
        )}

        <form onSubmit={(event) => void loadExpenses(event)} className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <label className="text-sm xl:col-span-2">
            Événement
            <select
              value={eventOptions.some((item) => item.id_event === eventId) ? eventId : ""}
              onChange={(event) => setEventId(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
              disabled={eventsLoading && eventOptions.length === 0}
            >
              <option value="">Sélectionner un événement</option>
              {eventOptions.map((item) => (
                <option key={item.id_event} value={item.id_event}>{item.title}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Catégorie
            <Input className="mt-1.5" value={category} onChange={(event) => setCategory(event.target.value)} />
          </label>
          <label className="text-sm">
            Depuis
            <Input className="mt-1.5" type="datetime-local" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label className="text-sm">
            Jusqu’au
            <Input className="mt-1.5" type="datetime-local" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={!eventId.trim() || expenseLoading}>Afficher</Button>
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
              Effacer
            </Button>
          </div>
        </form>

        {expenseError && (
          <p role="alert" className="mt-4 text-sm text-red-600">{expenseError}</p>
        )}

        <div className="mt-5">
          <DataPanel
            title="Dépenses"
            description={expenseRows.length ? `Événement ${eventId}` : undefined}
            rows={expenseRows}
            columns={expenseColumns}
            loading={expenseLoading}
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
