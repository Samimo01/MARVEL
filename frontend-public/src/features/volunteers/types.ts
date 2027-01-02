export type PublicMission = {
  id_mission: string
  id_event?: string | null
  title: string
  start_at: string | null
  finish_at: string | null
  seat_number: number | null
  required_skills: string[]
  status: string
  place: string | null
  remaining_seats: number | null
}

export type MissionRegistrationResponse = {
  message: string
  sign_in: {
    id_mission: string
    is_validated: boolean
    is_canceled: boolean
  }
}

export type VolunteerMissionSignIn = {
  sign_in: {
    id_mission: string
    is_validated: boolean
    is_canceled: boolean
  }
  mission: Omit<PublicMission, 'remaining_seats'> & {
    remaining_seats?: number | null
    id_collect?: string | null
    id_event?: string | null
  }
}
