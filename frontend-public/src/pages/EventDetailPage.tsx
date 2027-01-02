import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import {
  CalendarIcon,
  CoinsIcon,
  HandHeartIcon,
  MapPinIcon,
  PackageIcon,
} from '@/components/icons/index.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import Button from '@/components/ui/Button.tsx'
import {
  fetchPublicCampaign,
  fetchPublicEvent,
} from '@/features/campaigns/api.ts'
import {
  formatEventDate,
  formatEventDonationType,
  getEventDateParts,
  getEventStatus,
} from '@/features/campaigns/event-format.ts'
import type {
  Campaign,
  PublicEvent,
} from '@/features/campaigns/types.ts'
import {
  fetchMyMissionSignIns,
  fetchPublicMissions,
  registerForMission,
} from '@/features/volunteers/api.ts'
import type {
  PublicMission,
  VolunteerMissionSignIn,
} from '@/features/volunteers/types.ts'
import { useAuth } from '@/features/auth/useAuth.ts'
import { formatAmount } from '@/lib/format.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'

type PageState = 'loading' | 'success' | 'error'
type MissionFilter = 'all' | 'upcoming' | 'finished'
type MissionSort = 'nearest' | 'furthest'

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

function formatMissionDate(value: string | null): string {
  if (!value) return 'Date à préciser'

  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return 'Date à préciser'

  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function isMissionFinished(mission: PublicMission): boolean {
  const finishedStatuses = [
    'complete',
    'completed',
    'finished',
    'canceled',
    'cancelled',
  ]

  const status = mission.status.trim().toLowerCase()

  if (finishedStatuses.includes(status)) {
    return true
  }

  if (!mission.finish_at) {
    return false
  }

  const finishTime = new Date(mission.finish_at).getTime()

  return Number.isFinite(finishTime) && finishTime <= Date.now()
}

function getMissionTimestamp(mission: PublicMission): number {
  if (!mission.start_at) return Number.MAX_SAFE_INTEGER

  const timestamp = new Date(mission.start_at).getTime()

  return Number.isFinite(timestamp)
    ? timestamp
    : Number.MAX_SAFE_INTEGER
}

function EventDetailSkeleton() {
  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-28 pb-24 sm:px-6 sm:pt-32">
        <div
          role="status"
          aria-label="Chargement de l'événement"
          aria-busy="true"
          className="space-y-6"
        >
          <Skeleton className="h-4 w-56 rounded-full" />
          <section className="grid gap-8 rounded-[28px] bg-deep p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:p-12">
            <div className="space-y-6">
              <Skeleton tone="inverse" className="h-8 w-56 rounded-full" />
              <Skeleton tone="inverse" className="h-12 w-full max-w-3xl rounded-xl" />
              <Skeleton tone="inverse" className="h-4 w-full max-w-2xl rounded-full" />
              <Skeleton tone="inverse" className="h-12 w-48 rounded-full" />
            </div>
            <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <Skeleton tone="inverse" className="h-5 w-36 rounded-full" />
              <Skeleton tone="inverse" className="h-10 w-48 rounded-lg" />
              <Skeleton tone="inverse" className="h-4 w-full rounded-full" />
            </div>
          </section>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
              <Skeleton className="h-5 w-48 rounded-full" />
              <Skeleton className="h-8 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-11/12 rounded-full" />
            </section>
            <section className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8">
              <Skeleton className="h-5 w-40 rounded-full" />
              <Skeleton className="h-8 w-2/3 rounded-lg" />
              <Skeleton className="h-12 w-full rounded-full" />
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}

const CURRENT_TIME = Date.now()

function EventInfo({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-accent-text">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">
          {label}
        </p>
        <p className="mt-1.5 text-sm leading-6 font-semibold break-words text-foreground">
          {value}
        </p>
      </div>
    </div>
  )
}

function MissionCard({
  mission,
  isAuthenticated,
  isVolunteer,
  signIns,
  signInsLoading,
  signInsError,
  isRegistering,
  feedback,
  onRegister,
}: {
  mission: PublicMission
  isAuthenticated: boolean
  isVolunteer: boolean
  signIns: VolunteerMissionSignIn[]
  signInsLoading: boolean
  signInsError: string | null
  isRegistering: boolean
  feedback?: { message: string; isSuccess: boolean }
  onRegister: (mission: PublicMission) => void
}) {
  const registration = signIns.find(
    (item) =>
      item.sign_in.id_mission === mission.id_mission &&
      !item.sign_in.is_canceled,
  )

  const finished = isMissionFinished(mission)

  const skills =
    mission.required_skills.length > 0
      ? mission.required_skills.join(' · ')
      : 'Aucune compétence spécifique requise'

  return (
    <article
      className={`flex h-full flex-col rounded-[24px] border bg-surface-raised p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-7 ${finished
        ? 'border-border opacity-85'
        : 'border-border hover:border-primary/40'
        }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
          Mission bénévole
        </p>

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-bold ${finished
            ? 'bg-surface-sunken text-muted'
            : 'bg-primary-soft text-accent-text'
            }`}
        >
          {finished ? 'Terminée' : 'À venir'}
        </span>
      </div>

      <h3 className="mt-4 text-xl leading-snug font-bold text-foreground">
        {mission.title}
      </h3>

      <dl className="mt-6 space-y-4 text-sm">
        <div className="flex items-start gap-3">
          <CalendarIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>
            <dt className="font-bold text-foreground">Début</dt>
            <dd className="mt-1 text-muted">
              {formatMissionDate(mission.start_at)}
            </dd>
          </div>
        </div>

        {mission.finish_at && (
          <div className="flex items-start gap-3">
            <CalendarIcon className="mt-0.5 size-4 shrink-0 text-muted" />
            <div>
              <dt className="font-bold text-foreground">Fin</dt>
              <dd className="mt-1 text-muted">
                {formatMissionDate(mission.finish_at)}
              </dd>
            </div>
          </div>
        )}

        <div className="flex items-start gap-3">
          <MapPinIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>
            <dt className="font-bold text-foreground">Lieu</dt>
            <dd className="mt-1 text-muted">
              {mission.place || 'À préciser'}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <HandHeartIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>
            <dt className="font-bold text-foreground">
              Compétences recherchées
            </dt>
            <dd className="mt-1 leading-6 text-muted">{skills}</dd>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <CoinsIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>
            <dt className="font-bold text-foreground">
              Places disponibles
            </dt>
            <dd className="mt-1 text-muted">
              {mission.remaining_seats === null
                ? 'Non limitées'
                : `${mission.remaining_seats} place${mission.remaining_seats > 1 ? 's' : ''}`}
            </dd>
          </div>
        </div>
      </dl>

      <div className="mt-auto border-t border-border pt-5 mt-6">
        {feedback && (
          <p
            role={feedback.isSuccess ? 'status' : 'alert'}
            className={`mb-3 text-sm ${feedback.isSuccess ? 'text-success' : 'text-danger'
              }`}
          >
            {feedback.message}
          </p>
        )}

        {finished ? (
          <Button disabled variant="secondary">
            Mission terminée
          </Button>
        ) : registration ? (
          <p className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-bold text-accent-text">
            {registration.sign_in.is_validated
              ? 'Vous êtes inscrit à cette mission.'
              : "Votre inscription n'a pas pu être confirmée : la mission est complète."}
          </p>
        ) : !isAuthenticated ? (
          <Link
            to="/auth?mode=register"
            className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
          >
            Créer un compte pour participer
            <ActionArrow />
          </Link>
        ) : !isVolunteer ? (
          <Link
            to="/missions"
            className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-soft px-5 text-sm font-bold text-accent-text transition hover:bg-primary/10"
          >
            Devenir bénévole
            <ActionArrow />
          </Link>
        ) : signInsLoading ? (
          <Button disabled>Vérification de vos inscriptions…</Button>
        ) : signInsError ? (
          <Button disabled variant="secondary">
            Vérifiez vos inscriptions avant de continuer
          </Button>
        ) : mission.remaining_seats === 0 ? (
          <Button disabled variant="secondary">
            Mission complète
          </Button>
        ) : (
          <Button
            onClick={() => onRegister(mission)}
            loading={isRegistering}
            disabled={isRegistering}
          >
            {isRegistering
              ? 'Inscription…'
              : "M'inscrire à cette mission"}
          </Button>
        )}
      </div>
    </article>
  )
}

export default function EventDetailPage() {
  const { id_event } = useParams<{ id_event: string }>()

  const {
    isAuthenticated,
    isLoading: authLoading,
    roles,
  } = useAuth()

  const isVolunteer = roles.includes('Volunteer')

  const [event, setEvent] = useState<PublicEvent | null>(null)
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [pageState, setPageState] = useState<PageState>('loading')
  const [retryKey, setRetryKey] = useState(0)
  const [settledEventId, setSettledEventId] = useState<string | null>(null)

  const [missions, setMissions] = useState<PublicMission[]>([])
  const [missionsLoading, setMissionsLoading] = useState(true)
  const [missionsError, setMissionsError] = useState<string | null>(null)
  const [missionsRetry, setMissionsRetry] = useState(0)

  const [missionSearch, setMissionSearch] = useState('')
  const [missionFilter, setMissionFilter] = useState<MissionFilter>('all')
  const [missionSort, setMissionSort] = useState<MissionSort>('nearest')

  const [signIns, setSignIns] = useState<VolunteerMissionSignIn[]>([])
  const [signInsLoading, setSignInsLoading] = useState(false)
  const [signInsError, setSignInsError] = useState<string | null>(null)
  const [registeringMissionId, setRegisteringMissionId] = useState<string | null>(null)

  const [registrationFeedback, setRegistrationFeedback] = useState<
    Record<string, { message: string; isSuccess: boolean }>
  >({})

  useEffect(() => {
    if (!id_event) return

    let active = true

    async function loadEvent() {
      setPageState('loading')
      setSettledEventId(null)
      setEvent(null)
      setCampaign(null)

      try {
        const data = await fetchPublicEvent(id_event)
        if (!active) return

        let campaignData: Campaign | null = null

        try {
          campaignData = await fetchPublicCampaign(data.id_campaign)
        } catch {
          // L'événement reste consultable si sa campagne ne l'est pas.
        }

        if (!active) return

        setEvent(data)
        setCampaign(campaignData)
        setSettledEventId(id_event)
        setPageState('success')
      } catch {
        if (!active) return

        setSettledEventId(id_event)
        setPageState('error')
      }
    }

    void loadEvent()

    return () => {
      active = false
    }
  }, [id_event, retryKey])

  // Chargement des missions associées à cet événement.
  useEffect(() => {
    if (!id_event) return

    let active = true

    async function loadMissions() {
      setMissionsLoading(true)
      setMissionsError(null)
      setMissions([])

      try {
        const allMissions = await fetchPublicMissions()

        if (!active) return

        setMissions(
          allMissions.filter(
            (mission) => mission.id_event === id_event,
          ),
        )
      } catch (error) {
        if (!active) return
        setMissionsError(getErrorMessage(error))
      } finally {
        if (active) setMissionsLoading(false)
      }
    }

    void loadMissions()

    return () => {
      active = false
    }
  }, [id_event, missionsRetry])

  // Chargement des inscriptions uniquement pour les bénévoles.
  useEffect(() => {
    if (authLoading || !isAuthenticated || !isVolunteer) {
      setSignIns([])
      setSignInsLoading(false)
      setSignInsError(null)
      return
    }

    let active = true

    setSignInsLoading(true)
    setSignInsError(null)

    fetchMyMissionSignIns()
      .then((registrations) => {
        if (active) setSignIns(registrations)
      })
      .catch((error: unknown) => {
        if (active) setSignInsError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setSignInsLoading(false)
      })

    return () => {
      active = false
    }
  }, [authLoading, isAuthenticated, isVolunteer])

  // Statistiques des missions.
  const missionStats = useMemo(() => {
    const finished = missions.filter(isMissionFinished)
    const upcoming = missions.filter((mission) => !isMissionFinished(mission))

    return {
      all: missions.length,
      upcoming: upcoming.length,
      finished: finished.length,
    }
  }, [missions])

  // Recherche, filtrage et tri.
  const filteredMissions = useMemo(() => {
    const search = missionSearch.trim().toLowerCase()

    return missions
      .filter((mission) => {
        const finished = isMissionFinished(mission)

        if (missionFilter === 'upcoming' && finished) return false
        if (missionFilter === 'finished' && !finished) return false

        if (!search) return true

        const searchableContent = [
          mission.title,
          mission.place ?? '',
          ...mission.required_skills,
        ]
          .join(' ')
          .toLowerCase()

        return searchableContent.includes(search)
      })
      .sort((a, b) => {
        const difference =
          getMissionTimestamp(a) - getMissionTimestamp(b)

        return missionSort === 'nearest' ? difference : -difference
      })
  }, [missions, missionSearch, missionFilter, missionSort])

  const upcomingMissions = filteredMissions.filter(
    (mission) => !isMissionFinished(mission),
  )

  const finishedMissions = filteredMissions.filter(isMissionFinished)

  async function handleRegister(mission: PublicMission) {
    if (isMissionFinished(mission)) {
      setRegistrationFeedback((current) => ({
        ...current,
        [mission.id_mission]: {
          message: 'Cette mission est terminée. Les inscriptions sont fermées.',
          isSuccess: false,
        },
      }))
      return
    }

    setRegisteringMissionId(mission.id_mission)

    setRegistrationFeedback((current) => {
      const next = { ...current }
      delete next[mission.id_mission]
      return next
    })

    try {
      const result = await registerForMission(mission.id_mission)

      setSignIns((current) => [
        ...current.filter(
          (item) => item.sign_in.id_mission !== mission.id_mission,
        ),
        { sign_in: result.sign_in, mission },
      ])

      setRegistrationFeedback((current) => ({
        ...current,
        [mission.id_mission]: {
          message: result.message,
          isSuccess: result.sign_in.is_validated,
        },
      }))

      // Actualiser les missions pour mettre à jour les places disponibles.
      setMissionsRetry((retry) => retry + 1)
    } catch (error) {
      setRegistrationFeedback((current) => ({
        ...current,
        [mission.id_mission]: {
          message: getErrorMessage(error),
          isSuccess: false,
        },
      }))
    } finally {
      setRegisteringMissionId(null)
    }
  }

  if (id_event && (pageState === 'loading' || settledEventId !== id_event)) {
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
          <div className="mx-auto flex min-h-[65vh] w-full max-w-6xl flex-col items-center justify-center px-5 pt-28 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-primary-soft font-display text-3xl font-bold text-primary">
              !
            </span>
            <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
              Événement introuvable
            </h1>
            <p className="mt-3 max-w-md leading-relaxed text-muted">
              Impossible de récupérer les informations de cet événement. Il n'existe
              peut-être plus ou n'est plus disponible.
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

  const status = getEventStatus(event, CURRENT_TIME)
  const eventTime = event.event_at ? new Date(event.event_at).getTime() : NaN
  const canDonate = !Number.isFinite(eventTime) || eventTime >= CURRENT_TIME
  const dateParts = getEventDateParts(event.event_at)
  const goal = event.goal === null ? null : Number(event.goal)
  const donationUrl = `/don?campaign=${encodeURIComponent(event.id_campaign)}`

  return (
    <PublicLayout fullWidth>
      <main className="min-h-screen w-full bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 pt-28 pb-24 sm:px-6 sm:pt-32">
          <nav
            aria-label="Fil d'Ariane"
            className="mb-6 flex min-w-0 items-center gap-2 text-sm text-muted"
          >
            <Link
              to="/evenements"
              className="shrink-0 transition-colors hover:text-foreground"
            >
              Événements
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-foreground" aria-current="page">
              {event.title}
            </span>
          </nav>

          {/* En-tête de l'événement */}
          <section className="relative isolate overflow-hidden rounded-[28px] bg-deep shadow-xl shadow-deep/10">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,rgba(255,107,74,0.2),transparent_38%),radial-gradient(circle_at_90%_88%,rgba(164,120,250,0.22),transparent_38%)]"
            />

            <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center lg:p-12">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold tracking-[0.12em] text-white/85 uppercase">
                    <HandHeartIcon className="size-4 text-primary" />
                    Événement solidaire
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold ${status.style}`}
                  >
                    <span className={`size-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>

                <h1 className="mt-7 max-w-3xl font-display text-4xl leading-tight font-bold tracking-tight break-words text-white sm:text-5xl">
                  {event.title}
                </h1>

                <p className="mt-5 max-w-2xl text-sm leading-7 whitespace-pre-line text-white/70 sm:text-base">
                  {event.description ||
                    'Les détails de cet événement solidaire seront communiqués prochainement.'}
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  {canDonate && (
                    <Link
                      to={donationUrl}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/15 transition hover:-translate-y-0.5 hover:bg-primary-hover motion-reduce:transform-none"
                    >
                      Soutenir l'événement
                      <ActionArrow />
                    </Link>
                  )}
                  <Link
                    to="/evenements"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Tous les événements
                  </Link>
                </div>
              </div>

              <aside
                aria-label="Résumé du rendez-vous"
                className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-white backdrop-blur-sm sm:p-6"
              >
                <p className="text-xs font-bold tracking-[0.16em] text-white/55 uppercase">
                  Le rendez-vous
                </p>

                {dateParts ? (
                  <div className="mt-4 flex items-end gap-3">
                    <span className="font-display text-6xl leading-none font-bold text-white">
                      {dateParts.day}
                    </span>
                    <div className="pb-1">
                      <p className="font-display text-xl font-bold text-white capitalize">
                        {dateParts.month}
                      </p>
                      <p className="text-sm text-white/55">{dateParts.year}</p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 font-display text-2xl font-bold text-white">
                    Date à confirmer
                  </p>
                )}

                <div className="mt-5 flex items-start gap-3 border-t border-white/10 pt-4">
                  <CalendarIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-sm leading-6 text-white/75">
                    {formatEventDate(event.event_at)}
                  </p>
                </div>

                {event.place && (
                  <div className="mt-3 flex items-start gap-3">
                    <MapPinIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
                    <p className="text-sm leading-6 break-words text-white/75">
                      {event.place}
                    </p>
                  </div>
                )}
              </aside>
            </div>
          </section>

          {/* Description et informations pratiques */}
          <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section
              aria-labelledby="event-description-title"
              className="rounded-[24px] border border-border bg-surface-raised p-6 shadow-sm sm:p-8"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-accent-text uppercase">
                À propos
              </p>
              <h2
                id="event-description-title"
                className="mt-3 font-display text-2xl font-bold text-foreground sm:text-3xl"
              >
                Une action solidaire, concrètement.
              </h2>
              <p className="mt-5 text-sm leading-7 whitespace-pre-line text-muted sm:text-base">
                {event.description ||
                  'Les informations complémentaires sur cet événement seront ajoutées dès qu’elles seront disponibles.'}
              </p>
            </section>

            <section
              aria-labelledby="event-info-title"
              className="rounded-[24px] border border-border bg-surface-raised p-6 shadow-sm sm:p-7"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-accent-text uppercase">
                À retenir
              </p>
              <h2
                id="event-info-title"
                className="mt-3 font-display text-2xl font-bold text-foreground"
              >
                Informations pratiques
              </h2>
              <div className="mt-5 space-y-3">
                <EventInfo
                  icon={<CalendarIcon className="size-5" />}
                  label="Date et heure"
                  value={formatEventDate(event.event_at)}
                />
                <EventInfo
                  icon={<MapPinIcon className="size-5" />}
                  label="Lieu"
                  value={event.place || 'Lieu à préciser'}
                />
                {event.expected_donation_types && (
                  <EventInfo
                    icon={<PackageIcon className="size-5" />}
                    label="Type de don recherché"
                    value={formatEventDonationType(event.expected_donation_types)}
                  />
                )}
                {goal !== null && Number.isFinite(goal) && (
                  <EventInfo
                    icon={<CoinsIcon className="size-5" />}
                    label="Objectif de l'événement"
                    value={formatAmount(goal)}
                  />
                )}
              </div>
            </section>
          </div>

          {/* Missions associées à l'événement */}
          <section
            aria-labelledby="event-missions-title"
            className="mt-12"
          >
            {/* En-tête et statistiques */}
            <div className="relative overflow-hidden rounded-[28px] bg-deep p-6 sm:p-9">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_90%_10%,rgba(164,120,250,0.2),transparent_38%),radial-gradient(circle_at_5%_100%,rgba(255,107,74,0.18),transparent_35%)]"
              />

              <div className="relative">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold tracking-wider text-white/80 uppercase">
                    Engagement bénévole
                  </span>
                  <span className="rounded-full bg-primary/15 px-3 py-1.5 text-xs font-bold text-primary">
                    {missionStats.all} mission{missionStats.all > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2
                      id="event-missions-title"
                      className="font-display text-3xl font-bold text-white sm:text-4xl"
                    >
                      Participez à l'action
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-7 text-white/65">
                      Découvrez les missions associées à cet événement et trouvez
                      comment mettre votre énergie et vos compétences au service
                      de cette initiative solidaire.
                    </p>
                  </div>

                  <Link
                    to="/missions"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                  >
                    Explorer les missions
                    <ActionArrow />
                  </Link>
                </div>

                <div className="mt-8 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                    <p className="text-2xl font-bold text-white">
                      {missionStats.all}
                    </p>
                    <p className="mt-1 text-xs font-medium text-white/55">
                      Toutes
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                    <p className="text-2xl font-bold text-primary">
                      {missionStats.upcoming}
                    </p>
                    <p className="mt-1 text-xs font-medium text-white/55">
                      À venir
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                    <p className="text-2xl font-bold text-white/65">
                      {missionStats.finished}
                    </p>
                    <p className="mt-1 text-xs font-medium text-white/55">
                      Terminées
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recherche et filtres */}
            <div className="mt-7 rounded-[24px] border border-border bg-surface-raised p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-5"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.35-4.35" />
                    </svg>
                  </span>

                  <input
                    type="search"
                    value={missionSearch}
                    onChange={(event) => setMissionSearch(event.target.value)}
                    placeholder="Rechercher une mission, un lieu, une compétence..."
                    aria-label="Rechercher une mission"
                    className="min-h-12 w-full rounded-xl border border-border bg-surface py-3 pr-4 pl-12 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMissionFilter('all')}
                    aria-pressed={missionFilter === 'all'}
                    className={`min-h-10 rounded-full px-4 text-sm font-bold transition ${missionFilter === 'all'
                      ? 'bg-deep text-white'
                      : 'border border-border bg-surface text-muted hover:text-foreground'
                      }`}
                  >
                    Toutes
                  </button>

                  <button
                    type="button"
                    onClick={() => setMissionFilter('upcoming')}
                    aria-pressed={missionFilter === 'upcoming'}
                    className={`min-h-10 rounded-full px-4 text-sm font-bold transition ${missionFilter === 'upcoming'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-surface text-muted hover:text-foreground'
                      }`}
                  >
                    À venir
                  </button>

                  <button
                    type="button"
                    onClick={() => setMissionFilter('finished')}
                    aria-pressed={missionFilter === 'finished'}
                    className={`min-h-10 rounded-full px-4 text-sm font-bold transition ${missionFilter === 'finished'
                      ? 'bg-deep text-white'
                      : 'border border-border bg-surface text-muted hover:text-foreground'
                      }`}
                  >
                    Terminées
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-sm text-muted">
                  <span className="font-bold text-foreground">
                    {filteredMissions.length}
                  </span>{' '}
                  résultat{filteredMissions.length > 1 ? 's' : ''}
                </p>

                <label className="flex items-center gap-2 text-sm font-medium text-muted">
                  Trier par
                  <select
                    value={missionSort}
                    onChange={(event) =>
                      setMissionSort(event.target.value as MissionSort)
                    }
                    className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-foreground outline-none focus:border-primary"
                  >
                    <option value="nearest">Date la plus proche</option>
                    <option value="furthest">Date la plus éloignée</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Chargement */}
            {missionsLoading ? (
              <div
                role="status"
                aria-label="Chargement des missions"
                aria-busy="true"
                className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
              >
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6"
                  >
                    <Skeleton className="h-4 w-32 rounded-full" />
                    <Skeleton className="h-7 w-3/4 rounded-lg" />
                    <Skeleton className="h-4 w-full rounded-full" />
                    <Skeleton className="h-4 w-5/6 rounded-full" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                  </div>
                ))}
              </div>
            ) : missionsError ? (
              <div className="mt-7 rounded-[24px] border border-border bg-surface-raised p-8 text-center">
                <p role="alert" className="text-sm text-danger">
                  Impossible de charger les missions associées à cet événement.
                </p>
                <button
                  type="button"
                  onClick={() => setMissionsRetry((retry) => retry + 1)}
                  className="mt-4 text-sm font-bold text-primary hover:text-primary-hover"
                >
                  Réessayer
                </button>
              </div>
            ) : filteredMissions.length === 0 ? (
              <div className="mt-7 rounded-[24px] border border-border bg-surface-raised px-6 py-12 text-center">
                <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-accent-text">
                  <HandHeartIcon className="size-7" />
                </span>

                <h3 className="mt-5 font-display text-xl font-bold text-foreground">
                  {missions.length === 0
                    ? 'Aucune mission associée'
                    : 'Aucun résultat trouvé'}
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  {missions.length === 0
                    ? "Aucune mission n'est actuellement associée à cet événement."
                    : 'Essayez de modifier votre recherche ou vos filtres pour retrouver une mission.'}
                </p>

                {missions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMissionSearch('')
                      setMissionFilter('all')
                    }}
                    className="mt-5 text-sm font-bold text-primary hover:text-primary-hover"
                  >
                    Réinitialiser les filtres
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-9 space-y-10">
                {/* Missions à venir */}
                {upcomingMissions.length > 0 && (
                  <section aria-labelledby="upcoming-missions-title">
                    <div className="mb-5 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="size-2.5 rounded-full bg-primary" />
                          <h3
                            id="upcoming-missions-title"
                            className="font-display text-xl font-bold text-foreground sm:text-2xl"
                          >
                            Missions à venir
                          </h3>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          Les missions auxquelles vous pouvez encore participer.
                        </p>
                      </div>

                      <span className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-bold text-accent-text">
                        {upcomingMissions.length}
                      </span>
                    </div>

                    <div className="grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {upcomingMissions.map((mission) => (
                        <MissionCard
                          key={mission.id_mission}
                          mission={mission}
                          isAuthenticated={isAuthenticated}
                          isVolunteer={isVolunteer}
                          signIns={signIns}
                          signInsLoading={authLoading || signInsLoading}
                          signInsError={signInsError}
                          isRegistering={
                            registeringMissionId === mission.id_mission
                          }
                          feedback={registrationFeedback[mission.id_mission]}
                          onRegister={handleRegister}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Missions terminées */}
                {finishedMissions.length > 0 && (
                  <section aria-labelledby="finished-missions-title">
                    <div className="mb-5 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="size-2.5 rounded-full bg-muted" />
                          <h3
                            id="finished-missions-title"
                            className="font-display text-xl font-bold text-foreground sm:text-2xl"
                          >
                            Missions terminées
                          </h3>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          Retrouvez les missions déjà réalisées ou clôturées.
                        </p>
                      </div>

                      <span className="rounded-full bg-surface-sunken px-3 py-1.5 text-xs font-bold text-muted">
                        {finishedMissions.length}
                      </span>
                    </div>

                    <div className="grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {finishedMissions.map((mission) => (
                        <MissionCard
                          key={mission.id_mission}
                          mission={mission}
                          isAuthenticated={isAuthenticated}
                          isVolunteer={isVolunteer}
                          signIns={signIns}
                          signInsLoading={authLoading || signInsLoading}
                          signInsError={signInsError}
                          isRegistering={
                            registeringMissionId === mission.id_mission
                          }
                          feedback={registrationFeedback[mission.id_mission]}
                          onRegister={handleRegister}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </section>

          {/* Campagne associée */}
          {campaign && (
            <section
              aria-labelledby="event-campaign-title"
              className="mt-7 flex flex-col gap-5 rounded-[24px] border border-primary/20 bg-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface-raised text-accent-text">
                  <HandHeartIcon className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-accent-text uppercase">
                    Campagne associée
                  </p>
                  <h2
                    id="event-campaign-title"
                    className="mt-1 font-display text-xl font-bold text-foreground"
                  >
                    {campaign.title}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Cet événement contribue à cette campagne.
                  </p>
                </div>
              </div>

              <Link
                to={`/campagnes/${campaign.id_campaign}`}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-primary/20 bg-surface-raised px-5 text-sm font-bold text-accent-text transition hover:border-primary sm:self-center"
              >
                Voir la campagne
                <ActionArrow />
              </Link>
            </section>
          )}
        </div>
      </main>
    </PublicLayout>
  )
}
