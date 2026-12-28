
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'

import {
    fetchPublicCampaign,
    fetchPublicEvent,
} from '@/features/campaigns/api.ts'

import type {
    Campaign,
    PublicEvent,
} from '@/features/campaigns/types.ts'

type PageState = 'loading' | 'success' | 'error'

function EventDetailSkeleton() {
    return (
        <main className="relative min-h-screen w-full overflow-hidden bg-surface">
            <div className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:px-8">
                <div
                    role="status"
                    aria-label="Chargement de l’événement"
                    aria-busy="true"
                    className="space-y-8"
                >
                    <section className="grid min-h-[420px] gap-10 rounded-[32px] bg-deep p-6 sm:p-10 lg:grid-cols-[1fr_260px] lg:items-center lg:px-14">
                        <div className="space-y-6">
                            <Skeleton tone="inverse" className="h-9 w-64 rounded-full" />
                            <Skeleton
                                tone="inverse"
                                className="h-12 w-full max-w-3xl rounded-xl"
                            />
                            <Skeleton
                                tone="inverse"
                                className="h-12 w-4/5 max-w-2xl rounded-xl"
                            />
                            <Skeleton
                                tone="inverse"
                                className="h-4 w-full max-w-2xl rounded-full"
                            />
                            <Skeleton
                                tone="inverse"
                                className="h-4 w-3/4 max-w-xl rounded-full"
                            />
                            <Skeleton tone="inverse" className="h-12 w-48 rounded-full" />
                        </div>
                        <Skeleton
                            tone="inverse"
                            className="hidden size-52 justify-self-center rounded-full lg:block"
                        />
                    </section>
                    <div className="grid items-start gap-7 lg:grid-cols-[1fr_0.85fr]">
                        <section className="space-y-5 rounded-[28px] border border-border bg-surface-raised p-6 sm:p-9">
                            <Skeleton className="h-5 w-48 rounded-full" />
                            <Skeleton className="h-8 w-3/4 rounded-lg" />
                            <Skeleton className="h-4 w-full rounded-full" />
                            <Skeleton className="h-4 w-11/12 rounded-full" />
                            <Skeleton className="h-4 w-4/5 rounded-full" />
                        </section>
                        <section className="space-y-5 rounded-[28px] border border-border bg-surface-raised p-6 sm:p-8">
                            <Skeleton className="h-5 w-52 rounded-full" />
                            <Skeleton className="h-8 w-2/3 rounded-lg" />
                            <Skeleton className="h-20 w-full rounded-2xl" />
                            <Skeleton className="h-20 w-full rounded-2xl" />
                        </section>
                    </div>
                </div>
            </div>
        </main>
    )
}

// Référence temporelle stable, en dehors du rendu React.
const CURRENT_TIME = Date.now()

