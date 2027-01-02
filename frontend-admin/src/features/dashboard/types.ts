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

export type DashboardRole =
  | "admin"
  | "stock_manager"
  | "collection_manager"
  | "treasurer"
  | "beneficiary"
  | "volunteer";

export type AvailableDashboards = {
  available: DashboardRole[];
};

export type NotificationsBlock = {
  unread_count: number;
  latest: Array<{
    id_notif: string;
    title: string | null;
    message: string;
    created_at: string;
    entity_type: string | null;
    entity_id: string | null;
    is_read: boolean;
  }>;
};

export type StockDashboard = {
  generated_at: string;
  notifications: NotificationsBlock;
  stock: {
    total_items: number;
    out_of_stock_count: number;
    below_limit_count: number;
    critical: Array<{
      id_stock: string;
      title: string;
      available_quantity: string;
      limit_alert: string | null;
    }>;
  };
  natural_donations: {
    by_status: {
      Declare: number;
      valid: number;
      Collection_Planned: number;
      Refuse: number;
      In_Stock: number;
    };
    to_validate: number;
    to_plan_collect: number;
    to_receive: number;
  };
  items: {
    received_not_stocked: number;
    non_compliant_count: number;
    stocked_quantity: string;
  };
  collects: {
    upcoming: Array<{
      id_collect: string;
      place: string;
      planned_at: string;
    }>;
    late_count: number;
  };
  distributions: {
    by_status: {
      Planned: number;
      Exited: number;
      Delivered_confirmed: number;
      Canceled: number;
    };
    next_7_days: Array<{
      id_distrib: string;
      planned_at: string | null;
      lines_count: number;
    }>;
    exited_not_confirmed_count: number;
    distributed_quantity: string;
  };
};

export type CollectionDashboard = {
  generated_at: string;
  notifications: NotificationsBlock;
  requests: {
    help: {
      by_status: Record<string, number>;
      by_type: Array<{ help_request_type: string | null; count: number }>;
    };
    volunteer: { by_status: Record<string, number> };
    to_process_total: number;
    oldest_pending_at: string | null;
    avg_processing_days: number | null;
    acceptance_rate: number | null;
  };
  beneficiary_files: {
    by_status: Record<string, number>;
    new_count: number;
  };
  campaigns: {
    by_status: Record<string, number>;
    ending_soon_count: number;
    active: Array<{
      id_campaign: string;
      title: string;
      goal: string | null;
      balance: string;
      progress_rate: number | null;
      days_left: number | null;
    }>;
  };
  events: {
    upcoming: Array<{
      id_event: string;
      title: string;
      event_at: string | null;
      place: string | null;
      campaign_title: string | null;
    }>;
  };
  missions: {
    by_status: Record<string, number>;
    next: Array<{
      id_mission: string;
      title: string;
      start_at: string | null;
      seat_number: number | null;
      validated_sign_ins: number;
    }>;
    fill_rate: number | null;
    understaffed_48h_count: number;
  };
  sign_ins: Record<string, number>;
  volunteers: Record<string, number>;
  collects: Record<string, number>;
};

export type TreasurerDashboard = {
  generated_at: string;
  period: { from: string; to: string };
  notifications: NotificationsBlock;
  donations: {
    total_amount: string;
    count: number;
    previous_period_amount: string;
    variation_percent: number | null;
    average: string | null;
    max: string | null;
    anonymous_share: number | null;
    pending: Record<string, string | number>;
    failure: Record<string, number | null>;
    failure_reasons: Array<Record<string, string | number>>;
    monthly: Array<Record<string, string | number>>;
  };
  expenses: {
    total: string;
    period_total: string;
    by_category: Array<{ category: string; amount: string }>;
    monthly: Array<{ month: string; amount: string }>;
    without_proof_count: number;
    latest: Array<{
      id_fund: string;
      amount: string;
      category: string | null;
      transaction_at: string;
      event_title: string | null;
    }>;
  };
  balance: Record<string, string>;
  campaigns: {
    balances: Array<{
      id_campaign: string;
      title: string;
      status: string;
      goal: string | null;
      balance: string;
      progress_rate: number | null;
      donors_count: number;
      anonymous_count: number;
      pending_amount: string;
    }>;
  };
  events: {
    expenses: Array<{
      id_event: string;
      title: string;
      campaign_title: string | null;
      amount: string;
    }>;
  };
};

export type RoleDashboard = Dashboard | StockDashboard | CollectionDashboard | TreasurerDashboard;
