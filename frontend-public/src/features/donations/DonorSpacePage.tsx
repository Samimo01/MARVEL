import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import Skeleton from '@/components/feedback/Skeleton.tsx'
import {
  downloadFinancialReceipt,
  listMyFinancialDonations,
  listMyNaturalDonations,
  getFinancialDonation,
  getNaturalDonation,
  listActiveObjectTypes,
} from '@/features/donations/api.ts'
import { fetchPublicCampaigns } from '@/features/campaigns/api.ts'
import type { Campaign } from '@/features/campaigns/types.ts'
import type {
  FinancialDonation,
  NaturalDonationWithItems,
  ObjectType,
} from '@/features/donations/types.ts'
import {
  financialStatusLabels,
  formatDonationDate,
  naturalStatusLabels,
  objectStateLabels,
  recoveryModeLabels,
} from '@/features/donations/presentation.ts'
import { formatAmount } from '@/lib/format.ts'
import { useAuth } from '@/features/auth/useAuth.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

function DonationListSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className="space-y-3"
    >
      <span className="sr-only">{label}…</span>
      {[0, 1].map((item) => (
        <div
          key={item}
          className="flex gap-4 rounded-2xl border border-border bg-surface p-5"
        >
          <Skeleton className="size-12 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-5 w-1/2 rounded-full" />
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-4 w-1/3 rounded-full" />
          </div>
          <Skeleton className="hidden h-8 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}

function DonorSpaceSkeleton() {
  return (
    <div
      aria-busy="true"
      className="space-y-10"
    >
      {[
        'Chargement des dons financiers',
        'Chargement des dons en nature',
      ].map((label) => (
        <section key={label} className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-3">
              <Skeleton className="h-6 w-40 rounded-full" />
              <Skeleton className="h-4 w-64 max-w-full rounded-full" />
            </div>
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
          <DonationListSkeleton label={label} />
        </section>
      ))}
    </div>
  )
}

type FinancialDonationCardProps = {
  donation: FinancialDonation
  campaignTitle?: string
}

function FinancialDonationCard({ donation, campaignTitle }: FinancialDonationCardProps) {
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
    <article className="bg-card rounded-2xl border border-border p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="font-bold text-foreground">
            Don financier · {formatAmount(donation.amount)}
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {campaignTitle ?? 'Campagne'} · {formatDonationDate(donation.created_at)}
          </p>
        </div>
        <span className="inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-accent-text">
          {financialStatusLabels[donation.status]}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <button
          type="button"
          onClick={toggleDetails}
          disabled={loadingDetails}
          aria-expanded={expanded}
          className="text-sm font-semibold text-accent-text underline decoration-primary underline-offset-4 disabled:opacity-60"
        >
          {loadingDetails
            ? 'Chargement…'
            : expanded
              ? 'Masquer le détail'
              : 'Voir le détail'}
        </button>
        {donation.status === 'Success' && (
          <button
            type="button"
            onClick={downloadReceipt}
            disabled={downloading}
            className="text-sm font-semibold text-accent-text underline decoration-primary underline-offset-4 disabled:opacity-60"
          >
            {downloading ? 'Préparation…' : 'Télécharger la confirmation simulée (PDF)'}
          </button>
        )}
      </div>

      {expanded && details && (
        <dl className="mt-4 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Statut</dt>
            <dd className="mt-1 font-medium text-foreground">
              {financialStatusLabels[details.status]}
              {details.status === 'Success' && ' — aucun paiement réel'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Référence de paiement</dt>
            <dd className="mt-1 font-mono break-all text-foreground">
              {details.reference_payment ?? 'Aucune référence'}
            </dd>
          </div>
          {details.paid_at && (
            <div>
              <dt className="text-muted-foreground">Date de confirmation</dt>
              <dd className="mt-1 text-foreground">
                {formatDonationDate(details.paid_at)}
              </dd>
            </div>
          )}
          {details.failure_reason && (
            <div>
              <dt className="text-muted-foreground">Information</dt>
              <dd className="mt-1 text-foreground">{details.failure_reason}</dd>
            </div>
          )}
          {details.is_anonymous && (
            <div>
              <dt className="text-muted-foreground">Confidentialité</dt>
              <dd className="mt-1 text-foreground">
                Votre identité est masquée sur le justificatif.
              </dd>
            </div>
          )}
        </dl>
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

function NaturalDonationCard({ donation, objectTypeNames }: NaturalDonationCardProps) {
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
    <article className="bg-card rounded-2xl border border-border p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="font-bold text-foreground">Don en nature</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {formatDonationDate(donation.created_at)}
            {donation.recovery_mode
              ? ` · ${recoveryModeLabels[donation.recovery_mode]}`
              : ''}
          </p>
        </div>
        <span className="inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-accent-text">
          {naturalStatusLabels[donation.status]}
        </span>
      </div>
      <button
        type="button"
        onClick={toggleDetails}
        disabled={loadingDetails}
        aria-expanded={expanded}
        className="mt-4 text-sm font-semibold text-accent-text underline decoration-primary underline-offset-4 disabled:opacity-60"
      >
        {loadingDetails
          ? 'Chargement…'
          : expanded
            ? 'Masquer le détail'
            : 'Voir le détail'}
      </button>
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-border pt-4">
          {donation.collection_address && (
            <p className="text-sm leading-relaxed">
              <span className="font-semibold text-foreground">Adresse de collecte :</span>{' '}
              <span className="text-muted-foreground">{donation.collection_address}</span>
            </p>
          )}
          {donation.planned_at && (
            <p className="text-muted-foreground text-sm leading-relaxed">
              Date de collecte prévue : {formatDonationDate(donation.planned_at)}
            </p>
          )}
          {details?.refusal_reason && (
            <p className="text-destructive text-sm">
              Motif du refus : {details.refusal_reason}
            </p>
          )}
          <ul className="space-y-3">
            {displayedItems.map((item) => (
              <li key={item.id_nat} className="rounded-xl bg-muted/40 p-3 text-sm">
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

export default function DonorSpacePage() {
  const { isAuthenticated, isLoading } = useAuth()
  const [financialDonations, setFinancialDonations] = useState<FinancialDonation[]>([])
  const [naturalDonations, setNaturalDonations] = useState<NaturalDonationWithItems[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [objectTypes, setObjectTypes] = useState<ObjectType[]>([])
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [campaignsLoading, setCampaignsLoading] = useState(true)
  const [objectTypesLoading, setObjectTypesLoading] = useState(true)
  const [financialLoading, setFinancialLoading] = useState(true)
  const [naturalLoading, setNaturalLoading] = useState(true)
  const [financialError, setFinancialError] = useState<string | null>(null)
  const [naturalError, setNaturalError] = useState<string | null>(null)
  const [financialRetry, setFinancialRetry] = useState(0)
  const [naturalRetry, setNaturalRetry] = useState(0)

  useEffect(() => {
    if (isLoading || !isAuthenticated) return

    let active = true
    listMyFinancialDonations()
      .then((result) => {
        if (active) setFinancialDonations(result)
      })
      .catch((error: unknown) => {
        if (active) setFinancialError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setFinancialLoading(false)
      })

    return () => {
      active = false
    }
  }, [financialRetry, isAuthenticated, isLoading])

  useEffect(() => {
    if (isLoading || !isAuthenticated) return

    let active = true
    listMyNaturalDonations()
      .then((result) => {
        if (active) setNaturalDonations(result)
      })
      .catch((error: unknown) => {
        if (active) setNaturalError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setNaturalLoading(false)
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, isLoading, naturalRetry])

  useEffect(() => {
    if (isLoading || !isAuthenticated) return

    let active = true
    fetchPublicCampaigns()
      .then((result) => {
        if (active) setCampaigns(result)
      })
      .catch(() => {
        if (active) {
          setCatalogError((current) =>
            current
              ? `${current} Les noms des campagnes ne sont pas disponibles.`
              : 'Les noms des campagnes ne sont pas disponibles pour le moment.',
          )
        }
      })
      .finally(() => {
        if (active) setCampaignsLoading(false)
      })
    listActiveObjectTypes()
      .then((result) => {
        if (active) setObjectTypes(result)
      })
      .catch(() => {
        if (active) {
          setCatalogError((current) =>
            current
              ? `${current} Certains types d’objet historiques peuvent ne pas être affichés.`
              : 'Certains types d’objet historiques peuvent ne pas être affichés.',
          )
        }
      })
      .finally(() => {
        if (active) setObjectTypesLoading(false)
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, isLoading])

  const campaignNames = useMemo(
    () => new Map(campaigns.map((campaign) => [campaign.id_campaign, campaign.title])),
    [campaigns],
  )
  const objectTypeNames = useMemo(
    () =>
      new Map(objectTypes.map((objectType) => [objectType.id_object, objectType.name])),
    [objectTypes],
  )
  const confirmedFinancialTotal = financialDonations
    .filter((donation) => donation.status === 'Success')
    .reduce((total, donation) => total + Number(donation.amount), 0)

  return (
    <PublicLayout>
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-8">
          <p className="mb-3 text-xs font-bold tracking-[0.16em] text-primary uppercase">
            Votre engagement
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Mon espace donateur
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            Retrouvez vos dons financiers, vos propositions en nature et leur état
            d’avancement.
          </p>
        </header>

        {isLoading ? (
          <DonorSpaceSkeleton />
        ) : !isAuthenticated ? (
          <section className="bg-card rounded-2xl border border-border p-6 sm:p-8">
            <h2 className="text-xl font-bold text-foreground">
              Connectez-vous pour accéder à vos dons
            </h2>
            <p className="text-muted-foreground mt-2">
              Cet espace est privé et réservé aux dons liés à votre compte.
            </p>
            <Link
              to="/connexion"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover motion-reduce:transition-none"
            >
              Se connecter
            </Link>
          </section>
        ) : (
          <div className="space-y-10">
            {!financialLoading && !naturalLoading && !financialError && !naturalError && (
              <section
                aria-label="Résumé de vos dons"
                className="grid gap-4 sm:grid-cols-2"
              >
                <div className="rounded-2xl border border-border bg-surface-raised p-5">
                  <p className="text-sm font-semibold text-muted">
                    Dons financiers confirmés
                  </p>
                  <p className="mt-2 text-2xl font-bold text-foreground">
                    {formatAmount(confirmedFinancialTotal)}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {
                      financialDonations.filter(
                        (donation) => donation.status === 'Success',
                      ).length
                    }{' '}
                    confirmation
                    {financialDonations.filter(
                      (donation) => donation.status === 'Success',
                    ).length > 1
                      ? 's'
                      : ''}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-surface-raised p-5">
                  <p className="text-sm font-semibold text-muted">
                    Propositions de dons en nature
                  </p>
                  <p className="mt-2 text-2xl font-bold text-foreground">
                    {naturalDonations.length}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    proposition{naturalDonations.length > 1 ? 's' : ''} enregistrée
                    {naturalDonations.length > 1 ? 's' : ''}
                  </p>
                </div>
              </section>
            )}
            {catalogError && (
              <p role="status" className="text-muted-foreground text-sm">
                {catalogError}
              </p>
            )}
            <section aria-labelledby="financial-donations-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="financial-donations-heading"
                    className="text-xl font-bold text-foreground"
                  >
                    Dons financiers
                  </h2>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Les confirmations disponibles sont des simulations : aucun paiement
                    réel n’est traité.
                  </p>
                </div>
                <Link
                  to="/don"
                  className="text-sm font-bold text-accent-text underline decoration-primary underline-offset-4"
                >
                  Faire un don
                </Link>
              </div>
              {financialLoading || campaignsLoading ? (
                <DonationListSkeleton label="Chargement de vos dons financiers" />
              ) : financialError ? (
                <div
                  role="alert"
                  className="bg-destructive/10 text-destructive rounded-2xl p-5 text-sm"
                >
                  <p>Impossible de charger vos dons financiers : {financialError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFinancialLoading(true)
                      setFinancialError(null)
                      setFinancialRetry((retry) => retry + 1)
                    }}
                    className="mt-3 rounded-lg px-3 py-2 font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Réessayer les dons financiers
                  </button>
                </div>
              ) : financialDonations.length === 0 ? (
                <p className="text-muted-foreground rounded-2xl border border-dashed border-border p-5">
                  Vous n’avez pas encore de don financier.
                </p>
              ) : (
                <div className="space-y-3">
                  {financialDonations.map((donation) => (
                    <FinancialDonationCard
                      key={donation.id_don_f}
                      donation={donation}
                      campaignTitle={campaignNames.get(donation.id_campaign)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="natural-donations-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="natural-donations-heading"
                    className="text-xl font-bold text-foreground"
                  >
                    Dons en nature
                  </h2>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Une proposition reste en attente jusqu’à son étude par l’équipe
                    MARVEL.
                  </p>
                </div>
                <Link
                  to="/don"
                  className="text-sm font-bold text-accent-text underline decoration-primary underline-offset-4"
                >
                  Proposer des objets
                </Link>
              </div>
              {naturalLoading || objectTypesLoading ? (
                <DonationListSkeleton label="Chargement de vos propositions" />
              ) : naturalError ? (
                <div
                  role="alert"
                  className="bg-destructive/10 text-destructive rounded-2xl p-5 text-sm"
                >
                  <p>Impossible de charger vos propositions : {naturalError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setNaturalLoading(true)
                      setNaturalError(null)
                      setNaturalRetry((retry) => retry + 1)
                    }}
                    className="mt-3 rounded-lg px-3 py-2 font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Réessayer les dons en nature
                  </button>
                </div>
              ) : naturalDonations.length === 0 ? (
                <p className="text-muted-foreground rounded-2xl border border-dashed border-border p-5">
                  Vous n’avez pas encore proposé de don en nature.
                </p>
              ) : (
                <div className="space-y-3">
                  {naturalDonations.map((donation) => (
                    <NaturalDonationCard
                      key={donation.id_don_n}
                      donation={donation}
                      objectTypeNames={objectTypeNames}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </PublicLayout>
  )
}
