export type IndividualHelpRequestPayload = {
  nature_need: string
  address?: string
  number_of_people?: number
  household_composition?: string
  employment_status?: string
  income?: number
}

export type AssociationHelpRequestPayload = {
  denomination: string
  registration_number?: string
  representative_name?: string
  representative_role?: string
  public_support?: string
}

export type HelpRequestResponse = {
  id_help_req: string
  status: string
}

export type VolunteerRequestPayload = {
  availability: string
  skills?: string
  motivations: string
}

export type VolunteerRequestSummary = {
  id_volunt_req: string
  status: string
  request_at: string
  reason: string | null
}

export type MyRequestsResponse = {
  help_requests: unknown[]
  volunteer_requests: VolunteerRequestSummary[]
}

export type VolunteerRequestResponse = VolunteerRequestSummary
