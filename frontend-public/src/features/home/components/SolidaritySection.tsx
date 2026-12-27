import { Link } from 'react-router-dom'
import { fetchPublicEvents } from '@/features/campaigns/api.ts'
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns.ts'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import ActionArrow from '@/components/icons/ActionArrow.tsx'
import { useAsync } from '@/hooks/useAsync.ts'
import { formatAmount } from '@/lib/format.ts'
import type { Campaign, PublicEvent } from '@/features/campaigns/types.ts'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

function FeaturedCampaign({ campaign }: { campaign: Campaign }) {
  const collected = Math.max(0, Number(campaign.collected_amount) || 0)
  const goal = Math.max(0, Number(campaign.goal) || 0)

  const progress = Number.isFinite(campaign.progress_percent)
    ? Math.min(100, Math.max(0, campaign.progress_percent))
    : goal > 0
      ? Math.min(100, (collected / goal) * 100)
      : 0

  return (
    <article className="relative flex min-h-[440px] flex-col overflow-hidden rounded-[26px] bg-deep text-white shadow-sm lg:col-span-7 lg:row-span-2">
      {/* Zone visuelle pleine largeur, collée au haut de la carte */}
      <div
        className="relative aspect-[16/7] min-h-[170px] w-full shrink-0 overflow-hidden bg-white/5"
      >
        {campaign.image_url && (
          <img
            src={campaign.image_url}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-8 h-36 w-36 rounded-full border border-white/10"
        />
      </div>

      <div className="relative flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Campagne à la une
            </span>

            <span className="text-xs font-semibold text-white/60">
              {campaign.categories?.[0]?.replaceAll('_', ' ') ?? 'Solidarité'}
            </span>
          </div>

          <div className="mt-4">
            <h3 className="font-display text-2xl font-bold leading-tight sm:text-3xl">
              {campaign.title}
            </h3>

            {campaign.description && (
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
                {campaign.description}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs text-white/55">Montant collecté</p>
              <p className="mt-1 text-xl font-bold">
                {formatAmount(collected)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-2xl font-bold text-primary">
                {progress.toFixed(0)} %
              </p>
              <p className="text-xs text-white/55">
                {goal > 0
                  ? `Objectif : ${formatAmount(goal)}`
                  : 'Objectif non défini'}
              </p>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={`Progression de ${campaign.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-[9px] overflow-hidden rounded-full bg-white/15"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
              style={{ width: `${progress}%` }}
            />
          </div>

          <Link
            to="/campagnes"
            className="group mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary"
          >
            Découvrir la campagne
            <ActionArrow />
          </Link>
        </div>
      </div>
    </article>
  )
}

function FeaturedCampaignFallback() {
  return (
    <article className="flex min-h-[440px] flex-col justify-between overflow-hidden rounded-[26px] bg-deep text-white shadow-sm md:col-span-2 lg:col-span-7 lg:row-span-2">
      <div
        aria-hidden="true"
        className="relative aspect-[16/7] min-h-[170px] w-full shrink-0 overflow-hidden bg-white/5"
      >
        <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full border border-white/10" />
        <div className="absolute -bottom-10 -left-8 h-36 w-36 rounded-full border border-white/10" />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <span className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold text-primary">
            Campagne à la une
          </span>

          <h3 className="mt-4 max-w-lg font-display text-2xl font-bold leading-tight sm:text-3xl">
            La solidarité commence par un geste.
          </h3>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-white/65">
            Découvrez les campagnes en cours et participez aux actions de notre
            association.
          </p>
        </div>

        <Link
          to="/campagnes"
          className="group mt-5 inline-flex w-fit items-center gap-2 text-sm font-bold text-primary"
        >
          Découvrir les campagnes
          <ActionArrow />
        </Link>
      </div>
    </article>
  )
}

function FeaturedCampaignSkeleton() {
  return (
    <article
      role="status"
      aria-label="Chargement de la campagne à la une"
      className="relative flex min-h-[440px] flex-col overflow-hidden rounded-[26px] bg-deep text-white shadow-sm lg:col-span-7 lg:row-span-2"
    >
      <Skeleton
        tone="inverse"
        className="aspect-[16/7] min-h-[170px] w-full shrink-0 rounded-none"
      />
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div className="space-y-4">
          <Skeleton tone="inverse" className="h-7 w-40 rounded-full" />
          <Skeleton tone="inverse" className="h-8 w-3/4 rounded-lg" />
          <Skeleton tone="inverse" className="h-4 w-full rounded-full" />
          <Skeleton tone="inverse" className="h-4 w-4/5 rounded-full" />
        </div>
        <div className="mt-6 space-y-4">
          <Skeleton tone="inverse" className="h-7 w-32 rounded-lg" />
          <Skeleton tone="inverse" className="h-2 w-full rounded-full" />
          <Skeleton tone="inverse" className="h-10 w-48 rounded-full" />
        </div>
      </div>
    </article>
  )
}

function selectFeaturedCampaign(campaigns: Campaign[]): Campaign | undefined {
  let featuredCampaign: Campaign | undefined
  let highestProgress = -1

  for (const campaign of campaigns) {
    const goal = Number(campaign.goal)
    const collected = Number(campaign.collected_amount)

    if (
      !Number.isFinite(goal) ||
      goal <= 0 ||
      !Number.isFinite(collected) ||
      collected < 0 ||
      collected >= goal
    ) {
      continue
    }

    const progress = collected / goal
    if (progress > highestProgress) {
      featuredCampaign = campaign
      highestProgress = progress
    }
  }

  return featuredCampaign
}

function selectUpcomingEvent(events: PublicEvent[]): PublicEvent | undefined {
  const now = Date.now()
  let upcomingEvent: PublicEvent | undefined
  let earliestDate = Number.POSITIVE_INFINITY

  for (const event of events) {
    if (!event.event_at) continue

    const eventDate = new Date(event.event_at).getTime()
    if (
      !Number.isFinite(eventDate) ||
      eventDate < now ||
      eventDate >= earliestDate
    ) {
      continue
    }

    upcomingEvent = event
    earliestDate = eventDate
  }

  return upcomingEvent
}

function formatEventDate(value: string): string {
  return new Intl.DateTimeFormat('fr-DZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

export default function SolidaritySection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()
  const state = useCampaigns()
  const eventState = useAsync(fetchPublicEvents)

  const featuredCampaign =
    state.status === 'success'
      ? selectFeaturedCampaign(state.data)
      : undefined
  const nextEvent =
    eventState.status === 'success'
      ? selectUpcomingEvent(eventState.data)
      : undefined

  return (
    <section
      ref={ref}
      id="actions"
      aria-labelledby="actions-title"
      className={`${revealClassName} bg-surface-muted py-16 text-foreground sm:py-20`}
    >
      <div className="home-container">
        <div className="mb-8 max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent-text">
            <span className="h-[2px] w-6 bg-primary" />
            Ensemble, faisons la différence
          </div>

          <h2
            id="actions-title"
            className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[2.6rem]"
          >
            La solidarité <span className="text-primary">en action.</span>
          </h2>

          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Collecter, redistribuer, accompagner : découvrez les différentes
            façons de participer à nos actions.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[minmax(214px,auto)]">
          {state.status === 'loading' ? (
            <FeaturedCampaignSkeleton />
          ) : featuredCampaign ? (
            <FeaturedCampaign campaign={featuredCampaign} />
          ) : (
            <FeaturedCampaignFallback />
          )}

          {/* Besoins prioritaires */}
          <article className="flex min-h-[230px] flex-col justify-between rounded-[26px] border border-border bg-surface p-5 shadow-sm lg:col-span-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-violet-text">
                Besoins prioritaires
              </span>

              <h3 className="mt-3 font-display text-xl font-bold">
                Ce qui manque le plus.
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-muted">
                Les produits les plus utiles pour soutenir les personnes
                accompagnées.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                'Denrées non périssables',
                'Produits d’hygiène',
                'Vêtements chauds',
                'Fournitures scolaires',
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-border bg-surface-raised px-3 py-1.5 text-xs font-semibold text-foreground"
                >
                  {item}
                </span>
              ))}
            </div>

            <a
              href="#don"
              className="group mt-4 inline-flex w-fit items-center gap-2 text-sm font-bold text-accent-text"
            >
              Proposer un don
              <ActionArrow />
            </a>
          </article>

          {/* Événement */}
          <article className="flex min-h-[210px] flex-col justify-between rounded-[26px] border border-border bg-surface-alt p-5 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-violet-text">
                Prochaine collecte
              </span>
              <span className="rounded-full bg-violet-soft px-3 py-1.5 text-xs font-bold text-violet-text">
                Événement
              </span>
            </div>

            <div className="mt-4">
              {eventState.status === 'loading' ? (
                <div
                  role="status"
                  aria-label="Chargement de la prochaine collecte"
                  aria-busy="true"
                  className="space-y-3"
                >
                  <Skeleton className="h-7 w-4/5 rounded-lg" />
                  <Skeleton className="h-4 w-28 rounded-full" />
                  <Skeleton className="h-4 w-full rounded-full" />
                </div>
              ) : (
                <>
                  <h3 className="font-display text-xl font-bold">
                    {eventState.status === 'error'
                      ? 'Collecte indisponible'
                      : nextEvent?.title ?? 'Aucun événement à venir'}
                  </h3>
                  {nextEvent ? (
                    <div className="mt-2 space-y-1 text-sm leading-relaxed text-muted">
                      {nextEvent.event_at && (
                        <p>{formatEventDate(nextEvent.event_at)}</p>
                      )}
                      {nextEvent.place && <p>{nextEvent.place}</p>}
                      {nextEvent.description && <p>{nextEvent.description}</p>}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {eventState.status === 'error'
                        ? 'Impossible de charger les événements pour le moment.'
                        : 'Aucune collecte future n’est programmée pour le moment.'}
                    </p>
                  )}
                </>
              )}
            </div>

            <a
              href="#evenements"
              className="group mt-4 inline-flex w-fit items-center gap-2 text-sm font-bold text-accent-text"
            >
              Découvrir les événements
              <ActionArrow />
            </a>
          </article>

          {/* Bénévolat */}
          <article className="relative flex min-h-[230px] flex-col justify-between overflow-hidden rounded-[26px] bg-deep p-5 text-white shadow-sm lg:col-span-4">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-10 h-36 w-36 rounded-full border border-white/10"
            />

            <div className="relative">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-white/55">
                Bénévolat
              </span>
              <h3 className="mt-4 font-display text-xl font-bold">
                Donnez un peu de votre temps.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/65">
                Quelques heures suffisent pour faire avancer une collecte.
              </p>
            </div>

            <a
              href="#benevolat"
              className="group relative mt-5 inline-flex w-fit items-center gap-2 text-sm font-bold text-primary"
            >
              Devenir bénévole
              <ActionArrow />
            </a>
          </article>

          {/* Dons */}
          <article className="flex min-h-[230px] flex-col justify-between rounded-[26px] bg-primary p-5 text-primary-foreground shadow-sm lg:col-span-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.12em] opacity-70">
                Faire un don
              </span>
              <h3 className="mt-4 font-display text-xl font-bold">
                Chaque don trouve sa place.
              </h3>
              <p className="mt-2 text-sm leading-relaxed opacity-80">
                En argent ou en nature, à votre mesure.
              </p>
            </div>

            <a
              href="#don"
              className="group mt-5 inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-full bg-secondary px-5 text-sm font-bold text-secondary-foreground transition hover:opacity-90"
            >
              Faire un don
              <ActionArrow />
            </a>
          </article>

          {/* Demande d'aide */}
          <article className="flex min-h-[230px] flex-col justify-between rounded-[26px] bg-champagne-surface p-5 text-champagne-foreground shadow-sm lg:col-span-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-champagne-muted">
                Accompagnement
              </span>
              <h3 className="mt-4 font-display text-xl font-bold">
                Besoin d’un coup de main ?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-champagne-muted">
                Particulier ou association, parlons-en.
              </p>
            </div>

            <a
              href="#aide"
              className="group mt-5 inline-flex w-fit items-center gap-2 text-sm font-bold"
            >
              Demander une aide
              <ActionArrow />
            </a>
          </article>
        </div>
      </div>
    </section>
  )
}
