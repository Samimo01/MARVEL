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