function formatDate(value: string | null): string {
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

function getEventStatus(event: PublicEvent) {
    if (!event.event_at) {
        return {
            label: 'Date à confirmer',
            style: 'border-secondary/20 bg-secondary/10 text-secondary',
            dot: 'bg-secondary',
        }
    }

    if (new Date(event.event_at).getTime() < CURRENT_TIME) {
        return {
            label: 'Événement terminé',
            style: 'border-border bg-surface-alt text-muted',
            dot: 'bg-muted',
        }
    }

    return {
        label: 'Événement à venir',
        style: 'border-primary/20 bg-primary-soft text-accent-text',
        dot: 'bg-primary',
    }
}

export default function EventDetailPage() {
    const { id_event } = useParams<{ id_event: string }>()

    const [event, setEvent] = useState<PublicEvent | null>(null)
    const [campaign, setCampaign] = useState<Campaign | null>(null)
    const [pageState, setPageState] = useState<PageState>('loading')
    const [retryKey, setRetryKey] = useState(0)
    const [settledEventId, setSettledEventId] = useState<string | null>(null)

    useEffect(() => {
        // L'absence d'identifiant est traitée directement dans le rendu.
        if (!id_event) return

        // TypeScript sait désormais que eventId est une chaîne.
        const eventId: string = id_event

        let active = true

        async function loadEvent() {
            setPageState('loading')
            setSettledEventId(null)
            setEvent(null)
            setCampaign(null)

            try {
                const data = await fetchPublicEvent(eventId)

                if (!active) return

                let campaignData: Campaign | null = null
                try {
                    campaignData = await fetchPublicCampaign(data.id_campaign)
                } catch {
                    // La page événement reste disponible si la campagne est inaccessible.
                }

                if (!active) return

                setEvent(data)
                setCampaign(campaignData)
                setSettledEventId(eventId)
                setPageState('success')
            } catch {
                if (!active) return

                setSettledEventId(eventId)
                setPageState('error')
            }
        }

        void loadEvent()

        return () => {
            active = false
        }
    }, [id_event, retryKey])

    if (
        id_event &&
        (pageState === 'loading' || settledEventId !== id_event)
    ) {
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
                    <div className="mx-auto flex min-h-[65vh] w-full max-w-7xl flex-col items-center justify-center px-5 pt-28 text-center">
                        <span className="flex size-20 items-center justify-center rounded-3xl bg-primary-soft text-4xl text-primary">
                            !
                        </span>

                        <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
                            Événement introuvable
                        </h1>

                        <p className="mt-3 max-w-md leading-relaxed text-muted">
                            Impossible de récupérer les informations de cet événement.
                            Il n'existe peut-être plus ou n'est plus disponible.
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

    const status = getEventStatus(event)

    const isEventNotFinished =
        !event.event_at ||
        new Date(event.event_at).getTime() >= CURRENT_TIME

    return (
        <PublicLayout fullWidth>
            <main className="relative min-h-screen w-full overflow-hidden bg-surface">
                {/* Décoration d'arrière-plan */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-48 top-32 size-[520px] rounded-full bg-secondary/10 blur-[130px]"
                />

                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-48 top-[900px] size-[520px] rounded-full bg-primary/10 blur-[130px]"
                />

                <div className="relative mx-auto w-full max-w-7xl px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:px-8">
                    {/* En-tête de l'événement */}
                    <section className="relative isolate overflow-hidden rounded-[32px] bg-deep shadow-2xl shadow-deep/10">
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(255,107,74,0.35),transparent_38%),radial-gradient(circle_at_85%_80%,rgba(164,120,250,0.38),transparent_42%),linear-gradient(135deg,#2a174e,#141127)]"
                        />

                        <div
                            aria-hidden="true"
                            className="absolute -right-24 -top-32 size-[420px] rounded-full border border-white/10"
                        />

                        <div
                            aria-hidden="true"
                            className="absolute -right-12 -top-20 size-[320px] rounded-full border border-white/10"
                        />

                        <div className="absolute inset-0 bg-gradient-to-r from-[#100b24]/90 via-[#100b24]/65 to-transparent" />

                        <div className="relative grid min-h-[420px] items-center gap-10 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-[1fr_260px] lg:px-14 lg:py-16">
                            <div className="max-w-3xl">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                                        <span className="size-2 rounded-full bg-primary" />
                                        MARVEL · Événement solidaire
                                    </span>

                                    <span
                                        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${status.style}`}
                                    >
                                        <span className={`size-1.5 rounded-full ${status.dot}`} />
                                        {status.label}
                                    </span>
                                </div>

                                <h1 className="mt-8 break-words font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                                    {event.title}
                                </h1>

                                <p className="mt-6 max-w-2xl whitespace-pre-line text-sm leading-8 text-white/75 sm:text-base">
                                    {event.description ||
                                        'Découvrez cette initiative solidaire organisée par MARVEL.'}
                                </p>

                                <div className="mt-9 flex flex-wrap gap-3">
                                    {isEventNotFinished && (
                                        <a
                                            href="/#don"
                                            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-hover"
                                        >
                                            Soutenir cette initiative
                                            <span aria-hidden="true">♡</span>
                                        </a>
                                    )}

                                    <Link
                                        to="/evenements"
                                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                                    >
                                        Tous les événements
                                        <ActionArrow />
                                    </Link>
                                </div>
                            </div>

                            <div className="hidden items-center justify-center lg:flex">
                                <div className="relative flex size-52 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] shadow-2xl backdrop-blur-sm">
                                    <div className="absolute inset-4 rounded-full border border-white/10" />
                                    <div className="flex size-32 items-center justify-center rounded-[36px] border border-white/20 bg-white/10 text-7xl text-white shadow-xl">
                                        <span aria-hidden="true">✦</span>
                                    </div>
                                    <span className="absolute -right-2 top-8 size-5 rounded-full bg-primary shadow-lg shadow-primary/40" />
                                    <span className="absolute -bottom-1 left-8 size-3 rounded-full bg-secondary" />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Campagne associée */}
                    {campaign && (
                        <section className="mt-7">
                            <div className="relative overflow-hidden rounded-[24px] border border-primary/20 bg-primary-soft p-6 sm:p-7">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-10 -top-20 size-52 rounded-full bg-primary/10 blur-3xl"
                                />

                                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-start gap-4">
                                        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-2xl text-primary shadow-sm">
                                            ♡
                                        </div>

                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-text">
                                                Une initiative portée par
                                            </p>
                                            <h2 className="mt-2 font-display text-xl font-bold text-foreground sm:text-2xl">
                                                {campaign.title}
                                            </h2>
                                            <p className="mt-1 text-sm text-muted">
                                                Cet événement est organisé dans le cadre de cette campagne.
                                            </p>
                                        </div>
                                    </div>

                                    <Link
                                        to="/campagnes"
                                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-primary/20 bg-surface px-5 text-sm font-bold text-accent-text transition hover:border-primary sm:self-center"
                                    >
                                        Découvrir les campagnes
                                        <ActionArrow />
                                    </Link>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Contenu principal */}
                    <section className="mt-10 grid items-start gap-7 lg:grid-cols-[1fr_0.85fr]">
                        {/* Présentation */}
                        <div className="rounded-[28px] border border-border bg-surface-raised p-6 shadow-sm sm:p-9">
                            <div className="flex items-center gap-3">
                                <span className="h-8 w-1 rounded-full bg-primary" />
                                <p className="text-xs font-bold uppercase tracking-[0.17em] text-accent-text">
                                    À propos de l'événement
                                </p>
                            </div>

                            <h2 className="mt-6 font-display text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                                Chaque action compte.
                            </h2>

                            <p className="mt-5 whitespace-pre-line text-sm leading-8 text-muted sm:text-base">
                                {event.description ||
                                    'Les détails de cet événement seront communiqués prochainement.'}
                            </p>

                            <div className="mt-8 rounded-2xl bg-surface p-5">
                                <p className="font-display text-lg font-bold text-foreground">
                                    Ensemble, faisons la différence.
                                </p>
                                <p className="mt-2 text-sm leading-7 text-muted">
                                    Votre participation et votre soutien contribuent à faire
                                    avancer les initiatives solidaires de MARVEL.
                                </p>
                            </div>
                        </div>

                        {/* Informations pratiques */}
                        <div className="rounded-[28px] border border-border bg-surface-raised p-6 shadow-sm sm:p-8">
                            <div className="flex items-center gap-3">
                                <span className="h-8 w-1 rounded-full bg-secondary" />
                                <p className="text-xs font-bold uppercase tracking-[0.17em] text-accent-text">
                                    Informations pratiques
                                </p>
                            </div>

                            <h2 className="mt-6 font-display text-2xl font-bold text-foreground sm:text-3xl">
                                Le rendez-vous
                            </h2>

                            <div className="mt-7 space-y-4">
                                <div className="flex gap-4 rounded-2xl border border-border bg-surface p-4">
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-2xl text-primary">
                                        ◷
                                    </span>

                                    <div className="min-w-0">
                                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                                            Date et heure
                                        </p>
                                        <p className="mt-2 text-sm font-semibold leading-6 text-foreground">
                                            {formatDate(event.event_at)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-4 rounded-2xl border border-border bg-surface p-4">
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary/10 text-2xl text-secondary">
                                        ⌖
                                    </span>

                                    <div className="min-w-0">
                                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                                            Lieu
                                        </p>
                                        <p className="mt-2 break-words text-sm font-semibold leading-6 text-foreground">
                                            {event.place || 'Lieu à préciser'}
                                        </p>
                                    </div>
                                </div>

                                {event.expected_donation_types && (
                                    <div className="flex gap-4 rounded-2xl border border-border bg-surface p-4">
                                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-2xl text-primary">
                                            ♡
                                        </span>

                                        <div className="min-w-0">
                                            <p className="text-xs font-bold uppercase tracking-wider text-muted">
                                                Besoins et dons attendus
                                            </p>
                                            <p className="mt-2 break-words text-sm font-semibold leading-6 text-foreground">
                                                {event.expected_donation_types}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {event.goal !== null && (
                                    <div className="flex gap-4 rounded-2xl border border-border bg-surface p-4">
                                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary/10 text-2xl text-secondary">
                                            ◈
                                        </span>

                                        <div className="min-w-0">
                                            <p className="text-xs font-bold uppercase tracking-wider text-muted">
                                                Objectif de collecte
                                            </p>
                                            <p className="mt-2 text-sm font-semibold leading-6 text-foreground">
                                                {new Intl.NumberFormat('fr-DZ').format(
                                                    Number(event.goal) || 0,
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Appel à l'action final */}
                    <section className="relative mt-10 overflow-hidden rounded-[28px] bg-deep px-6 py-9 shadow-xl sm:px-10 sm:py-11">
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-[radial-gradient(circle_at_90%_10%,rgba(164,120,250,0.28),transparent_35%),radial-gradient(circle_at_10%_100%,rgba(255,107,74,0.22),transparent_40%)]"
                        />

                        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
                            <div className="max-w-2xl">
                                <p className="text-xs font-bold uppercase tracking-[0.17em] text-white/60">
                                    La solidarité continue
                                </p>

                                <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                                    D'autres actions vous attendent.
                                </h2>

                                <p className="mt-3 text-sm leading-7 text-white/65">
                                    Découvrez les autres événements et initiatives organisés
                                    par MARVEL.
                                </p>
                            </div>

                            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                                {isEventNotFinished && (
                                    <a
                                        href="/#don"
                                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-secondary px-7 text-sm font-bold text-secondary-foreground transition hover:-translate-y-0.5 hover:opacity-90"
                                    >
                                        Faire un don
                                        <span aria-hidden="true">♡</span>
                                    </a>
                                )}

                                <Link
                                    to="/evenements"
                                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground transition hover:-translate-y-0.5 hover:bg-primary-hover"
                                >
                                    Tous les événements
                                    <ActionArrow />
                                </Link>
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </PublicLayout>
    )
}
