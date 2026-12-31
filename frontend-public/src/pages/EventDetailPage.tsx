import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import {
  CalendarIcon,
  CoinsIcon,
  HandHeartIcon,
  MapPinIcon,
  PackageIcon,
} from '@/components/icons/index.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import { fetchPublicCampaign, fetchPublicEvent } from '@/features/campaigns/api.ts'
import {
  formatEventDate,
  formatEventDonationType,
  getEventDateParts,
  getEventStatus,
} from '@/features/campaigns/event-format.ts'
import type { Campaign, PublicEvent } from '@/features/campaigns/types.ts'
import { formatAmount } from '@/lib/format.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'

type PageState = 'loading' | 'success' | 'error'

function EventDetailSkeleton() {
  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-28 pb-24 sm:px-6 sm:pt-32">
        <div
          role="status"
          aria-label="Chargement de l’événement"
          aria-busy="true"
          className="space-y-6"
        >
          <Skeleton className="h-4 w-56 rounded-full" />
          <section className="grid gap-8 rounded-[28px] bg-deep p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:p-12">
            <div className="space-y-6">
              <Skeleton tone="inverse" className="h-8 w-56 rounded-full" />
              <Skeleton tone="inverse" className="h-12 w-full max-w-3xl rounded-xl" />
              <Skeleton tone="inverse" className="h-4 w-full max-w-2xl rounded-full" />
              <Skeleton tone="inverse" className="h-12 w-48 rounded-full" />
            </div>
            <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <Skeleton tone="inverse" className="h-5 w-36 rounded-full" />
              <Skeleton tone="inverse" className="h-10 w-48 rounded-lg" />
              <Skeleton tone="inverse" className="h-4 w-full rounded-full" />
            </div>
          </section>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
              <Skeleton className="h-5 w-48 rounded-full" />
              <Skeleton className="h-8 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-11/12 rounded-full" />
            </section>
            <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
              <Skeleton className="h-5 w-40 rounded-full" />
              <Skeleton className="h-8 w-2/3 rounded-lg" />
              <Skeleton className="h-12 w-full rounded-full" />
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}

const CURRENT_TIME = Date.now()

function EventInfo({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-accent-text">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">{label}</p>
        <p className="mt-1.5 text-sm leading-6 font-semibold break-words text-foreground">
          {value}
        </p>
      </div>
    </div>
  )
}

