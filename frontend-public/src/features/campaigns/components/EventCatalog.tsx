import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import EmptyState from '@/components/feedback/EmptyState.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import EventCatalogCard from '@/features/campaigns/components/EventCatalogCard.tsx'
import { fetchPublicCampaigns, fetchPublicEvents } from '@/features/campaigns/api.ts'
import { formatEventDonationType } from '@/features/campaigns/event-format.ts'
import type { Campaign, PublicEvent } from '@/features/campaigns/types.ts'
import { useAsync } from '@/hooks/useAsync.ts'
import './campaign-hero.css'

type EventFilter = 'all' | 'upcoming' | 'past' | 'undated'
type SortOption = 'recent' | 'oldest'

const EMPTY_EVENTS: PublicEvent[] = []
const CURRENT_TIME = Date.now()

function getEventCategory(event: PublicEvent): EventFilter {
  const eventTime = event.event_at ? new Date(event.event_at).getTime() : NaN

  if (!Number.isFinite(eventTime)) return 'undated'
  return eventTime >= CURRENT_TIME ? 'upcoming' : 'past'
}

function EventHero({
  events,
  statsReady,
}: {
  events: PublicEvent[]
  statsReady: boolean
}) {
  const statistics = events.reduce(
    (counts, event) => {
      counts[getEventCategory(event)] += 1
      return counts
    },
    { upcoming: 0, past: 0, undated: 0 },
  )

  return (
    <section className="campaign-hero relative isolate flex min-h-[540px] items-center overflow-hidden rounded-b-[32px] bg-[#171322] text-white sm:min-h-[500px]">
      <img
        src="https://images.unsplash.com/photo-1628717341663-0007b0ee2597?auto=format&fit=crop&w=2000&q=80"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="campaign-hero__image absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div aria-hidden="true" className="campaign-hero__overlay absolute inset-0 -z-10" />

      <div className="mx-auto grid w-full max-w-[1400px] items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_300px] lg:px-10">
        <div className="max-w-[780px]">
          <nav
            aria-label="Fil d’Ariane"
            className="campaign-hero__breadcrumb mb-6 flex items-center gap-2 text-xs font-medium text-white/75"
          >
            <Link to="/" className="transition hover:text-white">
              Accueil
            </Link>
            <span aria-hidden="true">/</span>
            <span
              aria-current="page"
              className="campaign-hero__breadcrumb-current text-white"
            >
              Événements
            </span>
          </nav>

          <h1 className="max-w-[760px] font-display text-[clamp(2.8rem,6vw,4.4rem)] leading-[1.02] font-extrabold tracking-[-.035em]">
            Les rendez-vous{' '}
            <span className="campaign-hero__highlight text-champagne underline decoration-primary decoration-4 underline-offset-4">
              solidaires.
            </span>
          </h1>

          <p className="campaign-hero__description mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Retrouvez les événements annoncés par MARVEL, avec leurs dates, leurs lieux et
            les besoins signalés.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#event-results"
              className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-[0_10px_26px_rgba(255,107,74,.26)] transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-[0_14px_32px_rgba(255,107,74,.36)]"
            >
              Voir les événements
              <ActionArrow />
            </a>
          </div>
        </div>

        <aside
          aria-label="En ce moment"
          className="campaign-hero__stats rounded-[26px] border border-white/25 bg-white/10 p-5 shadow-[0_18px_50px_rgba(0,0,0,.18)] backdrop-blur-xl"
        >
          <h2 className="campaign-hero__stats-title text-xs font-bold tracking-[0.14em] text-white/70 uppercase">
            En ce moment
          </h2>
          <dl className="campaign-hero__stats-list mt-3 divide-y divide-white/20 border-y border-white/20">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="campaign-hero__stats-label text-sm text-white/90">
                À venir
              </dt>
              <dd className="campaign-hero__stats-value font-display text-2xl font-extrabold text-champagne">
                {statsReady ? statistics.upcoming : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="campaign-hero__stats-label text-sm text-white/90">
                Terminés
              </dt>
              <dd className="campaign-hero__stats-value font-display text-2xl font-extrabold text-champagne">
                {statsReady ? statistics.past : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="campaign-hero__stats-label text-sm text-white/90">
                Date à confirmer
              </dt>
              <dd className="campaign-hero__stats-value font-display text-2xl font-extrabold text-champagne">
                {statsReady ? statistics.undated : '—'}
              </dd>
            </div>
          </dl>
          <p className="campaign-hero__stats-note mt-4 text-[11px] text-white/55">
            {statsReady
              ? `${events.length} événements au total`
              : 'Chargement des événements'}
          </p>
        </aside>
      </div>
    </section>
  )
}

function EventCatalogSkeleton() {
  return (
    <div
      role="status"
      aria-label="Chargement des événements"
      aria-busy="true"
      className="space-y-7"
    >
      <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-5 sm:p-6">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-10 w-28 rounded-full" />
          ))}
        </div>
      </section>
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6"
          >
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-7 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-full rounded-full" />
            <Skeleton className="h-4 w-5/6 rounded-full" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function EventCatalog() {
  const state = useAsync(fetchPublicEvents)
  const [search, setSearch] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<EventFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [campaigns, setCampaigns] = useState<Campaign[]>([])

  useEffect(() => {
    let active = true

    fetchPublicCampaigns()
      .then((data) => {
        if (active) setCampaigns(data)
      })
      .catch(() => {
        if (active) setCampaigns([])
      })

    return () => {
      active = false
    }
  }, [])

  const events = state.status === 'success' ? state.data : EMPTY_EVENTS

  const statistics = useMemo(() => {
    const counts = { upcoming: 0, past: 0, undated: 0 }

    for (const event of events) {
      counts[getEventCategory(event)] += 1
    }

    return counts
  }, [events])

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('fr')

    const filtered = events.filter((event) => {
      const searchableFields = [
        event.title,
        event.description ?? '',
        event.place ?? '',
        event.expected_donation_types
          ? formatEventDonationType(event.expected_donation_types)
          : '',
      ]
      const matchesSearch =
        !normalizedSearch ||
        searchableFields.some((field) =>
          field.toLocaleLowerCase('fr').includes(normalizedSearch),
        )
      const matchesFilter =
        selectedFilter === 'all' || getEventCategory(event) === selectedFilter

      return matchesSearch && matchesFilter
    })

    return [...filtered].sort((a, b) => {
      const dateA = a.event_at ? new Date(a.event_at).getTime() : NaN
      const dateB = b.event_at ? new Date(b.event_at).getTime() : NaN
      const sortableDateA = Number.isFinite(dateA) ? dateA : Number.MAX_SAFE_INTEGER
      const sortableDateB = Number.isFinite(dateB) ? dateB : Number.MAX_SAFE_INTEGER

      return sortBy === 'recent'
        ? sortableDateA - sortableDateB
        : sortableDateB - sortableDateA
    })
  }, [events, search, selectedFilter, sortBy])

  if (state.status === 'loading') {
    return (
      <>
        <EventHero events={EMPTY_EVENTS} statsReady={false} />
        <div className="mx-auto w-full max-w-[1400px] space-y-10 px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
          <EventCatalogSkeleton />
        </div>
      </>
    )
  }

  if (state.status === 'error') {
    return (
      <>
        <EventHero events={EMPTY_EVENTS} statsReady={false} />
        <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 lg:px-10">
          <ErrorMessage
            message="Impossible de charger les événements. Réessayez dans un instant."
            retryLabel="Réessayer"
            onRetry={state.reload}
          />
        </div>
      </>
    )
  }

  if (events.length === 0) {
    return (
      <>
        <EventHero events={events} statsReady />
        <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 lg:px-10">
          <EmptyState message="Aucun événement disponible pour le moment." />
        </div>
      </>
    )
  }

  const filters: { value: EventFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Tous', count: events.length },
    { value: 'upcoming', label: 'À venir', count: statistics.upcoming },
    { value: 'past', label: 'Terminés', count: statistics.past },
    { value: 'undated', label: 'Dates à confirmer', count: statistics.undated },
  ]

  return (
    <>
      <EventHero events={events} statsReady />
      <div
        id="event-results"
        className="mx-auto w-full max-w-[1400px] scroll-mt-24 space-y-10 px-5 py-10 sm:px-8 sm:py-14 lg:px-10"
      >
        <section
          aria-label="Recherche et filtres des événements"
          className="rounded-[24px] border border-border bg-surface-raised p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                  Trouver un événement
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Recherchez par nom, lieu ou type de don.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="min-w-0 flex-1 xl:w-[min(34vw,420px)]">
                  <label htmlFor="event-search" className="sr-only">
                    Rechercher un événement
                  </label>
                  <input
                    id="event-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Nom, lieu ou type de don…"
                    className="min-h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm text-foreground transition outline-none placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="event-sort"
                    className="shrink-0 text-sm font-medium text-muted"
                  >
                    Trier
                  </label>
                  <div className="relative">
                    <select
                      id="event-sort"
                      value={sortBy}
                      onChange={(event) =>
                        setSortBy(event.target.value === 'oldest' ? 'oldest' : 'recent')
                      }
                      className="min-h-12 min-w-0 appearance-none rounded-xl border border-border bg-surface py-3 pr-12 pl-4 text-sm font-semibold text-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="recent">Plus proche</option>
                      <option value="oldest">Plus éloignée</option>
                    </select>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
                    >
                      <path
                        d="m5 7.5 5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-5">
              {filters.map((filter) => {
                const isSelected = selectedFilter === filter.value

                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setSelectedFilter(filter.value)}
                    aria-pressed={isSelected}
                    className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${
                      isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-surface text-muted hover:border-primary/60 hover:text-foreground'
                    }`}
                  >
                    {filter.label}
                    <span className="ml-2 opacity-70">{filter.count}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <section id="liste-evenements" aria-label="Résultats des événements">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              <span className="font-bold text-foreground">{filteredEvents.length}</span>{' '}
              événement(s) affiché(s)
            </p>
            {(search || selectedFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setSelectedFilter('all')
                }}
                className="text-sm font-semibold text-accent-text transition hover:underline"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          {filteredEvents.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-border bg-surface-raised px-6 py-16 text-center">
              <p className="font-display text-xl font-bold text-foreground">
                Aucun événement trouvé
              </p>
              <p className="mt-2 text-sm text-muted">
                Modifiez votre recherche ou vos filtres pour voir d’autres événements.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setSelectedFilter('all')
                }}
                className="mt-5 min-h-11 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
              >
                Voir tous les événements
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {filteredEvents.map((event) => {
                const campaign = campaigns.find(
                  (item) => item.id_campaign === event.id_campaign,
                )

                return (
                  <EventCatalogCard
                    key={event.id_event}
                    event={event}
                    campaignTitle={campaign?.title}
                  />
                )
              })}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
