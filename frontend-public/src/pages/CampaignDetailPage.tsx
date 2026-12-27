
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import {
  fetchPublicCampaign,
  fetchCampaignEvents,
} from '@/features/campaigns/api.ts'
import { formatAmount } from '@/lib/format.ts'
import type {
  Campaign,
  PublicEvent,
} from '@/features/campaigns/types.ts'

type PageState = 'loading' | 'success' | 'error'

function CampaignDetailSkeleton() {
  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:px-8">
        <div
          role="status"
          aria-label="Chargement de la campagne"
          aria-busy="true"
          className="space-y-8"
        >
          <section className="grid min-h-[360px] gap-8 rounded-[32px] bg-deep p-6 sm:p-10 lg:grid-cols-[1fr_280px] lg:items-center">
            <div className="space-y-5">
              <Skeleton tone="inverse" className="h-8 w-40 rounded-full" />
              <Skeleton
                tone="inverse"
                className="h-12 w-full max-w-2xl rounded-xl"
              />
              <Skeleton
                tone="inverse"
                className="h-12 w-4/5 max-w-xl rounded-xl"
              />
              <Skeleton
                tone="inverse"
                className="h-4 w-full max-w-2xl rounded-full"
              />
              <Skeleton
                tone="inverse"
                className="h-4 w-3/4 max-w-xl rounded-full"
              />
              <Skeleton tone="inverse" className="h-12 w-44 rounded-full" />
            </div>
            <Skeleton
              tone="inverse"
              className="hidden aspect-square w-full rounded-[28px] lg:block"
            />
          </section>
          <div className="grid gap-7 lg:grid-cols-[1fr_0.8fr]">
            <section className="space-y-5 rounded-[28px] border border-border bg-surface-raised p-6 sm:p-9">
              <Skeleton className="h-5 w-40 rounded-full" />
              <Skeleton className="h-8 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-11/12 rounded-full" />
              <Skeleton className="h-4 w-4/5 rounded-full" />
            </section>
            <section className="space-y-5 rounded-[28px] border border-border bg-surface-raised p-6 sm:p-9">
              <Skeleton className="h-5 w-36 rounded-full" />
              <Skeleton className="h-32 w-full rounded-2xl" />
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
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-surface-raised transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${isPast
        ? 'border-border hover:border-muted/40'
        : 'border-border hover:border-primary/40 hover:shadow-primary/5'
        }`}
    >
      <div
        className={`h-1 w-full ${isPast
          ? 'bg-track'
          : 'bg-gradient-to-r from-primary via-secondary to-secondary'
          }`}
      />

      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div
            className={`flex min-h-[82px] min-w-[76px] flex-col items-center justify-center rounded-2xl ${isPast
              ? 'bg-surface-alt text-muted'
              : 'bg-primary-soft text-accent-text'
              }`}
          >
            {dateParts ? (
              <>
                <span className="font-display text-3xl font-bold leading-none">
                  {dateParts.day}
                </span>
                <span className="mt-1 text-xs font-bold uppercase tracking-wider">
                  {dateParts.month}
                </span>
                <span className="mt-0.5 text-[10px] opacity-70">
                  {dateParts.year}
                </span>
              </>
            ) : (
              <>
                <span className="text-2xl">?</span>
                <span className="mt-1 text-[10px] font-bold uppercase">
                  Date
                </span>
              </>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${isPast
              ? 'bg-surface-alt text-muted'
              : event.event_at
                ? 'bg-primary-soft text-accent-text'
                : 'bg-secondary/10 text-secondary'
              }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${isPast
                ? 'bg-muted'
                : event.event_at
                  ? 'bg-primary'
                  : 'bg-secondary'
                }`}
            />
            {event.event_at
              ? isPast
                ? 'Terminé'
                : 'À venir'
              : 'À confirmer'}
          </span>
        </div>

        <div className="mt-6">
          <h3 className="font-display text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-secondary">
            {event.title}
          </h3>

          {event.description ? (
            <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted">
              {event.description}
            </p>
          ) : (
            <p className="mt-3 text-sm italic text-muted">
              Aucun détail supplémentaire disponible.
            </p>
          )}
        </div>

        <div className="mt-6 space-y-3 border-t border-border pt-5">
          {event.event_at && (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-secondary">
                <span aria-hidden="true">◷</span>
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  Date et heure
                </p>
                <p className="mt-0.5 text-sm font-medium text-foreground">
                  {formatDate(event.event_at, true)}
                </p>
              </div>
            </div>
          )}

          {event.place && (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-secondary">
                <span aria-hidden="true">⌖</span>
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  Lieu
                </p>
                <p className="mt-0.5 break-words text-sm font-medium text-foreground">
                  {event.place}
                </p>
              </div>
            </div>
          )}

          {event.expected_donation_types && (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-secondary">
                <span aria-hidden="true">♡</span>
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  Besoins
                </p>
                <p className="mt-0.5 break-words text-sm font-medium text-foreground">
                  {event.expected_donation_types}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {event.goal !== null && (
        <div className="mt-auto border-t border-border bg-surface px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted">
              Objectif de collecte
            </span>
            <span className="text-sm font-bold text-foreground">
              {formatAmount(Number(event.goal) || 0)}
            </span>
          </div>
        </div>
      )}
    </article>
  )
}

