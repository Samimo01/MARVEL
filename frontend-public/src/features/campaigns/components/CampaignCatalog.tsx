import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import EmptyState from '@/components/feedback/EmptyState.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import ActionArrow from '@/components/icons/ActionArrow.tsx'
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns.ts'
import CampaignCatalogCard from '@/features/campaigns/components/CampaignCatalogCard.tsx'
import './campaign-hero.css'

import type { Campaign } from '@/features/campaigns/types.ts'

type SortOption = 'recent' | 'progress' | 'goal'

const EMPTY_CAMPAIGNS: Campaign[] = []

function CampaignHero({
    campaigns,
    statsReady,
}: {
    campaigns: Campaign[]
    statsReady: boolean
}) {
    const totalCollected = campaigns.reduce(
        (total, campaign) => total + (Number(campaign.collected_amount) || 0),
        0,
    )
    const totalGoal = campaigns.reduce(
        (total, campaign) => total + (Number(campaign.goal) || 0),
        0,
    )
    const compactAmount = (value: number) =>
        new Intl.NumberFormat('fr-DZ', {
            notation: 'compact',
            maximumFractionDigits: 1,
        }).format(value)

    return (
        <section className="campaign-hero relative isolate flex min-h-[540px] items-center overflow-hidden rounded-b-[32px] bg-[#171322] text-white sm:min-h-[500px]">
            <img
                src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=2000&q=80"
                alt=""
                aria-hidden="true"
                fetchPriority="high"
                className="campaign-hero__image absolute inset-0 -z-20 h-full w-full object-cover object-center"
            />
            <div
                aria-hidden="true"
                className="campaign-hero__overlay absolute inset-0 -z-10"
            />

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
                        <span aria-current="page" className="campaign-hero__breadcrumb-current text-white">
                            Campagnes
                        </span>
                    </nav>

                    <h1 className="max-w-[760px] font-display text-[clamp(2.8rem,6vw,4.4rem)] leading-[1.02] font-extrabold tracking-[-.035em]">
                        Des campagnes près de{' '}
                        <span className="campaign-hero__highlight text-champagne underline decoration-primary decoration-4 underline-offset-4">
                            chez vous.
                        </span>
                    </h1>

                    <p className="campaign-hero__description mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                        Choisissez une cause, suivez sa jauge, donnez à votre rythme.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                        <a
                            href="#campaign-results"
                            className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-[0_10px_26px_rgba(255,107,74,.26)] transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-[0_14px_32px_rgba(255,107,74,.36)]"
                        >
                            Voir les campagnes
                            <ActionArrow />
                        </a>

                        <Link
                            to="/demande-aide"
                            className="campaign-hero__secondary-action inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/50 bg-white/10 px-6 font-bold text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
                        >
                            Demander une aide
                        </Link>
                    </div>

                    <p className="campaign-hero__footnote mt-6 text-xs leading-relaxed text-white/65">
                        MARVEL — Mouvement Associatif pour la Redistribution des Valeurs
                        et l’Entraide Locale
                    </p>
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
                            <dt className="campaign-hero__stats-label text-sm text-white/90">En cours</dt>
                            <dd className="campaign-hero__stats-value font-display text-2xl font-extrabold text-champagne">
                                {statsReady ? campaigns.length : '—'}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-3">
                            <dt className="campaign-hero__stats-label text-sm text-white/90">Dons collectés</dt>
                            <dd className="campaign-hero__stats-value font-display text-xl font-extrabold text-champagne">
                                {statsReady ? compactAmount(totalCollected) : '—'}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-3">
                            <dt className="campaign-hero__stats-label text-sm text-white/90">Objectif total</dt>
                            <dd className="campaign-hero__stats-value font-display text-xl font-extrabold text-champagne">
                                {statsReady ? compactAmount(totalGoal) : '—'}
                            </dd>
                        </div>
                    </dl>
                    <p className="campaign-hero__stats-note mt-4 text-[11px] text-white/55">
                        Données des campagnes en cours
                    </p>
                </aside>
            </div>
        </section>
    )
}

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

    const campaigns = state.status === 'success' ? state.data : EMPTY_CAMPAIGNS

    const categories = useMemo(() => {
        return [
            'Toutes',
            ...new Set(campaigns.flatMap((campaign) => campaign.categories ?? [])),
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
                return (Number(b.goal) || 0) - (Number(a.goal) || 0)
            }

            return (
                new Date(b.start_at ?? 0).getTime() - new Date(a.start_at ?? 0).getTime()
            )
        })
    }, [campaigns, search, selectedCategory, sortBy])

    if (state.status === 'loading') {
        return (
            <>
                <CampaignHero campaigns={campaigns} statsReady={false} />
                <div
                    id="campaign-results"
                    role="status"
                    aria-label="Chargement des campagnes"
                    aria-busy="true"
                    className="mx-auto w-full max-w-[1400px] scroll-mt-24 space-y-5 px-5 py-10 sm:px-8 lg:px-10"
                >
                    <Skeleton className="h-8 w-64 rounded-lg" />
                    <Skeleton className="h-14 w-full rounded-2xl" />
                    <div className="flex flex-wrap gap-2">
                        {[0, 1, 2, 3].map((item) => (
                            <Skeleton key={item} className="h-10 w-28 rounded-full" />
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
                </div>
            </>
        )
    }

    if (state.status === 'error') {
        return (
            <>
                <CampaignHero campaigns={campaigns} statsReady={false} />
                <div
                    id="campaign-results"
                    className="mx-auto w-full max-w-[1400px] scroll-mt-24 px-5 py-16 sm:px-8 lg:px-10"
                >
                    <ErrorMessage
                        message="Impossible de charger les campagnes. Réessayez dans un instant."
                        retryLabel="Réessayer"
                        onRetry={state.reload}
                    />
                </div>
            </>
        )
    }

    if (campaigns.length === 0) {
        return (
            <>
                <CampaignHero campaigns={campaigns} statsReady />
                <div
                    id="campaign-results"
                    className="mx-auto w-full max-w-[1400px] scroll-mt-24 px-5 py-16 sm:px-8 lg:px-10"
                >
                    <EmptyState message="Aucune campagne en cours pour le moment." />
                </div>
            </>
        )
    }

    return (
        <>
            <CampaignHero campaigns={campaigns} statsReady />
            <div
                id="campaign-results"
                className="mx-auto w-full max-w-[1400px] scroll-mt-24 space-y-10 px-5 py-10 sm:px-8 sm:py-14 lg:px-10"
            >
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

                                <span className="relative inline-flex">
                                    <select
                                        id="campaign-sort"
                                        value={sortBy}
                                        onChange={(event) =>
                                            setSortBy(event.target.value as SortOption)
                                        }
                                        className={`min-h-11 min-w-0 appearance-none rounded-xl border border-border bg-surface py-2 pl-4 pr-10 text-sm font-semibold text-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                                            sortBy === 'goal' ? 'w-52' : 'w-40'
                                        }`}
                                    >
                                        <option value="recent">Plus récentes</option>
                                        <option value="progress">Progression</option>
                                        <option value="goal">Objectif le plus élevé</option>
                                    </select>
                                    <svg
                                        aria-hidden="true"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
                                    >
                                        <path d="m7 10 5 5 5-5" />
                                    </svg>
                                </span>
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
                                className="min-h-14 w-full rounded-2xl border border-border bg-surface px-5 pl-12 text-sm text-foreground transition outline-none placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                            />

                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-lg text-muted"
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
                                        className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                                            isSelected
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
        </>
    )
}
