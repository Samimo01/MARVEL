export type FinancialDonationStatus = 'Failure' | 'Pending' | 'Success'

export type FinancialDonation = {
  id_don_f: string
  is_anonymous: boolean
  amount: string
  status: FinancialDonationStatus
  failure_reason: string | null
  reference_payment: string | null
  paid_at: string | null
  created_at: string
  id_user: string | null
  id_campaign: string
  id_ben_file: string | null
}

export type FinancialDonationPayload = {
  amount: string
  id_campaign: string
  is_anonymous: boolean
}

export type PaymentInit = {
  id_don_f: string
  payment_url: string
  message: string
}

export type PaymentStatus = {
  id_don_f: string
  status: FinancialDonationStatus
  reference_payment: string | null
  paid_at: string | null
}

export type ObjectType = {
  id_object: string
  name: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ObjectState = 'New' | 'Very_Good' | 'Good' | 'Fair' | 'Damaged' | 'Unusable'

export type RecoveryMode = 'Deposit' | 'Collect'

export type NaturalDonationItemPayload = {
  id_object: string
  declared_quantity: string
  declared_state: ObjectState
  description: string | null
}

export type NaturalDonationPayload = {
  recovery_mode: RecoveryMode
  collection_address: string | null
  items: NaturalDonationItemPayload[]
}

export type NaturalDonationItem = {
  id_don_n: string
  id_nat: string
  id_object: string | null
  description: string | null
  declared_quantity: string | null
  declared_state: ObjectState | null
  image_url: string | null
  received_quantity: string | null
  received_state: ObjectState | null
  is_compliant: boolean | null
  non_compliant_reason: string | null
  id_stock: string | null
}

export type NaturalDonationStatus =
  'Declare' | 'Collection_Planned' | 'valid' | 'Refuse' | 'In_Stock'

export type NaturalDonation = {
  id_don_n: string
  recovery_mode: RecoveryMode | null
  collection_address: string | null
  status: NaturalDonationStatus
  refusal_reason: string | null
  validated_by: string | null
  planned_by: string | null
  received_by: string | null
  validated_at: string | null
  planned_at: string | null
  received_at: string | null
  created_at: string
  id_user: string
  id_campaign: string | null
  id_collect: string | null
}

export type NaturalDonationWithItems = NaturalDonation & {
  items: NaturalDonationItem[]
}

export type NaturalDonationDraftItem = {
  localId: string
  id_object: string
  declared_quantity: string
  declared_state: ObjectState
  description: string
  image?: File
}
