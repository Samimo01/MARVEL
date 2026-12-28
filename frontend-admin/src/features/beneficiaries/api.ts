import { apiRequest } from "@/app/api-client";
import type {
  BeneficiaryFileDetail,
  BeneficiaryFileListResponse,
  BeneficiaryDistribution,
} from "@/features/beneficiaries/types";

export const listBeneficiaries = (
  filters: { status?: string; search?: string; page?: number; page_size?: number } = {},
) =>
  apiRequest<BeneficiaryFileListResponse>("/beneficiary-files", {
    query: filters,
  });

export const getBeneficiary = (id: string) =>
  apiRequest<BeneficiaryFileDetail>(`/beneficiary-files/${id}`);

export const updateBeneficiaryStatus = (
  id: string,
  status: "activated" | "Suspended",
) =>
  apiRequest<BeneficiaryFileDetail>(`/beneficiary-files/${id}/status`, {
    method: "PATCH",
    body: { status },
  });

export const closeBeneficiary = (id: string) =>
  apiRequest<BeneficiaryFileDetail>(`/beneficiary-files/${id}/close`, {
    method: "POST",
  });

export const listBeneficiaryDistributions = (id: string) =>
  apiRequest<BeneficiaryDistribution[]>(
    `/beneficiary-files/${id}/distributions`,
  );
