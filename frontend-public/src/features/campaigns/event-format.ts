import type { PublicEvent } from '@/features/campaigns/types.ts'

export type EventStatus = {
  label: string
  style: string
  dot: string
}

export function formatEventDate(value: string | null): string {
  if (!value) return 'Date à préciser'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date à préciser'

  return new Intl.DateTimeFormat('fr-DZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function getEventDateParts(value: string | null) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return {
    day: new Intl.DateTimeFormat('fr-DZ', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('fr-DZ', { month: 'short' })
      .format(date)
      .replace('.', ''),
    year: new Intl.DateTimeFormat('fr-DZ', { year: 'numeric' }).format(date),
  }
}

export function getEventStatus(event: PublicEvent, currentTime: number): EventStatus {
  const eventTime = event.event_at ? new Date(event.event_at).getTime() : NaN

  if (!Number.isFinite(eventTime)) {
    return {
      label: 'Date à confirmer',
      style: 'border-secondary/20 bg-secondary/10 text-violet-text',
      dot: 'bg-secondary',
    }
  }

  if (eventTime < currentTime) {
    return {
      label: 'Terminé',
      style: 'border-border bg-surface-alt text-muted',
      dot: 'bg-muted',
    }
  }

  return {
    label: 'À venir',
    style: 'border-primary/20 bg-primary-soft text-accent-text',
    dot: 'bg-primary',
  }
}

export function formatEventDonationType(value: string): string {
  const labels: Record<string, string> = {
    Nature: 'Dons en nature',
    Mixed: 'Dons financiers et en nature',
    Finnancial: 'Dons financiers',
  }

  return labels[value] ?? value.replaceAll('_', ' ')
}
