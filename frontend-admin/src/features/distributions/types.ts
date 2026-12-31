export type DistributionStatus =
  | "Planned"
  | "Exited"
  | "Delivered_confirmed"
  | "Canceled";

export type DistributionLine = {
  id_distribution_line: string;
  id_stock: string;
  quantity: string;
};

export type DistributionListItem = {
  id_distribution: string;
  id_ben_file: string;
  status: DistributionStatus;
  distribution_date: string | null;
  created_at: string;
};

export type Distribution = DistributionListItem & {
  created_by: string | null;
  lines: DistributionLine[];
};

export type DistributionCreatePayload = {
  id_ben_file: string;
  distribution_date: string | null;
  lines: { id_stock: string; quantity: string }[];
};

export type DistributionUpdatePayload = {
  id_ben_file?: string | null;
  distribution_date?: string | null;
  lines?: { id_stock: string; quantity: string }[];
};
