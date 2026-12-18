import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  createExpense,
  getBudgetSummary,
  getFund,
  getTreasuryEvent,
  listExpenses,
  listTreasuryEvents,
  listFunds,
  exportTreasury,
  updateExpense,
} from "@/features/treasury/api";
export function useTreasury() {
  const budget = useAsyncResource(getBudgetSummary);
  const funds = useAsyncResource(listFunds);
  const events = useAsyncResource(listTreasuryEvents);
  return {
    budget: budget.data,
    funds: funds.data,
    events: events.data,
    loading: budget.loading || funds.loading,
    error: budget.error || funds.error,
    eventsLoading: events.loading,
    eventsError: events.error,
    reload: () =>
      Promise.all([budget.reload(), funds.reload(), events.reload()]),
    export: exportTreasury,
    getFund,
    getTreasuryEvent,
    listExpenses,
    listTreasuryEvents,
    createExpense,
    updateExpense,
    reloadFunds: funds.reload,
  };
}
