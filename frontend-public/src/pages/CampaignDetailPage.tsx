
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import {
  fetchCampaignDonations,
  fetchPublicCampaign,
  fetchCampaignEvents,
} from '@/features/campaigns/api.ts'
import ProfileAvatar from '@/features/auth/components/ProfileAvatar.tsx'
import { formatAmount } from '@/lib/format.ts'
import type {
  Campaign,
  CampaignDonation,
  PublicEvent,
} from '@/features/campaigns/types.ts'
import './campaign-detail.css'

type PageState = 'loading' | 'success' | 'error'
type EventFilter = 'upcoming' | 'past' | 'undated'

const CURRENT_TIME = Date.now()

function formatDate(value: string | null, includeTime = false): string {
  if (!value) return 'Date à préciser'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date à préciser'

  return new Intl.DateTimeFormat('fr-DZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

function getDateParts(value: string | null) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return {
    day: new Intl.DateTimeFormat('fr-DZ', {
      day: '2-digit',
    }).format(date),
    month: new Intl.DateTimeFormat('fr-DZ', {
      month: 'short',
    })
      .format(date)
      .replace('.', ''),
    year: new Intl.DateTimeFormat('fr-DZ', {
      year: 'numeric',
    }).format(date),
  }
}

function formatCategory(value: string): string {
  const categories: Record<string, string> = {
    Food_aid: 'Aide alimentaire',
    Urgence: 'Urgence',
    Clothing_cover: 'Vêtements et couvertures',
  }

  return categories[value] ?? value.replaceAll('_', ' ')
}

function getCampaignStatus(status: string): string {
  const statuses: Record<string, string> = {
    In_progress: 'En cours',
    closed: 'Terminée',
    Draft: 'Brouillon',
    Invisible: 'Indisponible',
  }

  return statuses[status] ?? status
}

function CampaignDetailSkeleton() {
  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="w-full space-y-8 px-4 pt-28 pb-24 sm:px-6 sm:pt-32 xl:px-10 2xl:px-14">
        <div
          role="status"
          aria-label="Chargement de la campagne"
          aria-busy="true"
          className="space-y-8"
        >
          <Skeleton className="h-4 w-56 rounded-full" />
          <Skeleton className="h-16 w-3/4 max-w-3xl rounded-xl" />

          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-8">
              <Skeleton className="aspect-[16/7] w-full rounded-[28px]" />
              <Skeleton className="h-64 w-full rounded-[28px]" />
              <Skeleton className="h-72 w-full rounded-[28px]" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-80 w-full rounded-[28px]" />
              <Skeleton className="h-72 w-full rounded-[28px]" />
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

function EventCard({ event }: { event: PublicEvent }) {
  const isPast = event.event_at
    ? new Date(event.event_at).getTime() < CURRENT_TIME
    : false

  const dateParts = getDateParts(event.event_at)

  return (
    <Link
      to={`/evenements/${event.id_event}`}
      aria-label={`Voir le détail de l'événement ${event.title}`}
      className="group block rounded-[22px] outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <article className="flex h-full gap-4 rounded-[22px] border border-border bg-surface-raised p-4 transition-all duration-200 group-hover:border-primary/50 group-hover:shadow-lg sm:gap-5 sm:p-5">
        <div
          className={`flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl leading-tight ${isPast
            ? 'bg-surface-sunken text-muted'
            : 'bg-primary-soft text-accent-text'
            }`}
        >
          {dateParts ? (
            <>
              <span className="font-display text-2xl font-extrabold">
                {dateParts.day}
              </span>
              <span className="text-xs font-bold uppercase">
                {dateParts.month}
              </span>
              <span className="mt-0.5 text-[10px]">{dateParts.year}</span>
            </>
          ) : (
            <>
              <span className="text-xl">?</span>
              <span className="text-[10px] font-semibold uppercase">Date</span>
            </>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-display text-lg leading-snug font-bold text-foreground transition-colors group-hover:text-primary sm:text-xl">
              {event.title}
            </h3>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${isPast
                ? 'bg-surface-sunken text-muted'
                : 'bg-primary-soft text-accent-text'
                }`}
            >
              {isPast ? 'Terminé' : event.event_at ? 'À venir' : 'À confirmer'}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {event.description || 'Aucun détail supplémentaire disponible.'}
          </p>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
            {event.place && (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true">⌖</span>
                {event.place}
              </span>
            )}

            {event.expected_donation_types && (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true">♡</span>
                {event.expected_donation_types}
              </span>
            )}

            {event.goal !== null && (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true">◎</span>
                Objectif : {formatAmount(Number(event.goal) || 0)}
              </span>
            )}
          </div>

          <div className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">
            Découvrir l'événement
            <ActionArrow />
          </div>
        </div>
      </article>
    </Link>
  )
}

function CampaignDonations({
  donations,
}: {
  donations: CampaignDonation[]
}) {
  return (
    <section
      aria-labelledby="campaign-donations-title"
      className="overflow-hidden rounded-[26px] border border-border bg-surface-raised"
    >
      <div className="border-b border-border p-5 sm:p-6">
        <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
          Solidarité
        </p>
        <h2
          id="campaign-donations-title"
          className="mt-2 font-display text-xl font-bold text-foreground"
        >
          Nos donateurs
        </h2>
        <p className="mt-1 text-sm text-muted">
          Les personnes qui soutiennent cette initiative.
        </p>
      </div>

      {donations.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm leading-6 text-muted">
          Aucun don réussi n’est affiché pour cette campagne pour le moment.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {donations.map((donation) => (
            <article
              key={donation.id_don_f}
              className="flex items-center gap-3 p-4 sm:px-5"
            >
              <ProfileAvatar
                imageUrl={donation.is_anonymous ? null : donation.image_url}
                defaultImageUrl={
                  donation.is_anonymous ? '/anonyme.webp' : '/profil.webp'
                }
                darkModeInverted={donation.is_anonymous}
                alt={
                  donation.is_anonymous
                    ? `Avatar par défaut de ${donation.display_name}`
                    : `Photo de profil de ${donation.display_name}`
                }
                initials={donation.display_name.slice(0, 2).toUpperCase()}
                className="size-11 shrink-0 overflow-hidden rounded-full bg-primary-soft text-sm font-bold text-accent-text"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">
                  {donation.display_name}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {donation.is_anonymous
                    ? 'Don anonyme'
                    : 'Donateur identifié'}
                </p>
                <time
                  dateTime={donation.created_at}
                  className="mt-1 block text-xs text-muted"
                >
                  {formatDate(donation.created_at)}
                </time>
              </div>

              <p className="shrink-0 font-display text-base font-extrabold text-primary sm:text-lg">
                {formatAmount(Number(donation.amount) || 0)}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function CampaignEvents({
  events,
  upcomingEvents,
  pastEvents,
  undatedEvents,
}: {
  events: PublicEvent[]
  upcomingEvents: PublicEvent[]
  pastEvents: PublicEvent[]
  undatedEvents: PublicEvent[]
}) {
  const [selectedFilter, setSelectedFilter] = useState<EventFilter>(() =>
    upcomingEvents.length > 0
      ? 'upcoming'
      : pastEvents.length > 0
        ? 'past'
        : 'undated',
  )

  const filters: {
    id: EventFilter
    label: string
    events: PublicEvent[]
  }[] = [
      { id: 'upcoming', label: 'À venir', events: upcomingEvents },
      { id: 'past', label: 'Passés', events: pastEvents },
      { id: 'undated', label: 'À confirmer', events: undatedEvents },
    ]

  const selectedEvents =
    filters.find((filter) => filter.id === selectedFilter)?.events ?? []

  return (
    <section
      aria-labelledby="campaign-events-title"
      className="overflow-hidden rounded-[28px] border border-border bg-surface-raised"
    >
      <div className="border-b border-border p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
              Sur le terrain
            </p>
            <h2
              id="campaign-events-title"
              className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              Les événements de la campagne
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Retrouvez les actions organisées dans le cadre de cette campagne
              et consultez leurs informations détaillées.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:min-w-[360px]">
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-label={`${filter.label} (${filter.events.length})`}
                aria-pressed={selectedFilter === filter.id}
                onClick={() => setSelectedFilter(filter.id)}
                className={`rounded-xl border px-2 py-3 text-center transition-colors sm:px-4 ${selectedFilter === filter.id
                  ? 'border-primary bg-primary-soft text-accent-text'
                  : 'border-border bg-surface text-muted hover:border-primary/40 hover:text-foreground'
                  }`}
              >
                <span className="block text-lg font-extrabold">
                  {filter.events.length}
                </span>
                <span className="mt-0.5 block text-[11px] font-semibold sm:text-xs">
                  {filter.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7">
        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-5 py-12 text-center">
            <span className="text-3xl" aria-hidden="true">
              ◷
            </span>
            <h3 className="mt-3 font-display text-lg font-bold text-foreground">
              Aucun événement pour le moment
            </h3>
            <p className="mt-1 text-sm text-muted">
              Les événements associés à cette campagne apparaîtront ici.
            </p>
          </div>
        ) : selectedEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted">
            Aucun événement dans cette catégorie pour le moment.
          </div>
        ) : (
          <div className="grid gap-4 2xl:grid-cols-2">
            {selectedEvents.map((event) => (
              <EventCard key={event.id_event} event={event} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default function CampaignDetailPage() {
  const { id_campaign } = useParams<{ id_campaign: string }>()

  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [events, setEvents] = useState<PublicEvent[]>([])
  const [donations, setDonations] = useState<CampaignDonation[]>([])
  const [pageState, setPageState] = useState<PageState>('loading')
  const [settledCampaignId, setSettledCampaignId] = useState<string | null>(null)

  useEffect(() => {
    if (!id_campaign) return

    const campaignId = id_campaign
    let active = true

    async function loadCampaign() {
      setPageState('loading')
      setSettledCampaignId(null)
      setCampaign(null)
      setEvents([])
      setDonations([])

      try {
        const [campaignData, eventData, donationData] = await Promise.all([
          fetchPublicCampaign(campaignId),
          fetchCampaignEvents(campaignId),
          fetchCampaignDonations(campaignId),
        ])

        if (!active) return

        setCampaign(campaignData)
        setEvents(eventData)
        setDonations(donationData)
        setSettledCampaignId(campaignId)
        setPageState('success')
      } catch {
        if (!active) return

        setSettledCampaignId(campaignId)
        setPageState('error')
      }
    }

    void loadCampaign()

    return () => {
      active = false
    }
  }, [id_campaign])

  if (
    id_campaign &&
    (pageState === 'loading' || settledCampaignId !== id_campaign)
  ) {
    return (
      <PublicLayout fullWidth>
        <CampaignDetailSkeleton />
      </PublicLayout>
    )
  }

  if (!id_campaign || pageState === 'error' || !campaign) {
    return (
      <PublicLayout fullWidth>
        <main className="flex min-h-[75vh] w-full items-center justify-center bg-surface px-5 pt-28">
          <div className="flex w-full max-w-xl flex-col items-center py-16 text-center">
            <span className="flex size-20 items-center justify-center rounded-3xl bg-primary-soft font-display text-4xl font-extrabold text-primary">
              !
            </span>

            <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
              Campagne introuvable
            </h1>

            <p className="mt-3 leading-relaxed text-muted">
              Impossible de récupérer les informations de cette campagne.
              Elle n'existe peut-être plus ou n'est plus disponible.
            </p>

            <Link
              to="/campagnes"
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
            >
              <ActionArrow direction="left" />
              Retour aux campagnes
            </Link>
          </div>
        </main>
      </PublicLayout>
    )
  }

  const collected = Math.max(0, Number(campaign.collected_amount) || 0)
  const goal = Math.max(0, Number(campaign.goal) || 0)
  const progress = Math.min(
    100,
    Math.max(0, Number(campaign.progress_percent) || 0),
  )

  const upcomingEvents = events
    .filter(
      (event) =>
        event.event_at &&
        new Date(event.event_at).getTime() >= CURRENT_TIME,
    )
    .sort(
      (a, b) =>
        new Date(a.event_at!).getTime() -
        new Date(b.event_at!).getTime(),
    )

  const pastEvents = events
    .filter(
      (event) =>
        event.event_at &&
        new Date(event.event_at).getTime() < CURRENT_TIME,
    )
    .sort(
      (a, b) =>
        new Date(b.event_at!).getTime() -
        new Date(a.event_at!).getTime(),
    )

  const undatedEvents = events.filter((event) => !event.event_at)
  const donationUrl = `/don?campaign=${encodeURIComponent(campaign.id_campaign)}`

  return (
    <PublicLayout fullWidth>
      <main className="min-h-screen w-full overflow-hidden bg-surface">
        <div className="w-full px-4 pt-28 pb-20 sm:px-6 sm:pt-32 xl:px-10 2xl:px-14">
          <nav
            aria-label="Fil d’Ariane"
            className="mb-7 flex flex-wrap items-center gap-2 text-sm text-muted"
          >
            <Link to="/" className="transition-colors hover:text-foreground">
              Accueil
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to="/campagnes"
              className="transition-colors hover:text-foreground"
            >
              Campagnes
            </Link>
            <span aria-hidden="true">/</span>
            <span
              aria-current="page"
              className="max-w-[240px] truncate font-medium text-foreground"
            >
              {campaign.title}
            </span>
          </nav>

          {/* En-tête principal */}
          <header className="relative isolate overflow-hidden rounded-[30px] border border-border bg-deep text-white shadow-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-32 -right-20 size-[420px] rounded-full bg-primary/20 blur-[100px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-48 left-1/4 size-[420px] rounded-full bg-secondary/20 blur-[110px]"
            />

            <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(280px,420px)] lg:items-center lg:p-12 2xl:p-16">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold tracking-wide text-white">
                    CAMPAGNE SOLIDAIRE
                  </span>

                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                    <span
                      className={`size-2 rounded-full ${campaign.status === 'In_progress'
                        ? 'bg-emerald-400'
                        : 'bg-white/50'
                        }`}
                    />
                    {getCampaignStatus(campaign.status)}
                  </span>
                </div>

                <h1 className="mt-6 max-w-4xl font-display text-3xl leading-tight font-extrabold break-words text-white sm:text-4xl lg:text-5xl 2xl:text-6xl">
                  {campaign.title}
                </h1>

                <p className="mt-5 max-w-3xl text-sm leading-7 text-white/75 sm:text-base">
                  Découvrez cette initiative solidaire et contribuez à faire
                  la différence.
                </p>

                <div className="mt-7 flex flex-wrap gap-2">
                  {campaign.categories?.length ? (
                    campaign.categories.map((category) => (
                      <span
                        key={category}
                        className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90"
                      >
                        {formatCategory(category)}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                      Solidarité
                    </span>
                  )}
                </div>

                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <Link
                    to={donationUrl}
                    className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-primary px-7 py-3 text-sm font-extrabold text-primary-foreground shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-hover"
                  >
                    Soutenir cette campagne
                    <ActionArrow />
                  </Link>

                  <a
                    href="#campaign-events"
                    className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Voir les événements
                  </a>
                </div>
              </div>

              <div className="relative min-w-0">
                <div className="aspect-[5/4] overflow-hidden rounded-[24px] border border-white/15 bg-white/5 shadow-2xl">
                  {campaign.image_url ? (
                    <img
                      src={campaign.image_url}
                      alt={`Illustration de la campagne ${campaign.title}`}
                      fetchPriority="high"
                      style={{
                        viewTransitionName: `campaign-image-${campaign.id_campaign}`,
                      }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label="Illustration de campagne indisponible"
                      className="flex h-full items-center justify-center px-6 text-center text-sm text-white/60"
                    >
                      Image de la campagne non renseignée
                    </div>
                  )}
                </div>

                <div className="absolute -right-2 -bottom-4 rounded-2xl border border-white/15 bg-deep/90 px-5 py-4 shadow-xl backdrop-blur sm:right-4">
                  <p className="text-xs font-semibold text-white/60">
                    Progression de la collecte
                  </p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-white">
                    {progress.toFixed(0)} %
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Indicateurs de la campagne */}
          <section
            aria-label="Chiffres clés de la campagne"
            className="relative z-10 -mt-1 grid gap-3 pt-5 sm:grid-cols-3"
          >
            <div className="rounded-2xl border border-border bg-surface-raised p-5 sm:p-6">
              <p className="text-xs font-bold tracking-wide text-muted uppercase">
                Montant collecté
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                {formatAmount(collected)}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-raised p-5 sm:p-6">
              <p className="text-xs font-bold tracking-wide text-muted uppercase">
                Objectif de collecte
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                {goal > 0 ? formatAmount(goal) : 'À préciser'}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-raised p-5 sm:p-6">
              <p className="text-xs font-bold tracking-wide text-muted uppercase">
                Événements associés
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                {events.length}
              </p>
              <p className="mt-1 text-xs text-muted">
                {upcomingEvents.length} événement(s) à venir
              </p>
            </div>
          </section>

          {/* Contenu principal */}
          <div className="mt-10 grid items-start gap-8 2xl:grid-cols-[minmax(0,1fr)_390px]">
            <div className="min-w-0 space-y-9">
              {/* Description */}
              <section
                aria-labelledby="campaign-about-title"
                className="rounded-[28px] border border-border bg-surface-raised p-6 sm:p-9"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                      Notre engagement
                    </p>
                    <h2
                      id="campaign-about-title"
                      className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl"
                    >
                      À propos de cette campagne
                    </h2>
                  </div>

                  <span className="hidden size-12 items-center justify-center rounded-2xl bg-primary-soft text-2xl text-primary sm:flex">
                    ♡
                  </span>
                </div>

                <p className="mt-6 text-sm leading-8 whitespace-pre-line text-muted sm:text-base">
                  {campaign.description ||
                    'Aucune description n’a été renseignée pour cette campagne.'}
                </p>
              </section>

              {/* Événements */}
              <div id="campaign-events" className="scroll-mt-28">
                <CampaignEvents
                  events={events}
                  upcomingEvents={upcomingEvents}
                  pastEvents={pastEvents}
                  undatedEvents={undatedEvents}
                />
              </div>
            </div>

            {/* Colonne latérale */}
            <aside className="space-y-6 2xl:sticky 2xl:top-28">
              <section
                aria-label="Suivi de la collecte et actions"
                className="overflow-hidden rounded-[28px] border border-border bg-surface-raised"
              >
                <div className="border-b border-border p-6 sm:p-7">
                  <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                    Votre contribution
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-foreground">
                    Faisons la différence ensemble
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    Chaque contribution nous rapproche de notre objectif.
                  </p>
                </div>

                <div className="p-6 sm:p-7">
                  <p className="font-display text-3xl leading-tight font-extrabold break-words text-foreground sm:text-4xl">
                    {formatAmount(collected)}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {goal > 0
                      ? `collectés sur ${formatAmount(goal)}`
                      : 'collectés pour cette campagne'}
                  </p>

                  <div
                    role="progressbar"
                    aria-label={`Progression de la collecte pour ${campaign.title}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress)}
                    className="mt-6 h-3 overflow-hidden rounded-full bg-track"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-700"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs">
                    <span className="font-bold text-primary">
                      {progress.toFixed(0)} % atteint
                    </span>
                    <span className="text-muted">
                      {goal > 0
                        ? `Reste ${formatAmount(Math.max(goal - collected, 0))}`
                        : 'Objectif à préciser'}
                    </span>
                  </div>

                  <Link
                    to={donationUrl}
                    className="mt-7 inline-flex min-h-13 w-full items-center justify-center gap-3 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground shadow-[0_8px_24px_rgba(255,106,77,.25)] transition hover:-translate-y-0.5 hover:bg-primary-hover"
                  >
                    Faire un don
                    <ActionArrow />
                  </Link>

                  <p className="mt-3 text-center text-xs leading-5 text-muted">
                    Le parcours de don vous guidera à chaque étape.
                  </p>
                </div>

                <div className="border-t border-border bg-surface-sunken/50 p-6 sm:p-7">
                  <h3 className="font-display text-base font-bold text-foreground">
                    Calendrier de la campagne
                  </h3>

                  <dl className="mt-4 space-y-4 text-sm">
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-muted">Début</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {campaign.start_at ? (
                          <time dateTime={campaign.start_at}>
                            {formatDate(campaign.start_at)}
                          </time>
                        ) : (
                          'À préciser'
                        )}
                      </dd>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-muted">Fin</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {campaign.finish_at ? (
                          <time dateTime={campaign.finish_at}>
                            {formatDate(campaign.finish_at)}
                          </time>
                        ) : (
                          'À préciser'
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>

              <CampaignDonations donations={donations} />
            </aside>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-7">
            <Link
              to="/campagnes"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-accent-text transition-colors hover:text-primary"
            >
              <ActionArrow direction="left" />
              Voir toutes les campagnes
            </Link>

            <Link
              to={donationUrl}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-soft px-5 text-sm font-bold text-accent-text transition hover:bg-primary hover:text-primary-foreground"
            >
              Soutenir cette campagne
              <ActionArrow />
            </Link>
          </div>
        </div>
      </main>
    </PublicLayout>
  )
}
