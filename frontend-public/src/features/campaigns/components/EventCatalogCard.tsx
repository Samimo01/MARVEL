import { Link } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import {
  CalendarIcon,
  CoinsIcon,
  HandHeartIcon,
  MapPinIcon,
  PackageIcon,
} from '@/components/icons/index.tsx'
import {
  formatEventDate,
  formatEventDonationType,
  getEventDateParts,
  getEventStatus,
} from '@/features/campaigns/event-format.ts'
import type { PublicEvent } from '@/features/campaigns/types.ts'
import { formatAmount } from '@/lib/format.ts'

const CURRENT_TIME = Date.now()

export default function EventCatalogCard({
  event,
  campaignTitle,
}: {
  event: PublicEvent
  campaignTitle?: string
}) {
  const status = getEventStatus(event, CURRENT_TIME)
  const dateParts = getEventDateParts(event.event_at)
  const goal = event.goal === null ? null : Number(event.goal)
  const formattedGoal = goal !== null && Number.isFinite(goal) ? formatAmount(goal) : null

  return (
    <Link
      to={`/evenements/${event.id_event}`}
      aria-label={`Consulter l'événement ${event.title}`}
      className="group block h-full rounded-[24px] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:outline-none"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-[24px] border border-border bg-surface-raised transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary-soft text-accent-text">
              {dateParts ? (
                <>
                  <span className="font-display text-xl leading-none font-bold">
                    {dateParts.day}
                  </span>
                  <span className="mt-1 text-[10px] font-bold tracking-wide uppercase">
                    {dateParts.month}
                  </span>
                </>
              ) : (
                <CalendarIcon className="size-6" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                Rendez-vous
              </p>
              <p className="mt-1 line-clamp-2 text-sm leading-5 font-semibold text-foreground">
                <time dateTime={event.event_at ?? undefined}>
                  {formatEventDate(event.event_at)}
                </time>
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${status.style}`}
          >
            <span className={`size-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          {campaignTitle && (
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-accent-text">
              <HandHeartIcon className="size-4 shrink-0" />
              <span className="truncate">Campagne : {campaignTitle}</span>
            </div>
          )}

          <h2 className="font-display text-xl leading-snug font-bold text-foreground transition-colors group-hover:text-accent-text sm:text-2xl">
            {event.title}
          </h2>
          <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted">
            {event.description || 'Aucun détail supplémentaire disponible.'}
          </p>

          <dl className="mt-6 space-y-5 border-t border-border pt-6 pb-6">
            {event.place && (
              <div className="flex items-start gap-3">
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold tracking-wider text-muted uppercase">
                    Lieu
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium break-words text-foreground">
                    {event.place}
                  </dd>
                </div>
              </div>
            )}
            {event.expected_donation_types && (
              <div className="flex items-start gap-3">
                <PackageIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold tracking-wider text-muted uppercase">
                    Type de don
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {formatEventDonationType(event.expected_donation_types)}
                  </dd>
                </div>
              </div>
            )}
          </dl>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-6">
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted uppercase">
                Objectif de l’événement
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-foreground">
                <CoinsIcon className="size-4 text-primary" />
                {formattedGoal ?? 'Non défini'}
              </p>
            </div>
            <span className="inline-flex min-h-10 items-center gap-3 rounded-full bg-primary-soft py-2 pr-6 pl-5 text-xs font-bold text-accent-text transition group-hover:bg-primary group-hover:text-primary-foreground">
              Découvrir
              <ActionArrow />
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}
