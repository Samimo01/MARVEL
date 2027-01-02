import { useCallback, useState } from "react";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { listCampaigns } from "@/features/campaigns/api";
import {
  openFinancialDonationReceipt,
  getFinancialDonation,
  getFinancialDonationPaymentStatus,
  listFinancialDonations,
} from "@/features/financial-donations/api";
import type { FinancialDonationFilters } from "@/features/financial-donations/types"

export function useFinancialDonations() {
  const [filters, setFilters] = useState<FinancialDonationFilters>({
    limit: 50,
    offset: 0,
  });
  const loadDonations = useCallback(
    () => listFinancialDonations(filters),
    [filters],
  );
  const resource = useAsyncResource(loadDonations);
  const campaignsResource = useAsyncResource(listCampaigns);
  const rows = (resource.data ?? []).map((donation) => ({
    ...donation,
    canDownloadReceipt: donation.status === "Success",
  }));

  return {
    ...resource,
    rows,
    campaigns: campaignsResource.data ?? [],
    campaignsLoading: campaignsResource.loading,
    campaignsError: campaignsResource.error,
    reloadCampaigns: campaignsResource.reload,
    filters,
    setFilters,
    getDetail: getFinancialDonation,
    getPaymentStatus: getFinancialDonationPaymentStatus,
    openReceipt: openFinancialDonationReceipt,
  };
}
