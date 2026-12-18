import {
  openFinancialDonationReceipt,
  getSuccessfulDonations,
} from "@/features/financial-donations/api";

export const listReceipts = getSuccessfulDonations;
export const openReceipt = openFinancialDonationReceipt;