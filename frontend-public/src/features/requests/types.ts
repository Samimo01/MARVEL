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