export default function EventDetailPage() {
  const { id_event } = useParams<{ id_event: string }>()
  const [event, setEvent] = useState<PublicEvent | null>(null)
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [pageState, setPageState] = useState<PageState>('loading')
  const [retryKey, setRetryKey] = useState(0)
  const [settledEventId, setSettledEventId] = useState<string | null>(null)

  useEffect(() => {
    if (!id_event) return

    let active = true

    async function loadEvent() {
      setPageState('loading')
      setSettledEventId(null)
      setEvent(null)
      setCampaign(null)

      try {
        const data = await fetchPublicEvent(id_event)
        if (!active) return

        let campaignData: Campaign | null = null
        try {
          campaignData = await fetchPublicCampaign(data.id_campaign)
        } catch {
          // L'événement reste consultable si sa campagne ne l'est pas.
        }

        if (!active) return

        setEvent(data)
        setCampaign(campaignData)
        setSettledEventId(id_event)
        setPageState('success')
      } catch {
        if (!active) return

        setSettledEventId(id_event)
        setPageState('error')
      }
    }

    void loadEvent()

    return () => {
      active = false
    }
  }, [id_event, retryKey])

  if (id_event && (pageState === 'loading' || settledEventId !== id_event)) {
    return (
      <PublicLayout fullWidth>
        <EventDetailSkeleton />
      </PublicLayout>
    )
  }

  if (!id_event || pageState === 'error' || !event) {
    return (
      <PublicLayout fullWidth>
        <main className="min-h-screen w-full bg-surface">
          <div className="mx-auto flex min-h-[65vh] w-full max-w-6xl flex-col items-center justify-center px-5 pt-28 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-primary-soft font-display text-3xl font-bold text-primary">
              !
            </span>
            <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
              Événement introuvable
            </h1>
            <p className="mt-3 max-w-md leading-relaxed text-muted">
              Impossible de récupérer les informations de cet événement. Il n'existe
              peut-être plus ou n'est plus disponible.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {id_event && (
                <button
                  type="button"
                  onClick={() => {
                    setPageState('loading')
                    setSettledEventId(null)
                    setRetryKey((value) => value + 1)
                  }}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-surface-raised px-6 text-sm font-bold text-foreground transition hover:border-primary"
                >
                  Réessayer
                </button>
              )}
              <Link
                to="/evenements"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
              >
                Retour aux événements
              </Link>
            </div>
          </div>
        </main>
      </PublicLayout>
    )
  }

  const status = getEventStatus(event, CURRENT_TIME)
  const eventTime = event.event_at ? new Date(event.event_at).getTime() : NaN
  const canDonate = !Number.isFinite(eventTime) || eventTime >= CURRENT_TIME
  const dateParts = getEventDateParts(event.event_at)
  const goal = event.goal === null ? null : Number(event.goal)
  const donationUrl = `/don?campaign=${encodeURIComponent(event.id_campaign)}`

  return (
    <PublicLayout fullWidth>
      <main className="min-h-screen w-full bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 pt-28 pb-24 sm:px-6 sm:pt-32">
          <nav
            aria-label="Fil d’Ariane"
            className="mb-6 flex min-w-0 items-center gap-2 text-sm text-muted"
          >
            <Link
              to="/evenements"
              className="shrink-0 transition-colors hover:text-foreground"
            >
              Événements
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-foreground" aria-current="page">
              {event.title}
            </span>
          </nav>

          <section className="relative isolate overflow-hidden rounded-[28px] bg-deep shadow-xl shadow-deep/10">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,rgba(255,107,74,0.2),transparent_38%),radial-gradient(circle_at_90%_88%,rgba(164,120,250,0.22),transparent_38%)]"
            />
            <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center lg:p-12">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold tracking-[0.12em] text-white/85 uppercase">
                    <HandHeartIcon className="size-4 text-primary" />
                    Événement solidaire
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold ${status.style}`}
                  >
                    <span className={`size-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>

                <h1 className="mt-7 max-w-3xl font-display text-4xl leading-tight font-bold tracking-tight break-words text-white sm:text-5xl">
                  {event.title}
                </h1>
                <p className="mt-5 max-w-2xl text-sm leading-7 whitespace-pre-line text-white/70 sm:text-base">
                  {event.description ||
                    'Les détails de cet événement solidaire seront communiqués prochainement.'}
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  {canDonate && (
                    <Link
                      to={donationUrl}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/15 transition hover:-translate-y-0.5 hover:bg-primary-hover motion-reduce:transform-none"
                    >
                      Soutenir l’événement
                      <ActionArrow />
                    </Link>
                  )}
                  <Link
                    to="/evenements"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Tous les événements
                  </Link>
                </div>
              </div>

              <aside
                aria-label="Résumé du rendez-vous"
                className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-white backdrop-blur-sm sm:p-6"
              >
                <p className="text-xs font-bold tracking-[0.16em] text-white/55 uppercase">
                  Le rendez-vous
                </p>
                {dateParts ? (
                  <div className="mt-4 flex items-end gap-3">
                    <span className="font-display text-6xl leading-none font-bold text-white">
                      {dateParts.day}
                    </span>
                    <div className="pb-1">
                      <p className="font-display text-xl font-bold text-white capitalize">
                        {dateParts.month}
                      </p>
                      <p className="text-sm text-white/55">{dateParts.year}</p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 font-display text-2xl font-bold text-white">
                    Date à confirmer
                  </p>
                )}
                <div className="mt-5 flex items-start gap-3 border-t border-white/10 pt-4">
                  <CalendarIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-sm leading-6 text-white/75">
                    {formatEventDate(event.event_at)}
                  </p>
                </div>
                {event.place && (
                  <div className="mt-3 flex items-start gap-3">
                    <MapPinIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
                    <p className="text-sm leading-6 break-words text-white/75">
                      {event.place}
                    </p>
                  </div>
                )}
              </aside>
            </div>
          </section>

          <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section
              aria-labelledby="event-description-title"
              className="rounded-[24px] border border-border bg-surface-raised p-6 shadow-sm sm:p-8"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-accent-text uppercase">
                À propos
              </p>
              <h2
                id="event-description-title"
                className="mt-3 font-display text-2xl font-bold text-foreground sm:text-3xl"
              >
                Une action solidaire, concrètement.
              </h2>
              <p className="mt-5 text-sm leading-7 whitespace-pre-line text-muted sm:text-base">
                {event.description ||
                  'Les informations complémentaires sur cet événement seront ajoutées dès qu’elles seront disponibles.'}
              </p>
            </section>

            <section
              aria-labelledby="event-info-title"
              className="rounded-[24px] border border-border bg-surface-raised p-6 shadow-sm sm:p-7"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-accent-text uppercase">
                À retenir
              </p>
              <h2
                id="event-info-title"
                className="mt-3 font-display text-2xl font-bold text-foreground"
              >
                Informations pratiques
              </h2>
              <div className="mt-5 space-y-3">
                <EventInfo
                  icon={<CalendarIcon className="size-5" />}
                  label="Date et heure"
                  value={formatEventDate(event.event_at)}
                />
                <EventInfo
                  icon={<MapPinIcon className="size-5" />}
                  label="Lieu"
                  value={event.place || 'Lieu à préciser'}
                />
                {event.expected_donation_types && (
                  <EventInfo
                    icon={<PackageIcon className="size-5" />}
                    label="Type de don recherché"
                    value={formatEventDonationType(event.expected_donation_types)}
                  />
                )}
                {goal !== null && Number.isFinite(goal) && (
                  <EventInfo
                    icon={<CoinsIcon className="size-5" />}
                    label="Objectif de l’événement"
                    value={formatAmount(goal)}
                  />
                )}
              </div>
            </section>
          </div>

          {campaign && (
            <section
              aria-labelledby="event-campaign-title"
              className="mt-7 flex flex-col gap-5 rounded-[24px] border border-primary/20 bg-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface-raised text-accent-text">
                  <HandHeartIcon className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-accent-text uppercase">
                    Campagne associée
                  </p>
                  <h2
                    id="event-campaign-title"
                    className="mt-1 font-display text-xl font-bold text-foreground"
                  >
                    {campaign.title}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Cet événement contribue à cette campagne.
                  </p>
                </div>
              </div>
              <Link
                to={`/campagnes/${campaign.id_campaign}`}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-primary/20 bg-surface-raised px-5 text-sm font-bold text-accent-text transition hover:border-primary sm:self-center"
              >
                Voir la campagne
                <ActionArrow />
              </Link>
            </section>
          )}
        </div>
      </main>
    </PublicLayout>
  )
}