function EventSection({
  title,
  description,
  events,
  variant,
}: {
  title: string
  description: string
  events: PublicEvent[]
  variant: 'upcoming' | 'past' | 'undated'
}) {
  if (events.length === 0) return null

  const styles = {
    upcoming: {
      dot: 'bg-primary',
      badge: 'bg-primary-soft text-accent-text',
      number: 'text-primary',
    },
    past: {
      dot: 'bg-muted',
      badge: 'bg-surface-alt text-muted',
      number: 'text-muted',
    },
    undated: {
      dot: 'bg-secondary',
      badge: 'bg-secondary/10 text-secondary',
      number: 'text-secondary',
    },
  }

  const style = styles[variant]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <span
            className={`mt-2 h-3 w-3 shrink-0 rounded-full ${style.dot}`}
          />

          <div>
            <h3 className="font-display text-2xl font-bold text-foreground">
              {title}
            </h3>
            <p className="mt-1 text-sm leading-6 text-muted">
              {description}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-4 py-2 text-xs font-bold ${style.badge}`}
        >
          {events.length} {events.length > 1 ? 'événements' : 'événement'}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id_event} event={event} />
        ))}
      </div>
    </div>
  )
}

export default function CampaignDetailPage() {
  const { id_campaign } = useParams<{ id_campaign: string }>()

  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [events, setEvents] = useState<PublicEvent[]>([])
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

      try {
        const [campaignData, eventData] = await Promise.all([
          fetchPublicCampaign(campaignId),
          fetchCampaignEvents(campaignId),
        ])

        if (!active) return

        setCampaign(campaignData)
        setEvents(eventData)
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
        <main className="min-h-screen w-full bg-surface">
          <div className="mx-auto flex min-h-[65vh] w-full max-w-7xl flex-col items-center justify-center px-5 pt-28 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-soft text-4xl text-primary">
              !
            </span>

            <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
              Campagne introuvable
            </h1>

            <p className="mt-3 max-w-md leading-relaxed text-muted">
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

  return (
    <PublicLayout fullWidth>
      <main className="relative min-h-screen w-full overflow-hidden bg-surface">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 top-40 h-96 w-96 rounded-full bg-secondary/10 blur-[120px]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-[850px] h-96 w-96 rounded-full bg-primary/10 blur-[120px]"
        />

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-28 sm:px-6 sm:pt-32 lg:px-8">
          {/* Hero */}
          <section className="relative isolate grid min-h-[390px] overflow-hidden rounded-[28px] bg-deep shadow-xl shadow-deep/10 lg:min-h-[440px] lg:grid-cols-[1.15fr_0.85fr]">
            {campaign.image_url ? (
              <img
                src={campaign.image_url}
                alt={campaign.title}
                className="absolute inset-0 z-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_80%_20%,rgba(164,120,250,0.45),transparent_35%),linear-gradient(135deg,#2a174e,#141127_70%)]">
                <div className="absolute -right-10 top-10 h-64 w-64 rounded-full border border-white/10 lg:right-[10%]" />
                <div className="absolute -right-24 top-0 h-96 w-96 rounded-full border border-white/10 lg:right-[5%]" />
                <div className="absolute bottom-0 right-[20%] h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
              </div>
            )}

            <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#100b24] via-[#100b24]/90 to-[#100b24]/45" />
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#100b24]/70 via-transparent to-transparent" />

            <div className="relative z-20 flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-12 lg:py-14">
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  {getCampaignStatus(campaign.status)}
                </span>

                {campaign.categories?.map((category) => (
                  <span
                    key={category}
                    className="rounded-full border border-white/20 bg-black/20 px-3.5 py-2 text-xs font-medium text-white/90 backdrop-blur-md"
                  >
                    {formatCategory(category)}
                  </span>
                ))}
              </div>

              <h1 className="max-w-3xl break-words font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
                {campaign.title}
              </h1>

              {campaign.description && (
                <p className="mt-6 max-w-2xl whitespace-pre-line text-sm leading-7 text-white/75 sm:text-base">
                  {campaign.description}
                </p>
              )}

              <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4 text-sm text-white/75">
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/45">
                    Date de début
                  </p>
                  <p className="mt-1 font-semibold text-white">
                    {formatDate(campaign.start_at)}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider text-white/45">
                    Date de fin
                  </p>
                  <p className="mt-1 font-semibold text-white">
                    {formatDate(campaign.finish_at)}
                  </p>
                </div>
              </div>

              <div className="mt-9">
                <Link
                  to="/#don"
                  className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition duration-300 hover:-translate-y-1 hover:bg-primary-hover hover:shadow-xl"
                >
                  <span aria-hidden="true" className="text-lg">
                    ♡
                  </span>
                  Faire un don pour cette campagne
                  <ActionArrow />
                </Link>
              </div>
            </div>

            <div className="relative z-20 hidden items-center justify-center p-8 lg:flex">
              {campaign.image_url ? (
                <div className="relative h-[280px] w-full max-w-[400px] overflow-hidden rounded-3xl border border-white/20 shadow-2xl">
                  <img
                    src={campaign.image_url}
                    alt={campaign.title}
                    className="h-full w-full object-cover"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#100b24]/70 to-transparent" />

                  <div className="absolute bottom-6 left-6 right-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
                      Campagne solidaire
                    </p>

                    <p className="mt-2 font-display text-2xl font-bold text-white">
                      Ensemble, faisons la différence.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative flex h-[280px] w-full max-w-[400px] items-center justify-center">
                  <div className="absolute h-64 w-64 rounded-full border border-white/10" />
                  <div className="absolute h-48 w-48 rounded-full border border-white/15" />
                  <div className="absolute h-32 w-32 rounded-full bg-primary/20 blur-2xl" />

                  <div className="relative flex h-28 w-28 items-center justify-center rounded-[32px] border border-white/20 bg-white/10 text-5xl text-white shadow-2xl backdrop-blur-xl">
                    ♡
                  </div>

                  <span className="absolute right-4 top-8 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white/80 backdrop-blur-md">
                    Solidarité
                  </span>

                  <span className="absolute bottom-8 left-0 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white/80 backdrop-blur-md">
                    Engagement collectif
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Résumé et progression */}
          <section className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-2xl text-primary">
                  ♡
                </span>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-text">
                    Ensemble, agissons
                  </p>

                  <h2 className="mt-1 font-display text-xl font-bold text-foreground sm:text-2xl">
                    À propos de cette campagne
                  </h2>
                </div>
              </div>

              <p className="mt-6 text-sm leading-7 text-muted">
                {campaign.description ||
                  'Les détails de cette campagne seront communiqués prochainement.'}
              </p>

              <div className="mt-auto grid grid-cols-2 gap-4 pt-8">
                <div className="rounded-2xl bg-surface p-5">
                  <p className="text-xs text-muted">Déjà collecté</p>

                  <p className="mt-2 break-words font-display text-xl font-bold text-foreground sm:text-2xl">
                    {formatAmount(collected)}
                  </p>
                </div>

                <div className="rounded-2xl bg-surface p-5">
                  <p className="text-xs text-muted">Objectif visé</p>

                  <p className="mt-2 break-words font-display text-xl font-bold text-foreground sm:text-2xl">
                    {goal > 0 ? formatAmount(goal) : 'Non défini'}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-deep p-6 text-white shadow-xl shadow-deep/10 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-secondary/25 blur-3xl"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl"
              />

              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white/70">
                    Progression de la collecte
                  </p>

                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white/90">
                    {progress >= 100 ? 'Objectif atteint' : 'En progression'}
                  </span>
                </div>

                <div className="mt-10 flex flex-wrap items-end justify-between gap-5">
                  <div>
                    <p className="font-display text-6xl font-bold tracking-tight sm:text-7xl">
                      {progress.toFixed(0)}
                      <span className="text-primary">%</span>
                    </p>

                    <p className="mt-2 text-sm text-white/55">
                      de l'objectif atteint
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-white/55">Montant collecté</p>

                    <p className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                      {formatAmount(collected)}
                    </p>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={`Progression de ${campaign.title}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                  className="mt-9 h-3 overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-1000"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/55">
                  <span>0</span>

                  <span>
                    {goal > 0
                      ? `Objectif : ${formatAmount(goal)}`
                      : 'Objectif non défini'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Événements */}
          <section className="mt-20 sm:mt-24">
            <div className="mb-10 overflow-hidden rounded-[28px] border border-border bg-surface-raised p-6 sm:p-8 lg:p-10">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-text">
                    Au cœur de l'action
                  </p>

                  <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                    La vie de la campagne
                  </h2>

                  <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
                    Découvrez les actions organisées autour de cette campagne,
                    les prochains rendez-vous et les événements déjà réalisés.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-4 rounded-2xl bg-surface px-5 py-4">
                  <span className="font-display text-4xl font-bold text-secondary">
                    {events.length.toString().padStart(2, '0')}
                  </span>

                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {events.length > 1 ? 'Événements' : 'Événement'}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Associé{events.length > 1 ? 's' : ''} à la campagne
                    </p>
                  </div>
                </div>
              </div>

              {events.length > 0 && (
                <div className="mt-8 grid grid-cols-3 gap-3 border-t border-border pt-6">
                  <div>
                    <p className="font-display text-2xl font-bold text-primary">
                      {upcomingEvents.length}
                    </p>
                    <p className="mt-1 text-xs text-muted">À venir</p>
                  </div>

                  <div>
                    <p className="font-display text-2xl font-bold text-muted">
                      {pastEvents.length}
                    </p>
                    <p className="mt-1 text-xs text-muted">Terminés</p>
                  </div>

                  <div>
                    <p className="font-display text-2xl font-bold text-secondary">
                      {undatedEvents.length}
                    </p>
                    <p className="mt-1 text-xs text-muted">À confirmer</p>
                  </div>
                </div>
              )}
            </div>

            {events.length === 0 ? (
              <div className="rounded-[28px] border border-dashed border-border bg-surface-raised px-6 py-16 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary/10 text-3xl text-secondary">
                  ◷
                </span>

                <h3 className="mt-5 font-display text-xl font-bold text-foreground">
                  Pas encore d'événement
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">
                  Aucun événement n'est actuellement associé à cette
                  campagne. Revenez bientôt pour découvrir les prochaines
                  actions.
                </p>
              </div>
            ) : (
              <div className="space-y-12">
                <EventSection
                  title="Prochains événements"
                  description="Les prochaines actions et les rendez-vous à ne pas manquer."
                  events={upcomingEvents}
                  variant="upcoming"
                />

                <EventSection
                  title="Événements passés"
                  description="Retrouvez les actions qui ont déjà été organisées."
                  events={pastEvents}
                  variant="past"
                />

                <EventSection
                  title="Dates à confirmer"
                  description="Ces événements sont annoncés, mais leur date reste à préciser."
                  events={undatedEvents}
                  variant="undated"
                />
              </div>
            )}
          </section>

          {/* Retour aux campagnes */}
          <section className="mt-20 flex flex-col justify-between gap-6 rounded-[24px] border border-border bg-surface-raised p-7 sm:flex-row sm:items-center sm:p-9">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-text">
                Découvrez nos actions
              </p>

              <h2 className="mt-2 font-display text-2xl font-bold text-foreground">
                D'autres campagnes ont besoin de vous.
              </h2>

              <p className="mt-2 text-sm text-muted">
                Explorez les autres initiatives de notre association.
              </p>
            </div>

            <Link
              to="/campagnes"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              Toutes les campagnes
              <ActionArrow />
            </Link>
          </section>
        </div>
      </main>
    </PublicLayout>
  )
}
