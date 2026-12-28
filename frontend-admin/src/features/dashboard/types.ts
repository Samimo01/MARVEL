export type DailyAmount = {
  date: string;
  amount: string;
};

export type MonthlyAmount = {
  month: string;
  amount: string;
};

export type YearlyAmount = {
  year: string;
  amount: string;
};

export type FinancialDonationsStats = {
  total_amount: string;
  count: number;
  daily: DailyAmount[];
  monthly: MonthlyAmount[];
  yearly: YearlyAmount[];
};

export type CategoryShare = {
  id_object: string;
  name: string;
  quantity: string;
  percentage: number;
};

export type NaturalDonationsStats = {
  declared_count: number;
  by_category: CategoryShare[];
};

export type CampaignsStats = {
  active_count: number;
};

export type PendingActions = {
  total: number;
  help_requests: number;
  volunteer_requests: number;
  natural_donations_to_validate: number;
  sign_ins_to_validate: number;
};

export type RecentActivityItem = {
  title: string;
  subtitle: string | null;
  occurred_at: string;
  status: string;
  entity_type: "natural_don" | "campaign" | "collect";
  entity_id: string;
};

export type Dashboard = {
  generated_at: string;
  financial_donations: FinancialDonationsStats;
  natural_donations: NaturalDonationsStats;
  campaigns: CampaignsStats;
  pending_actions: PendingActions;
  recent_activity: RecentActivityItem[];
};
