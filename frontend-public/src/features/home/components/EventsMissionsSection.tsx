import { useEffect, useState } from 'react'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import { CalendarIcon, HandHeartIcon } from '@/components/icons/index.tsx'
import { fetchPublicEvents } from '@/features/campaigns/api.ts'
import type { PublicEvent } from '@/features/campaigns/types.ts'
import { fetchPublicMissions } from '@/features/volunteers/api.ts'
import type { PublicMission } from '@/features/volunteers/types.ts'
import { useAsync } from '@/hooks/useAsync.ts'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

function DateBlock({ date, month }: { date: string; month: string }) {
  return (
    <div className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center rounded-2xl bg-surface text-foreground">
      <span className="text-2xl font-extrabold leading-none">{date}</span>
      <span className="mt-1 text-[10px] font-bold tracking-wider">
        {month}
      </span>
    </div>
  )
}

function formatEventDate(eventAt: string | null) {
  if (!eventAt) {
    return { date: '--', month: 'À CONFIRMER' }
  }

  const parsedDate = new Date(eventAt)

  if (Number.isNaN(parsedDate.getTime())) {
    return { date: '--', month: 'À CONFIRMER' }
  }

  return {
    date: new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
    }).format(parsedDate),
    month: new Intl.DateTimeFormat('fr-FR', {
      month: 'short',
    })
      .format(parsedDate)
      .replace('.', '')
      .toUpperCase(),
  }
}

function formatEventTime(eventAt: string | null) {
  if (!eventAt) return 'Horaire à préciser'

  const parsedDate = new Date(eventAt)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Horaire à préciser'
  }

  return `À ${new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsedDate)}`
}

// Retourne les 3 événements futurs les plus proches.
function getUpcomingEvents(events: PublicEvent[]): PublicEvent[] {
  const now = new Date()

  return events
    .filter((event) => {
      if (!event.event_at) return false

      const eventDate = new Date(event.event_at)

      return (
        !Number.isNaN(eventDate.getTime()) &&
        eventDate >= now
      )
    })
    .sort(
      (a, b) =>
        new Date(a.event_at!).getTime() -
        new Date(b.event_at!).getTime(),
    )
    .slice(0, 3)
}

function getUpcomingMissions(missions: PublicMission[]): PublicMission[] {
  const now = Date.now()

  return missions
    .filter((mission) => {
      if (mission.status !== 'Published' || !mission.start_at) return false

      const startDate = new Date(mission.start_at).getTime()
      return Number.isFinite(startDate) && startDate >= now
    })
    .sort(
      (a, b) =>
        new Date(a.start_at!).getTime() - new Date(b.start_at!).getTime(),
    )
    .slice(0, 3)
}

function EventItem({ event }: { event: PublicEvent }) {
  const { date, month } = formatEventDate(event.event_at)

  return (
    <article className="flex gap-4 border-b border-border pb-4 last:border-0 last:pb-0">
      <DateBlock date={date} month={month} />

      <div className="min-w-0 flex-1">
        <h4 className="font-bold leading-snug">{event.title}</h4>

        {event.description && (
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {event.description}
          </p>
        )}

        <p className="mt-2 text-sm text-muted">
          {formatEventTime(event.event_at)} ·{' '}
          {event.place || 'Lieu à préciser'}
        </p>
      </div>
    </article>
  )
}

function MissionItem({ mission }: { mission: PublicMission }) {
  const { date, month } = formatEventDate(mission.start_at)
  const skills =
    mission.required_skills.length > 0
      ? mission.required_skills.join(' · ')
      : 'Compétences à préciser'
  const capacity =
    mission.seat_number === null
      ? 'Places non limitées'
      : `Capacité : ${mission.seat_number} places`

  return (
    <article className="flex gap-4 border-b border-border-inverted pb-4 last:border-0 last:pb-0">
      <div className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center rounded-2xl bg-white/10 text-foreground-inverted">
        <span className="text-2xl font-extrabold leading-none">{date}</span>
        <span className="mt-1 text-[10px] font-bold tracking-wider text-champagne">
          {month}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="font-bold leading-snug">{mission.title}</h4>
        <p className="mt-2 text-sm text-muted-inverted">
          {skills} · {capacity}
        </p>
        <p className="mt-1 text-xs text-muted-inverted">
          {formatEventTime(mission.start_at)} · {mission.place || 'Lieu à préciser'}
        </p>
      </div>
    </article>
  )
}

