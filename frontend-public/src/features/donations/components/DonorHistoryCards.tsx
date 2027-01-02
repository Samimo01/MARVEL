import { useState } from 'react'

import { HandHeartIcon } from '@/components/icons/index.tsx'
import {
  downloadFinancialReceipt,
  getFinancialDonation,
  getNaturalDonation,
} from '@/features/donations/api.ts'
import type {
  FinancialDonation,
  NaturalDonationWithItems,
} from '@/features/donations/types.ts'
import {
  financialStatusLabels,
  formatDonationDate,
  naturalStatusLabels,
  objectStateLabels,
  recoveryModeLabels,
} from '@/features/donations/presentation.ts'
import { formatAmount } from '@/lib/format.ts'

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez r�essayer.'
}

type FinancialDonationCardProps = {
  donation: FinancialDonation
  campaignTitle?: string
}

export function FinancialDonationCard({
  donation,
  campaignTitle,
}: FinancialDonationCardProps) {
  const [details, setDetails] = useState<FinancialDonation | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggleDetails() {
    if (expanded) {
      setExpanded(false)
      return
    }
    setError(null)
    if (details) {
      setExpanded(true)
      return
    }
    setLoadingDetails(true)
    try {
      const result = await getFinancialDonation(donation.id_don_f)
      setDetails(result)
      setExpanded(true)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoadingDetails(false)
    }
  }

  async function downloadReceipt() {
    setError(null)
    setDownloading(true)
    try {
      const blob = await downloadFinancialReceipt(donation.id_don_f)
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `confirmation-simulation-${donation.id_don_f}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <article className="donor-history-row min-w-[820px] bg-transparent p-4 sm:p-5">
      <div className="grid items-center gap-3 grid-cols-[minmax(220px,1fr)_minmax(150px,auto)_minmax(110px,auto)_auto_36px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <HandHeartIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-bold text-foreground">
              {campaignTitle ?? 'Don financier'}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {formatDonationDate(donation.created_at)}
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-accent-text">
          {donation.status === 'Success'
            ? 'Confirmé (simulation)'
            : financialStatusLabels[donation.status]}
        </span>
        <p className="font-bold text-foreground tabular-nums">
          {formatAmount(donation.amount)}
        </p>
        <button
          type="button"
          onClick={toggleDetails}
          disabled={loadingDetails}
          aria-expanded={expanded}
          className="inline-flex min-h-8 w-fit items-center justify-center rounded-full bg-surface-raised px-3 text-xs font-bold text-foreground transition hover:bg-surface-soft disabled:opacity-60"
        >
          {loadingDetails ? 'Chargement…' : 'Détail'}
        </button>
        {donation.status === 'Success' && (
          <button
            type="button"
            onClick={downloadReceipt}
            disabled={downloading}
            aria-label={
              downloading
                ? 'Préparation de la confirmation'
                : 'Télécharger la confirmation simulée'
            }
            title={
              downloading
                ? 'Préparation de la confirmation'
                : 'Télécharger la confirmation simulée'
            }
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface-raised text-muted transition hover:border-primary hover:text-primary disabled:opacity-60"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-4"
            >
              <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" />
            </svg>
          </button>
        )}
      </div>

      {expanded && details && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`financial-modal-title-${donation.id_don_f}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-deep/80 p-4 backdrop-blur-sm"
          onClick={() => setExpanded(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-surface-raised p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3
                id={`financial-modal-title-${donation.id_don_f}`}
                className="text-xl font-bold text-foreground"
              >
                {campaignTitle ?? 'Don financier'}
              </h3>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Fermer"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-soft text-foreground transition hover:border-primary"
              >
                <span aria-hidden="true" className="text-xl leading-none">×</span>
              </button>
            </div>
            <dl className="my-5 divide-y divide-border border-y border-border text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Type</dt>
                <dd className="font-semibold text-foreground">Don financier</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Montant</dt>
                <dd className="font-bold text-foreground tabular-nums">
                  {formatAmount(details.amount)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Date</dt>
                <dd className="text-foreground">
                  {formatDonationDate(details.created_at)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Statut</dt>
                <dd className="font-semibold text-primary">
                  {details.status === 'Success'
                    ? 'Paiement confirmé (simulation)'
                    : financialStatusLabels[details.status]}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Référence</dt>
                <dd className="max-w-[55%] break-all text-right font-mono text-foreground">
                  {details.reference_payment ?? 'Aucune référence'}
                </dd>
              </div>
            </dl>
            {details.paid_at && (
              <p className="mb-3 text-sm text-muted">
                Confirmé le {formatDonationDate(details.paid_at)}
              </p>
            )}
            {details.failure_reason && (
              <p className="mb-3 text-sm text-destructive">
                {details.failure_reason}
              </p>
            )}
            {details.is_anonymous && (
              <p className="mb-3 text-sm text-muted">
                Votre identité est masquée sur le justificatif.
              </p>
            )}
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="min-h-11 w-full rounded-full bg-primary font-bold text-primary-foreground transition hover:bg-primary-hover"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive mt-3 text-sm">
          {error}
        </p>
      )}
    </article>
  )
}

type NaturalDonationCardProps = {
  donation: NaturalDonationWithItems
  objectTypeNames: Map<string, string>
}

export function NaturalDonationCard({
  donation,
  objectTypeNames,
}: NaturalDonationCardProps) {
  const [details, setDetails] = useState<NaturalDonationWithItems | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggleDetails() {
    if (expanded) {
      setExpanded(false)
      return
    }
    if (details) {
      setExpanded(true)
      return
    }
    setError(null)
    setLoadingDetails(true)
    try {
      setDetails(await getNaturalDonation(donation.id_don_n))
      setExpanded(true)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoadingDetails(false)
    }
  }

  const displayedItems = details?.items ?? donation.items

  return (
    <article className="donor-history-row min-w-[820px] bg-transparent p-4 sm:p-5">
      <div className="grid items-center gap-3 grid-cols-[minmax(220px,1fr)_minmax(150px,auto)_minmax(110px,auto)_auto_36px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-champagne-surface text-champagne-foreground">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-5"
            >
              <path d="M4 7h16v13H4zM4 7l3-3h10l3 3M9 12h6" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="font-bold text-foreground">
              Don en nature ·{' '}
              {donation.recovery_mode
                ? recoveryModeLabels[donation.recovery_mode]
                : 'Mode à confirmer'}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {formatDonationDate(donation.created_at)}
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit rounded-full bg-champagne-surface px-3 py-1 text-xs font-bold text-champagne-foreground">
          {donation.status === 'Declare'
            ? 'En attente d’étude'
            : naturalStatusLabels[donation.status]}
        </span>
        <p className="font-bold text-foreground">
          {donation.recovery_mode
            ? recoveryModeLabels[donation.recovery_mode]
            : 'Mode à confirmer'}
        </p>
        <button
          type="button"
          onClick={toggleDetails}
          disabled={loadingDetails}
          aria-expanded={expanded}
          className="inline-flex min-h-8 w-fit items-center justify-center rounded-full bg-surface-raised px-3 text-xs font-bold text-foreground transition hover:bg-surface-soft disabled:opacity-60"
        >
          {loadingDetails ? 'Chargement…' : 'Détail'}
        </button>
        <span aria-hidden="true" className="size-9" />
      </div>
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`natural-modal-title-${donation.id_don_n}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-deep/80 p-4 backdrop-blur-sm"
          onClick={() => setExpanded(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface-raised p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3
                id={`natural-modal-title-${donation.id_don_n}`}
                className="text-xl font-bold text-foreground"
              >
                Don en nature ·{' '}
                {donation.recovery_mode
                  ? recoveryModeLabels[donation.recovery_mode]
                  : 'Mode à confirmer'}
              </h3>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Fermer"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-soft text-foreground transition hover:border-primary"
              >
                <span aria-hidden="true" className="text-xl leading-none">×</span>
              </button>
            </div>
            <dl className="my-5 divide-y divide-border border-y border-border text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Type</dt>
                <dd className="font-semibold text-foreground">Don en nature</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Montant / Mode</dt>
                <dd className="font-bold text-foreground">
                  {donation.recovery_mode
                    ? recoveryModeLabels[donation.recovery_mode]
                    : 'Mode à confirmer'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Date</dt>
                <dd className="text-foreground">
                  {formatDonationDate(donation.created_at)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Statut</dt>
                <dd className="font-semibold text-champagne-foreground">
                  {donation.status === 'Declare'
                    ? 'En attente d’étude'
                    : naturalStatusLabels[donation.status]}
                </dd>
              </div>
            </dl>
            {donation.collection_address && (
              <p className="mb-3 text-sm leading-relaxed text-muted">
                Adresse de collecte : {donation.collection_address}
              </p>
            )}
            {donation.planned_at && (
              <p className="mb-3 text-sm text-muted">
                Date de collecte prévue : {formatDonationDate(donation.planned_at)}
              </p>
            )}
            {details?.refusal_reason && (
              <p className="mb-3 text-sm text-destructive">
                Motif du refus : {details.refusal_reason}
              </p>
            )}
            <ul className="space-y-3">
              {displayedItems.map((item) => (
                <li key={item.id_nat} className="rounded-xl bg-surface-soft p-3 text-sm">
                  <p className="font-semibold text-foreground">
                    {item.id_object
                      ? (objectTypeNames.get(item.id_object) ?? 'Type d’objet')
                      : 'Type d’objet indisponible'}
                    {item.declared_quantity ? ` · ${item.declared_quantity}` : ''}
                  </p>
                  {item.declared_state && (
                    <p className="text-muted-foreground mt-1">
                      État déclaré : {objectStateLabels[item.declared_state]}
                    </p>
                  )}
                  {item.description && (
                    <p className="text-muted-foreground mt-1 whitespace-pre-wrap">
                      {item.description}
                    </p>
                  )}
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={`Photo de l’objet ${objectTypeNames.get(item.id_object ?? '') ?? ''}`}
                      loading="lazy"
                      className="mt-3 max-h-56 w-full rounded-lg object-cover sm:w-auto"
                    />
                  )}
                  {item.non_compliant_reason && (
                    <p className="text-destructive mt-1">
                      Information : {item.non_compliant_reason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="mt-5 min-h-11 w-full rounded-full bg-primary font-bold text-primary-foreground transition hover:bg-primary-hover"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive mt-3 text-sm">
          {error}
        </p>
      )}
    </article>
  )
}
