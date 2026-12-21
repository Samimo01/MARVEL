export type Campaign = {
  id_campaign: string;
  title: string;
  description?: string | null;
  goal?: number | string | null;
  status: string;
  start_at?: string | null;
  finish_at?: string | null;
  created_at?: string;
  collected_amount?: number | string;
  closed_at?: string | null;
  closure_reason?: string | null;
  categories?: string[] | null;
  image_url?: string | null;
};

export type CampaignPayload = {
  title: string;
  description?: string | null;
  goal?: number | null;
  start_at?: string | null;
  finish_at?: string | null;
  categories?: string[] | null;
};

export type CampaignEvent = {
  id_event: string;
  id_campaign: string;
  title: string;
  description?: string | null;
  expected_donation_types?: string | null;
  event_at?: string | null;
  place?: string | null;
  goal?: number | null;
  created_at: string;
  updated_at: string;
};

export type CampaignEventPayload = {
  title: string;
  description?: string | null;
  expected_donation_types?: string | null;
  event_at?: string | null;
  place?: string | null;
  goal?: number | null;
};