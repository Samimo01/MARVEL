export type Budget = {
  total_donations: number | string;
  total_income: number | string;
  total_expenses: number | string;
  balance: number | string;
};
export type Fund = {
  id_fund: string;
  amount: number | string;
  category?: string | null;
  transaction_at: string;
  justificative?: string | null;
  id_event?: string | null;
  id_user?: string | null;
};

export type TreasuryEvent = {
  id_event: string;
  id_campaign: string;
  title: string;
  event_at?: string | null;
  place?: string | null;
};

export type ExpenseFilters = {
  category?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
};
