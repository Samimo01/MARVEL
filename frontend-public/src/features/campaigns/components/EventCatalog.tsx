import { useEffect, useMemo, useState } from 'react'

import EmptyState from '@/components/feedback/EmptyState.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'

import EventCatalogCard from '@/features/campaigns/components/EventCatalogCard.tsx'
import {
    fetchPublicCampaigns,
    fetchPublicEvents,
} from '@/features/campaigns/api.ts'

import { useAsync } from '@/hooks/useAsync.ts'

import type {
    Campaign,
    PublicEvent,
} from '@/features/campaigns/types.ts'

type EventFilter = 'all' | 'upcoming' | 'past' | 'undated'
type SortOption = 'recent' | 'oldest'

const EMPTY_EVENTS: PublicEvent[] = []

function getEventCategory(event: PublicEvent): EventFilter {
    if (!event.event_at) return 'undated'

    return new Date(event.event_at).getTime() >= Date.now()
        ? 'upcoming'
        : 'past'
}

export default function EventCatalog() {
    const state = useAsync(fetchPublicEvents)

    const [search, setSearch] = useState('')
    const [selectedFilter, setSelectedFilter] = useState<EventFilter>('all')
    const [sortBy, setSortBy] = useState<SortOption>('recent')

    const [campaigns, setCampaigns] = useState<Campaign[]>([])
    const [campaignsLoading, setCampaignsLoading] = useState(true)

    // Récupération des campagnes pour identifier celle de chaque événement.
    useEffect(() => {
        let active = true

        fetchPublicCampaigns()
            .then((data) => {
                if (active) {
                    setCampaigns(data)
                }
            })
            .catch(() => {
                if (active) {
                    setCampaigns([])
                }
            })
            .finally(() => {
                if (active) {
                    setCampaignsLoading(false)
                }
            })

        return () => {
            active = false
        }
    }, [])

    const events =
        state.status === 'success' ? state.data : EMPTY_EVENTS

    const statistics = useMemo(() => {
        const upcoming = events.filter(
            (event) => getEventCategory(event) === 'upcoming',
        ).length

        const past = events.filter(
            (event) => getEventCategory(event) === 'past',
        ).length

        const undated = events.filter(
            (event) => getEventCategory(event) === 'undated',
        ).length

        return { upcoming, past, undated }
    }, [events])

    const filteredEvents = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase('fr')

        const filtered = events.filter((event) => {
            const matchesSearch =
                !normalizedSearch ||
                event.title.toLocaleLowerCase('fr').includes(normalizedSearch) ||
                (event.description ?? '')
                    .toLocaleLowerCase('fr')
                    .includes(normalizedSearch) ||
                (event.place ?? '')
                    .toLocaleLowerCase('fr')
                    .includes(normalizedSearch)

            const matchesFilter =
                selectedFilter === 'all' ||
                getEventCategory(event) === selectedFilter

            return matchesSearch && matchesFilter
        })

        return [...filtered].sort((a, b) => {
            const dateA = a.event_at
                ? new Date(a.event_at).getTime()
                : Number.MAX_SAFE_INTEGER

            const dateB = b.event_at
                ? new Date(b.event_at).getTime()
                : Number.MAX_SAFE_INTEGER

            return sortBy === 'recent' ? dateA - dateB : dateB - dateA
        })
    }, [events, search, selectedFilter, sortBy])

    if (state.status === 'loading' || campaignsLoading) {
        return (
            <div
                role="status"
                aria-label="Chargement des événements"
                aria-busy="true"
                className="space-y-10 py-6"
            >
                <section className="grid gap-8 rounded-[32px] border border-border bg-surface-raised p-6 sm:p-10 lg:grid-cols-[1.4fr_0.8fr]">
                    <div className="space-y-4">
                        <Skeleton className="h-8 w-56 rounded-full" />
                        <Skeleton className="h-12 w-full max-w-xl rounded-xl" />
                        <Skeleton className="h-12 w-4/5 max-w-lg rounded-xl" />
                        <Skeleton className="h-4 w-full max-w-xl rounded-full" />
                        <Skeleton className="h-4 w-3/4 max-w-lg rounded-full" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {[0, 1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className="space-y-3 rounded-2xl border border-border bg-surface p-5"
                            >
                                <Skeleton className="h-4 w-2/3 rounded-full" />
                                <Skeleton className="h-9 w-1/2 rounded-lg" />
                                <Skeleton className="h-3 w-3/4 rounded-full" />
                            </div>
                        ))}
                    </div>
                </section>
                <section className="space-y-5">
                    <Skeleton className="h-8 w-64 rounded-lg" />
                    <Skeleton className="h-14 w-full rounded-2xl" />
                    <div className="flex flex-wrap gap-2">
                        {[0, 1, 2, 3].map((item) => (
                            <Skeleton
                                key={item}
                                className="h-10 w-28 rounded-full"
                            />
                        ))}
                    </div>
                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {[0, 1, 2, 3, 4, 5].map((item) => (
                            <div
                                key={item}
                                className="overflow-hidden rounded-[28px] border border-border bg-surface"
                            >
                                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                                <div className="space-y-4 p-5">
                                    <Skeleton className="h-6 w-2/3 rounded-full" />
                                    <Skeleton className="h-4 w-24 rounded-full" />
                                    <Skeleton className="h-4 w-full rounded-full" />
                                    <Skeleton className="h-4 w-4/5 rounded-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        )
    }

    if (state.status === 'error') {
        return (
            <div className="py-16">
                <ErrorMessage
                    message="Impossible de charger les événements. Réessayez dans un instant."
                    retryLabel="Réessayer"
                    onRetry={state.reload}
                />
            </div>
        )
    }

    if (events.length === 0) {
        return (
            <div className="py-16">
                <EmptyState message="Aucun événement disponible pour le moment." />
            </div>
        )
    }

    const filters: {
        value: EventFilter
        label: string
        count: number
    }[] = [
            { value: 'all', label: 'Tous', count: events.length },
            { value: 'upcoming', label: 'À venir', count: statistics.upcoming },
            { value: 'past', label: 'Terminés', count: statistics.past },
            { value: 'undated', label: 'Dates à confirmer', count: statistics.undated },
        ]

    return (
        <div className="space-y-10">
            {/* Introduction */}
            <section className="relative overflow-hidden rounded-[32px] border border-border bg-surface-raised px-6 py-9 shadow-sm sm:px-10 sm:py-12">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full bg-secondary/10 blur-3xl"
                />

                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-primary/10 blur-3xl"
                />

                <div className="relative grid gap-10 lg:grid-cols-[1.4fr_0.8fr] lg:items-center">
                    <div>
                        <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-soft px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-accent-text">
                            <span className="size-2 rounded-full bg-primary" />
                            Nos événements solidaires
                        </span>

                        <h1 className="mt-6 max-w-2xl font-display text-4xl font-extrabold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                            Ensemble,
                            <span className="block text-accent-text">
                                faisons bouger les choses.
                            </span>
                        </h1>

                        <p className="mt-5 max-w-xl text-base leading-8 text-muted">
                            Retrouvez les événements organisés par MARVEL, participez à nos
                            prochaines actions et découvrez les initiatives déjà réalisées.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-border bg-surface p-5">
                            <p className="text-xs font-medium text-muted">
                                Tous les événements
                            </p>
                            <p className="mt-3 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
                                {events.length}
                            </p>
                            <p className="mt-2 text-xs text-muted">
                                Actions organisées
                            </p>
                        </div>

                        <div className="rounded-2xl border border-border bg-surface p-5">
                            <p className="text-xs font-medium text-muted">
                                Prochainement
                            </p>
                            <p className="mt-3 font-display text-3xl font-extrabold text-accent-text sm:text-4xl">
                                {statistics.upcoming}
                            </p>
                            <p className="mt-2 text-xs text-muted">
                                Rendez-vous à venir
                            </p>
                        </div>

                        <div className="col-span-2 grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-surface p-4">
                                <p className="text-xs text-muted">Événements terminés</p>
                                <p className="mt-2 font-display text-2xl font-bold text-foreground">
                                    {statistics.past}
                                </p>
                            </div>

                            <div className="rounded-2xl bg-surface p-4">
                                <p className="text-xs text-muted">Dates à confirmer</p>
                                <p className="mt-2 font-display text-2xl font-bold text-secondary">
                                    {statistics.undated}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Recherche et filtres */}
            <section aria-label="Recherche et filtres des événements">
                <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                                Tous nos événements
                            </h2>
                            <p className="mt-2 text-sm text-muted">
                                Explorez les actions et trouvez votre prochain rendez-vous.
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <label
                                htmlFor="event-sort"
                                className="shrink-0 text-sm font-medium text-muted"
                            >
                                Trier par
                            </label>

                            <select
                                id="event-sort"
                                value={sortBy}
                                onChange={(event) =>
                                    setSortBy(event.target.value as SortOption)
                                }
                                className="min-h-11 min-w-0 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                            >
                                <option value="recent">Date la plus proche</option>
                                <option value="oldest">Date la plus éloignée</option>
                            </select>
                        </div>
                    </div>

                    <div className="relative">
                        <label htmlFor="event-search" className="sr-only">
                            Rechercher un événement
                        </label>

                        <input
                            id="event-search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Rechercher par titre, description ou lieu..."
                            className="min-h-14 w-full rounded-2xl border border-border bg-surface px-5 text-sm text-foreground outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {filters.map((filter) => {
                            const isSelected = selectedFilter === filter.value

                            return (
                                <button
                                    key={filter.value}
                                    type="button"
                                    onClick={() => setSelectedFilter(filter.value)}
                                    aria-pressed={isSelected}
                                    className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${isSelected
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-surface text-muted hover:border-primary/60 hover:text-foreground'
                                        }`}
                                >
                                    {filter.label}
                                    <span className="ml-2 opacity-70">
                                        {filter.count}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </div>
            </section>

            {/* Résultats */}
            <section>
                <div className="mb-6 flex items-center justify-between gap-3">
                    <p className="text-sm text-muted" aria-live="polite">
                        <span className="font-bold text-foreground">
                            {filteredEvents.length}
                        </span>{' '}
                        événement(s) trouvé(s)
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
                    <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
                        <p className="font-display text-xl font-bold text-foreground">
                            Aucun événement trouvé
                        </p>

                        <p className="mt-2 text-sm text-muted">
                            Essayez de modifier votre recherche ou vos filtres.
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setSearch('')
                                setSelectedFilter('all')
                            }}
                            className="mt-5 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                        >
                            Voir tous les événements
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 2xl:grid-cols-3">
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
    )
}
