export type Campaign = {
  id_campaign: string
  title: string
  description: string | null
  goal: number | string | null
  collected_amount: number | string
  start_at: string | null
  finish_at: string | null
  categories: string[] | null
  image_url: string | null
  status: string
  progress_percent: number
}

export type PublicEvent = {
  id_event: string
  id_campaign: string
  title: string
  description: string | null
  expected_donation_types: string | null
  event_at: string | null
  place: string | null
  goal: number | string | null
  created_at: string
  updated_at: string
}

export type CampaignDonation = {
  id_don_f: string
  amount: number | string
  created_at: string
  is_anonymous: boolean
  display_name: string
  image_url: string | null
}
