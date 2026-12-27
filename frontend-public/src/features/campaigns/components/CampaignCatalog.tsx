import { useMemo, useState } from 'react'

import EmptyState from '@/components/feedback/EmptyState.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns.ts'
import CampaignCatalogCard from '@/features/campaigns/components/CampaignCatalogCard.tsx'

import type { Campaign } from '@/features/campaigns/types.ts'

type SortOption = 'recent' | 'progress' | 'goal'

const EMPTY_CAMPAIGNS: Campaign[] = []

function formatCategory(value: string): string {
    const categories: Record<string, string> = {
        Food_aid: 'Aide alimentaire',
        Urgence: 'Urgence',
        Clothing_cover: 'Vêtements et couvertures',
    }

    return categories[value] ?? value.replaceAll('_', ' ')
}

export default function CampaignCatalog() {
    const state = useCampaigns()

    const [search, setSearch] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('Toutes')
    const [sortBy, setSortBy] = useState<SortOption>('recent')

    const campaigns =
        state.status === 'success' ? state.data : EMPTY_CAMPAIGNS

    const categories = useMemo(() => {
        return [
            'Toutes',
            ...new Set(
                campaigns.flatMap((campaign) => campaign.categories ?? []),
            ),
        ]
    }, [campaigns])

    const filteredCampaigns = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase('fr')

        const filtered = campaigns.filter((campaign) => {
            const matchesSearch =
                !normalizedSearch ||
                campaign.title.toLocaleLowerCase('fr').includes(normalizedSearch) ||
                (campaign.description ?? '')
                    .toLocaleLowerCase('fr')
                    .includes(normalizedSearch)

            const matchesCategory =
                selectedCategory === 'Toutes' ||
                campaign.categories?.includes(selectedCategory)

            return matchesSearch && matchesCategory
        })

        return [...filtered].sort((a, b) => {
            if (sortBy === 'progress') {
                return b.progress_percent - a.progress_percent
            }

            if (sortBy === 'goal') {
                return (
                    (Number(b.goal) || 0) -
                    (Number(a.goal) || 0)
                )
            }

            return (
                new Date(b.start_at ?? 0).getTime() -
                new Date(a.start_at ?? 0).getTime()
            )
        })
    }, [campaigns, search, selectedCategory, sortBy])

    if (state.status === 'loading') {
        return (
            <div
                role="status"
                aria-label="Chargement des campagnes"
                aria-busy="true"
                className="space-y-10 py-6"
            >
                <section className="grid gap-8 rounded-[32px] border border-border bg-surface-raised p-6 sm:p-10 lg:grid-cols-[1.4fr_0.8fr]">
                    <div className="space-y-4">
                        <Skeleton className="h-8 w-52 rounded-full" />
                        <Skeleton className="h-12 w-full max-w-xl rounded-xl" />
                        <Skeleton className="h-12 w-4/5 max-w-lg rounded-xl" />
                        <Skeleton className="h-4 w-full max-w-xl rounded-full" />
                        <Skeleton className="h-4 w-3/4 max-w-lg rounded-full" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {[0, 1].map((item) => (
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
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {[0, 1, 2, 3, 4, 5].map((item) => (
                            <div
                                key={item}
                                className="overflow-hidden rounded-[28px] border border-border bg-surface"
                            >
                                <Skeleton className="h-48 w-full rounded-none" />
                                <div className="space-y-4 p-5">
                                    <Skeleton className="h-5 w-2/3 rounded-full" />
                                    <Skeleton className="h-4 w-full rounded-full" />
                                    <Skeleton className="h-4 w-4/5 rounded-full" />
                                    <Skeleton className="h-2 w-full rounded-full" />
                                    <Skeleton className="h-10 w-36 rounded-full" />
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
                    message="Impossible de charger les campagnes. Réessayez dans un instant."
                    retryLabel="Réessayer"
                    onRetry={state.reload}
                />
            </div>
        )
    }

    if (campaigns.length === 0) {
        return (
            <div className="py-16">
                <EmptyState message="Aucune campagne en cours pour le moment." />
            </div>
        )
    }

    const totalCollected = campaigns.reduce(
        (total, campaign) =>
            total + (Number(campaign.collected_amount) || 0),
        0,
    )

    return (
        <div className="space-y-10">
            {/* Introduction et statistiques */}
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
                            Nos campagnes solidaires
                        </span>

                        <h1 className="mt-6 max-w-2xl font-display text-4xl font-extrabold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                            Chaque geste
                            <span className="block text-accent-text">
                                compte vraiment.
                            </span>
                        </h1>

                        <p className="mt-5 max-w-xl text-base leading-8 text-muted">
                            Découvrez les campagnes de MARVEL et contribuez aux actions
                            solidaires qui améliorent concrètement la vie de ceux qui en
                            ont besoin.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-border bg-surface p-5">
                            <p className="text-xs font-medium text-muted">
                                Campagnes actives
                            </p>

                            <p className="mt-3 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
                                {campaigns.length}
                            </p>

                            <p className="mt-2 text-xs text-muted">
                                Causes à soutenir
                            </p>
                        </div>

                        <div className="rounded-2xl border border-border bg-surface p-5">
                            <p className="text-xs font-medium text-muted">
                                Total collecté
                            </p>

                            <p className="mt-3 break-words font-display text-2xl font-extrabold text-accent-text sm:text-3xl">
                                {new Intl.NumberFormat('fr-DZ', {
                                    notation: 'compact',
                                    maximumFractionDigits: 1,
                                }).format(totalCollected)}
                            </p>

                            <p className="mt-2 text-xs text-muted">
                                Toutes les campagnes
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Recherche et filtres */}
            <section aria-label="Recherche et filtres des campagnes">
                <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                                Toutes les campagnes
                            </h2>

                            <p className="mt-2 text-sm text-muted">
                                Trouvez une cause qui vous tient à cœur.
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <label
                                htmlFor="campaign-sort"
                                className="shrink-0 text-sm font-medium text-muted"
                            >
                                Trier par
                            </label>

                            <select
                                id="campaign-sort"
                                value={sortBy}
                                onChange={(event) =>
                                    setSortBy(event.target.value as SortOption)
                                }
                                className="min-h-11 min-w-0 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                            >
                                <option value="recent">Plus récentes</option>
                                <option value="progress">Progression</option>
                                <option value="goal">Objectif le plus élevé</option>
                            </select>
                        </div>
                    </div>

                    <div className="relative">
                        <label htmlFor="campaign-search" className="sr-only">
                            Rechercher une campagne
                        </label>

                        <input
                            id="campaign-search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Rechercher une campagne..."
                            className="min-h-14 w-full rounded-2xl border border-border bg-surface px-5 pl-12 text-sm text-foreground outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />

                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-lg text-muted"
                        >
                            ⌕
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {categories.map((category) => {
                            const isSelected = selectedCategory === category

                            return (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() => setSelectedCategory(category)}
                                    aria-pressed={isSelected}
                                    className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${isSelected
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-surface text-muted hover:border-primary/60 hover:text-foreground'
                                        }`}
                                >
                                    {category === 'Toutes'
                                        ? category
                                        : formatCategory(category)}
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
                            {filteredCampaigns.length}
                        </span>{' '}
                        campagne(s) trouvée(s)
                    </p>

                    {(search || selectedCategory !== 'Toutes') && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('')
                                setSelectedCategory('Toutes')
                            }}
                            className="text-sm font-semibold text-accent-text transition hover:underline"
                        >
                            Réinitialiser les filtres
                        </button>
                    )}
                </div>

                {filteredCampaigns.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
                        <p className="font-display text-xl font-bold text-foreground">
                            Aucune campagne trouvée
                        </p>

                        <p className="mt-2 text-sm text-muted">
                            Essayez de modifier votre recherche ou vos filtres.
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setSearch('')
                                setSelectedCategory('Toutes')
                            }}
                            className="mt-5 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                        >
                            Voir toutes les campagnes
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 2xl:grid-cols-3">
                        {filteredCampaigns.map((campaign) => (
                            <CampaignCatalogCard
                                key={campaign.id_campaign}
                                campaign={campaign}
                            />
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
