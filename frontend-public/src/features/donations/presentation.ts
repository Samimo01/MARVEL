import type {
  FinancialDonationStatus,
  NaturalDonationStatus,
  ObjectState,
  RecoveryMode,
} from '@/features/donations/types.ts'

export const objectStateLabels: Record<ObjectState, string> = {
  New: 'Neuf',
  Very_Good: 'Très bon état',
  Good: 'Bon état',
  Fair: 'État correct',
  Damaged: 'Abîmé',
  Unusable: 'Inutilisable',
}

export const financialStatusLabels: Record<FinancialDonationStatus, string> = {
  Failure: 'Échec',
  Pending: 'En attente',
  Success: 'Paiement confirmé (simulation)',
}

export const naturalStatusLabels: Record<NaturalDonationStatus, string> = {
  Declare: 'Déclaré — en attente d’étude',
  Collection_Planned: 'Collecte planifiée',
  valid: 'Accepté',
  Refuse: 'Refusé',
  In_Stock: 'Reçu en stock',
}

export const recoveryModeLabels: Record<RecoveryMode, string> = {
  Deposit: 'Dépôt',
  Collect: 'Collecte à votre adresse',
}

export function formatDonationDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date inconnue'

  return new Intl.DateTimeFormat('fr-DZ', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}
