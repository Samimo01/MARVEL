export type BeneficiarySummary = {
  id_user: string;
  firstname: string;
  lastname: string;
  nickname: string | null;
  email: string;
  tel: string | null;
};

export type HelpRequestSummary = {
  id_help_req: string;
  nature_need: string | null;
  address: string | null;
  request_at: string;
  status: string;
  reply_at: string | null;
  reason: string | null;
  help_request_type: string | null;
  denomination: string | null;
  registration_number: string | null;
  representative_name: string | null;
  representative_role: string | null;
  public_support: string | null;
  number_of_people: number | null;
  household_composition: string | null;
  employment_status: string | null;
  income: string | null;
};

export type BeneficiaryDistributionLine = {
  id_distribution_line: string;
  id_stock: string;
  quantity: string;
};

export type BeneficiaryDistribution = {
  id_distribution: string;
  id_ben_file: string;
  status: string;
  distribution_date: string | null;
  created_by: string | null;
  created_at: string;
  lines: BeneficiaryDistributionLine[];
};

export type BeneficiaryFile = {
  id_ben_file: string;
  status: "activated" | "Suspended" | "Closed";
  created_at: string;
  beneficiary: BeneficiarySummary;
  origin_request: HelpRequestSummary;
};

export type BeneficiaryFileDetail = BeneficiaryFile & {
  distributions_received: BeneficiaryDistribution[];
};

export type BeneficiaryFileListResponse = {
  items: BeneficiaryFile[];
  total: number;
  page: number;
  page_size: number;
};
