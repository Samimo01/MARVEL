export type FinancialDonation = {
  id_don_f: string;
  amount: number | string;
  status: string;
  created_at: string;
  paid_at?: string | null;
  is_anonymous: boolean;
  id_campaign: string;
  failure_reason?: string | null;
  reference_payment?: string | null;
  id_user?: string | null;
};

export type FinancialDonationFilters = {
  status?: string;
  id_campaign?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
};

export type PaymentStatus = {
  status: string;
  reference_payment: string | null;
  paid_at: string | null;
};