export type PublicMission = {
  id_mission: string
  title: string
  start_at: string | null
  finish_at: string | null
  seat_number: number | null
  required_skills: string[]
  status: string
  place: string | null
}