export default function EventsMissionsSection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()
  const missionState = useAsync(fetchPublicMissions)
  const [events, setEvents] = useState<PublicEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isMounted = true

    async function loadEvents() {
      setIsLoading(true)
      setError(false)

      try {
        const data = await fetchPublicEvents()

        if (isMounted) {
          setEvents(data)
        }
      } catch {
        if (isMounted) {
          setError(true)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void loadEvents()

    return () => {
      isMounted = false
    }
  }, [retryCount])

  // Calculer les 3 événements à afficher.
  const upcomingEvents = getUpcomingEvents(events)
  const upcomingMissions =
    missionState.status === 'success'
      ? getUpcomingMissions(missionState.data)
      : []

  return (
    <section
      ref={ref}
      id="evenements"
      aria-labelledby="events-title"
      className={`${revealClassName} bg-surface py-16 text-foreground transition-colors sm:py-20`}
    >
      <div className="home-container">
        <div className="mb-10 max-w-3xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Participer à nos actions
          </p>

          <h2
            id="events-title"
            className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[2.6rem]"
          >
            Événements et missions à venir
          </h2>

          <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
            Retrouvez les prochaines collectes et les missions ouvertes aux
            bénévoles.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Collectes */}
          <div className="rounded-[24px] border border-border bg-surface-raised p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">
                  À noter dans votre agenda
                </p>
                <h3 className="mt-2 text-xl font-bold sm:text-2xl">
                  Collectes
                </h3>
              </div>

              <span aria-hidden="true" className="text-primary">
                <CalendarIcon className="size-8" />
              </span>
            </div>

            <div className="space-y-4">
              {isLoading ? (
              <div
                role="status"
                aria-label="Chargement des événements"
                aria-busy="true"
                className="space-y-4"
              >
                {[0, 1].map((item) => (
                  <div
                    key={item}
                    className="flex gap-4 border-b border-border pb-4 last:border-0 last:pb-0"
                  >
                    <Skeleton className="size-[66px] shrink-0 rounded-2xl" />
                    <div className="flex-1 space-y-3 pt-1">
                      <Skeleton className="h-5 w-3/4 rounded-full" />
                      <Skeleton className="h-4 w-1/2 rounded-full" />
                      <Skeleton className="h-3 w-2/3 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
              ) : error ? (
                <div className="py-6 text-center">
                  <p className="text-sm text-muted" role="alert">
                    Impossible de charger les événements pour le moment.
                  </p>

                  <button
                    type="button"
                    onClick={() => setRetryCount((count) => count + 1)}
                    className="mt-3 rounded-lg px-4 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Réessayer
                  </button>
                </div>
              ) : upcomingEvents.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">
                  Aucun événement à venir pour le moment.
                </p>
              ) : (
                upcomingEvents.map((event) => (
                  <EventItem key={event.id_event} event={event} />
                ))
              )}
            </div>
          </div>

          {/* Missions bénévoles */}
          <div className="rounded-[24px] border border-border-inverted bg-surface-inverted p-5 text-foreground-inverted transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-secondary/10 sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-champagne">
                  Votre aide compte
                </p>
                <h3 className="mt-2 text-xl font-bold sm:text-2xl">
                  Missions bénévoles
                </h3>
              </div>

              <span aria-hidden="true" className="text-champagne">
                <HandHeartIcon className="size-8" />
              </span>
            </div>

            <div className="space-y-4">
              {missionState.status === 'loading' ? (
                <div
                  role="status"
                  aria-label="Chargement des missions bénévoles"
                  aria-busy="true"
                  className="space-y-4"
                >
                  {[0, 1].map((item) => (
                    <div
                      key={item}
                      className="flex gap-4 border-b border-border-inverted pb-4 last:border-0 last:pb-0"
                    >
                      <Skeleton
                        tone="inverse"
                        className="size-[66px] shrink-0 rounded-2xl"
                      />
                      <div className="flex-1 space-y-3 pt-1">
                        <Skeleton
                          tone="inverse"
                          className="h-5 w-3/4 rounded-full"
                        />
                        <Skeleton
                          tone="inverse"
                          className="h-4 w-1/2 rounded-full"
                        />
                        <Skeleton
                          tone="inverse"
                          className="h-3 w-2/3 rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : missionState.status === 'error' ? (
                <div className="py-6 text-center">
                  <p className="text-sm text-muted-inverted" role="alert">
                    Impossible de charger les missions pour le moment.
                  </p>
                  <button
                    type="button"
                    onClick={missionState.reload}
                    className="mt-3 rounded-lg px-4 py-2 text-sm font-bold text-champagne transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
                  >
                    Réessayer
                  </button>
                </div>
              ) : upcomingMissions.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-inverted">
                  Aucune mission bénévole publiée à venir pour le moment.
                </p>
              ) : (
                upcomingMissions.map((mission) => (
                  <MissionItem key={mission.id_mission} mission={mission} />
                ))
              )}
            </div>
          </div>
        </div>

        <p className="mt-5 text-xs leading-relaxed text-muted">
          Seules les missions publiées avec une date de début à venir sont
          affichées.
        </p>
      </div>
    </section>
  )
}
