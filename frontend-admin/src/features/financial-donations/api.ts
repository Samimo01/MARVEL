import { apiOpenDocument, apiRequest } from "@/app/api-client";
import type { FinancialDonation, FinancialDonationFilters } from "@/features/financial-donations/types";

export const listFinancialDonations = (filters?: FinancialDonationFilters) =>
  apiRequest<FinancialDonation[]>("/dons", { query: filters });
export const getFinancialDonation = (id: string) =>
  apiRequest<FinancialDonation>(`/dons/${id}`);
export const getSuccessfulDonations = () =>
  apiRequest<FinancialDonation[]>("/dons/succeed");
export const getFinancialDonationPaymentStatus = (id: string) =>
  apiRequest<{
    id_don_f: string;
    status: string;
    reference_payment: string | null;
    paid_at: string | null;
  }>(`/dons/financiers/${id}/payment-status`);
export const openFinancialDonationReceipt = (id: string) =>
  apiOpenDocument(`/dons/${id}/receipt`);
