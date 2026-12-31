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

function CampaignDetailSkeleton() {
  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 pt-28 pb-24 sm:px-6 sm:pt-32">
        <div
          role="status"
          aria-label="Chargement de la campagne"
          aria-busy="true"
          className="space-y-6"
        >
          <div className="space-y-4">
            <Skeleton className="h-4 w-56 rounded-full" />
            <Skeleton className="h-12 w-3/4 max-w-2xl rounded-xl" />
          </div>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-7">
              <Skeleton className="aspect-[16/7] w-full rounded-[24px]" />
              <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
                <Skeleton className="h-5 w-48 rounded-full" />
                <Skeleton className="h-8 w-3/4 rounded-lg" />
                <Skeleton className="h-4 w-full rounded-full" />
                <Skeleton className="h-4 w-11/12 rounded-full" />
              </section>
              <section className="space-y-5">
                <Skeleton className="h-8 w-60 rounded-lg" />
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
              </section>
            </div>
            <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
              <Skeleton className="h-10 w-48 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-3 w-full rounded-full" />
              <Skeleton className="h-12 w-full rounded-full" />
              <Skeleton className="h-12 w-full rounded-full" />
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}

// Référence temporelle stable, en dehors du rendu React.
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

function EventCard({ event }: { event: PublicEvent }) {
  const isPast = event.event_at
    ? new Date(event.event_at).getTime() < CURRENT_TIME
    : false

  const dateParts = getDateParts(event.event_at)

  return (
    <article className="flex gap-4 rounded-[20px] border border-border bg-surface-raised p-4 transition-colors hover:border-primary/40 sm:gap-5 sm:p-5">
      <div
        className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl leading-tight ${isPast ? 'bg-surface-alt text-muted' : 'bg-primary-soft text-accent-text'}`}
      >
        {dateParts ? (
          <>
            <span className="font-display text-2xl font-bold">{dateParts.day}</span>
            <span className="text-xs font-semibold uppercase">{dateParts.month}</span>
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
          <h3 className="font-display text-lg leading-snug font-bold text-foreground">
            {event.title}
          </h3>
          <span className="shrink-0 text-xs font-semibold text-muted">
            {event.event_at ? formatDate(event.event_at) : 'Date à confirmer'}
          </span>
        </div>
        <p className="mt-1 text-sm leading-6 text-muted">
          {event.description || 'Aucun détail supplémentaire disponible.'}
        </p>
        {(event.place || event.expected_donation_types || event.goal !== null) && (
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {event.place && <span>{event.place}</span>}
            {event.expected_donation_types && (
              <span>Besoins : {event.expected_donation_types}</span>
            )}
            {event.goal !== null && (
              <span>Objectif : {formatAmount(Number(event.goal) || 0)}</span>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

function CampaignDonations({ donations }: { donations: CampaignDonation[] }) {
  return (
    <section aria-labelledby="campaign-donations-title" className="space-y-4">
      <h2
        id="campaign-donations-title"
        className="font-display text-2xl font-bold text-foreground"
      >
        Donateurs de la campagne
      </h2>
      {donations.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
          Aucun don réussi n’est affiché pour cette campagne.
        </p>
      ) : (
        <div className="space-y-3">
          {donations.map((donation) => (
            <article
              key={donation.id_don_f}
              className="flex items-center gap-4 rounded-[20px] border border-border bg-surface-raised p-4"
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
                className="size-12 shrink-0 overflow-hidden rounded-full bg-primary-soft text-sm font-bold text-accent-text"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">
                  {donation.display_name}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {donation.is_anonymous ? 'Don anonyme' : 'Donateur identifié'}
                </p>
                <time
                  dateTime={donation.created_at}
                  className="mt-1 block text-xs text-muted"
                >
                  {formatDate(donation.created_at)}
                </time>
              </div>
              <p className="shrink-0 font-display text-lg font-extrabold text-primary">
                {formatAmount(Number(donation.amount) || 0)}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

type EventFilter = 'upcoming' | 'past' | 'undated'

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
    upcomingEvents.length > 0 ? 'upcoming' : pastEvents.length > 0 ? 'past' : 'undated',
  )
  const filters: { id: EventFilter; label: string; events: PublicEvent[] }[] = [
    { id: 'upcoming', label: 'À venir', events: upcomingEvents },
    { id: 'past', label: 'Passés', events: pastEvents },
    { id: 'undated', label: 'À confirmer', events: undatedEvents },
  ]
  const selectedEvents =
    filters.find((filter) => filter.id === selectedFilter)?.events ?? []

  return (
    <section aria-labelledby="campaign-events-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2
          id="campaign-events-title"
          className="font-display text-2xl font-bold text-foreground"
        >
          Événements de la campagne
        </h2>
        <div
          role="group"
          aria-label="Filtrer les événements"
          className="flex gap-5 border-b border-border"
        >
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={selectedFilter === filter.id}
              onClick={() => setSelectedFilter(filter.id)}
              className={`min-h-11 border-b-2 px-0.5 text-sm font-semibold transition-colors ${
                selectedFilter === filter.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted hover:text-foreground'
              }`}
            >
              {filter.label} ({filter.events.length})
            </button>
          ))}
        </div>
      </div>

      <div id="campaign-events-panel" className="space-y-3">
        {events.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            Aucun événement n’est associé à cette campagne pour le moment.
          </p>
        ) : selectedEvents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
            Aucun événement dans cette catégorie pour le moment.
          </p>
        ) : (
          selectedEvents.map((event) => <EventCard key={event.id_event} event={event} />)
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
    // L'absence d'identifiant est traitée directement dans le rendu.
    if (!id_campaign) return

    // TypeScript sait désormais que campaignId est une chaîne.
    const campaignId: string = id_campaign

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

  if (id_campaign && (pageState === 'loading' || settledCampaignId !== id_campaign)) {
    return (
      <PublicLayout fullWidth>
        <CampaignDetailSkeleton />
      </PublicLayout>
    )
  }

  if (!id_campaign || pageState === 'error' || !campaign) {
    return (
      <PublicLayout fullWidth>
        <main className="min-h-screen w-full bg-surface">
          <div className="mx-auto flex min-h-[65vh] w-full max-w-7xl flex-col items-center justify-center px-5 pt-28 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-soft text-4xl text-primary">
              !
            </span>

            <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
              Campagne introuvable
            </h1>

            <p className="mt-3 max-w-md leading-relaxed text-muted">
              Impossible de récupérer les informations de cette campagne. Elle n'existe
              peut-être plus ou n'est plus disponible.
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

  const progress = Math.min(100, Math.max(0, Number(campaign.progress_percent) || 0))

  const upcomingEvents = events
    .filter(
      (event) => event.event_at && new Date(event.event_at).getTime() >= CURRENT_TIME,
    )
    .sort((a, b) => new Date(a.event_at!).getTime() - new Date(b.event_at!).getTime())

  const pastEvents = events
    .filter(
      (event) => event.event_at && new Date(event.event_at).getTime() < CURRENT_TIME,
    )
    .sort((a, b) => new Date(b.event_at!).getTime() - new Date(a.event_at!).getTime())

  const undatedEvents = events.filter((event) => !event.event_at)
  const donationUrl = `/don?campaign=${encodeURIComponent(campaign.id_campaign)}`

  return (
    <PublicLayout fullWidth>
      <main className="min-h-screen w-full bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 pt-28 pb-20 sm:px-6 sm:pt-32">
          <nav
            aria-label="Fil d’Ariane"
            className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted"
          >
            <Link to="/" className="transition-colors hover:text-foreground">
              Accueil
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/campagnes" className="transition-colors hover:text-foreground">
              Campagnes
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-foreground">
              {campaign.title}
            </span>
          </nav>

          <header className="mb-7">
            <h1 className="font-display text-3xl leading-tight font-extrabold break-words text-foreground sm:text-4xl">
              {campaign.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {campaign.categories?.length ? (
                <span>{campaign.categories.map(formatCategory).join(', ')}</span>
              ) : (
                <span>Campagne solidaire</span>
              )}
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${campaign.status === 'In_progress' ? 'bg-primary' : 'bg-muted'}`}
                />
                {getCampaignStatus(campaign.status)}
              </span>
            </div>
          </header>

          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-8">
              <div className="campaign-detail-image relative aspect-[16/8] overflow-hidden rounded-[24px] border border-border bg-surface-raised">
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
                    className="flex h-full items-center justify-center px-6 text-center text-sm text-muted"
                  >
                    Image de la campagne non renseignée
                  </div>
                )}
              </div>

              <section
                aria-labelledby="campaign-about-title"
                className="rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8"
              >
                <h2
                  id="campaign-about-title"
                  className="font-display text-2xl font-bold text-foreground"
                >
                  À propos de cette campagne
                </h2>
                <p className="mt-3 text-sm leading-7 whitespace-pre-line text-muted sm:text-base">
                  {campaign.description ||
                    'Aucune description n’a été renseignée pour cette campagne.'}
                </p>
              </section>

              <CampaignEvents
                events={events}
                upcomingEvents={upcomingEvents}
                pastEvents={pastEvents}
                undatedEvents={undatedEvents}
              />
            </div>

            <div className="self-start space-y-5">
              <aside
                aria-label="Suivi de la collecte et actions"
                className="self-start rounded-[24px] border border-border bg-surface-raised p-5 sm:p-6"
              >
              <p className="font-display text-3xl leading-tight font-extrabold break-words text-foreground">
                {formatAmount(collected)}
              </p>
              <p className="mt-2 text-sm leading-6 text-muted">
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
                className="mt-5 h-3 overflow-hidden rounded-full bg-track"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted">
                <span className="font-bold text-primary">
                  {progress.toFixed(0)} % atteint
                </span>
                <span>
                  {goal > 0
                    ? `Reste ${formatAmount(Math.max(goal - collected, 0))}`
                    : 'Objectif à préciser'}
                </span>
              </div>

              <div className="mt-6 space-y-3">
                <Link
                  to={donationUrl}
                  className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_8px_24px_rgba(255,106,77,.25)] transition hover:-translate-y-0.5 hover:bg-primary-hover"
                >
                  Faire un don
                  <ActionArrow />
                </Link>
              </div>

              <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-5 text-sm">
                <dt className="text-muted">Début</dt>
                <dd className="text-right font-medium text-foreground">
                  {campaign.start_at ? (
                    <time dateTime={campaign.start_at}>
                      {formatDate(campaign.start_at)}
                    </time>
                  ) : (
                    'À préciser'
                  )}
                </dd>
                <dt className="text-muted">Fin</dt>
                <dd className="text-right font-medium text-foreground">
                  {campaign.finish_at ? (
                    <time dateTime={campaign.finish_at}>
                      {formatDate(campaign.finish_at)}
                    </time>
                  ) : (
                    'À préciser'
                  )}
                </dd>
              </dl>

                <p className="mt-4 text-xs leading-5 text-muted">
                  Le parcours de don vous guidera à chaque étape.
                </p>
              </aside>
              <CampaignDonations donations={donations} />
            </div>
          </div>

          <Link
            to="/campagnes"
            className="mt-10 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-text transition-colors hover:text-primary"
          >
            <ActionArrow direction="left" />
            Voir toutes les campagnes
          </Link>
        </div>
      </main>
    </PublicLayout>
  )
}
