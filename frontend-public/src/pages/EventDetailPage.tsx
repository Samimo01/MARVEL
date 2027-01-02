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

type RegistrationFeedback = {
  message: string
  isSuccess: boolean
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

function formatMissionDate(value: string | null): string {
  if (!value) return 'Date à préciser'

  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    return 'Date à préciser'
  }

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
      <div className="w-full space-y-8 px-4 pt-28 pb-20 sm:px-8 lg:px-12">
        <div
          role="status"
          aria-label="Chargement de l'événement"
          aria-busy="true"
          className="space-y-8"
        >
          <Skeleton className="h-4 w-56 rounded-full" />

          <section className="grid min-h-[360px] gap-8 rounded-[32px] bg-deep p-8 lg:grid-cols-[1fr_340px] lg:p-14">
            <div className="space-y-6">
              <Skeleton tone="inverse" className="h-8 w-48 rounded-full" />
              <Skeleton tone="inverse" className="h-14 w-full max-w-2xl rounded-xl" />
              <Skeleton tone="inverse" className="h-5 w-full max-w-xl rounded-full" />
              <Skeleton tone="inverse" className="h-12 w-48 rounded-full" />
            </div>
            <Skeleton tone="inverse" className="h-64 w-full rounded-3xl" />
          </section>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-28 rounded-2xl" />
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-80 rounded-3xl" />
            ))}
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
    <div className="flex min-w-0 items-start gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-accent-text">
        {icon}
      </span>

      <div className="min-w-0">
        <p className="text-xs font-bold tracking-[0.12em] text-muted uppercase">
          {label}
        </p>
        <p className="mt-2 text-sm leading-6 font-semibold break-words text-foreground">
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
  feedback?: RegistrationFeedback
  onRegister: (mission: PublicMission) => void
}) {
  const finished = isMissionFinished(mission)

  const registration = signIns.find(
    (item) =>
      item.sign_in.id_mission === mission.id_mission &&
      !item.sign_in.is_canceled,
  )

  const skills =
    mission.required_skills.length > 0
      ? mission.required_skills
      : []

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-[26px] border bg-surface-raised transition duration-300 ${finished
        ? 'border-border'
        : 'border-border hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-deep/5'
        }`}
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold tracking-[0.14em] text-muted uppercase">
            Mission bénévole
          </span>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${finished
              ? 'bg-surface-sunken text-muted'
              : 'bg-primary-soft text-accent-text'
              }`}
          >
            {finished ? 'Terminée' : 'À venir'}
          </span>
        </div>

        <h3 className="mt-5 font-display text-xl leading-snug font-bold text-foreground sm:text-2xl">
          {mission.title}
        </h3>

        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-3">
            <CalendarIcon className="mt-0.5 size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted uppercase">
                Date de début
              </p>
              <p className="mt-1 text-sm leading-6 font-medium text-foreground">
                {formatMissionDate(mission.start_at)}
              </p>
            </div>
          </div>

          {mission.finish_at && (
            <div className="flex items-start gap-3">
              <CalendarIcon className="mt-0.5 size-5 shrink-0 text-muted" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-muted uppercase">
                  Date de fin
                </p>
                <p className="mt-1 text-sm leading-6 font-medium text-foreground">
                  {formatMissionDate(mission.finish_at)}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            <MapPinIcon className="mt-0.5 size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted uppercase">
                Lieu
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {mission.place || 'Lieu à préciser'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CoinsIcon className="mt-0.5 size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted uppercase">
                Places disponibles
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {mission.remaining_seats === null
                  ? 'Non limitées'
                  : `${mission.remaining_seats} place${mission.remaining_seats > 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <p className="text-xs font-bold tracking-wider text-muted uppercase">
            Compétences recherchées
          </p>

          {skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg bg-surface-sunken px-3 py-1.5 text-xs font-semibold text-muted"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Aucune compétence spécifique requise.
            </p>
          )}
        </div>
      </div>

      <div className="mt-auto bg-surface-sunken/50 p-6 sm:px-7">
        {feedback && (
          <p
            role={feedback.isSuccess ? 'status' : 'alert'}
            className={`mb-3 text-sm font-medium ${feedback.isSuccess ? 'text-success' : 'text-danger'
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
          <p className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-accent-text">
            {registration.sign_in.is_validated
              ? 'Vous êtes inscrit à cette mission.'
              : "Votre inscription n'a pas pu être confirmée : la mission est complète."}
          </p>
        ) : !isAuthenticated ? (
          <Link
            to="/auth?mode=register"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
          >
            Créer un compte pour participer
            <ActionArrow />
          </Link>
        ) : !isVolunteer ? (
          <Link
            to="/missions"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-soft px-5 text-sm font-bold text-accent-text transition hover:bg-primary/10"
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

function MissionStat({
  label,
  value,
  variant,
}: {
  label: string
  value: number
  variant: 'light' | 'primary' | 'muted'
}) {
  const valueStyle = {
    light: 'text-white',
    primary: 'text-primary',
    muted: 'text-white/55',
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 sm:p-5">
      <p className={`font-display text-3xl font-bold sm:text-4xl ${valueStyle[variant]}`}>
        {value}
      </p>
      <p className="mt-2 text-xs font-semibold text-white/55 sm:text-sm">
        {label}
      </p>
    </div>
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
    Record<string, RegistrationFeedback>
  >({})

  // Chargement de l'événement et de sa campagne.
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

  // Chargement des missions associées à l'événement.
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

  // Chargement des inscriptions du bénévole.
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

  // Statistiques.
  const missionStats = useMemo(() => {
    const finished = missions.filter(isMissionFinished)
    const upcoming = missions.filter(
      (mission) => !isMissionFinished(mission),
    )

    return {
      all: missions.length,
      upcoming: upcoming.length,
      finished: finished.length,
    }
  }, [missions])

  // Recherche, filtres et tri.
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
          ...(mission.required_skills ?? []),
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
        <main className="flex min-h-[75vh] w-full items-center justify-center bg-surface px-5 pt-24">
          <div className="w-full max-w-xl rounded-[28px] border border-border bg-surface-raised p-8 text-center shadow-sm sm:p-12">
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary-soft font-display text-3xl font-bold text-primary">
              !
            </span>

            <h1 className="mt-6 font-display text-3xl font-bold text-foreground">
              Événement introuvable
            </h1>

            <p className="mt-3 text-sm leading-7 text-muted">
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
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-border px-6 text-sm font-bold text-foreground transition hover:border-primary"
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
  const eventTime = event.event_at
    ? new Date(event.event_at).getTime()
    : NaN

  const canDonate =
    !Number.isFinite(eventTime) || eventTime >= CURRENT_TIME

  const dateParts = getEventDateParts(event.event_at)
  const goal = event.goal === null ? null : Number(event.goal)
  const donationUrl = `/don?campaign=${encodeURIComponent(event.id_campaign)}`

  return (
    <PublicLayout fullWidth>
      <main className="min-h-screen w-full overflow-hidden bg-surface">
        {/* HERO */}
        <section className="relative isolate w-full overflow-hidden bg-deep">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_8%_15%,rgba(255,107,74,0.24),transparent_35%),radial-gradient(circle_at_90%_85%,rgba(164,120,250,0.24),transparent_38%)]"
          />

          <div className="relative w-full px-5 pt-28 pb-12 sm:px-8 sm:pt-32 sm:pb-16 lg:px-14 lg:pb-20 xl:px-20">
            <nav
              aria-label="Fil d'Ariane"
              className="mb-10 flex items-center gap-2 text-sm text-white/50"
            >
              <Link
                to="/evenements"
                className="transition hover:text-white"
              >
                Événements
              </Link>
              <span>/</span>
              <span className="truncate text-white/85" aria-current="page">
                {event.title}
              </span>
            </nav>

            <div className="grid items-center gap-12 xl:grid-cols-[minmax(0,1fr)_400px]">
              <div className="max-w-5xl">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold tracking-[0.12em] text-white/80 uppercase">
                    <HandHeartIcon className="size-4 text-primary" />
                    Événement solidaire
                  </span>

                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${status.style}`}
                  >
                    <span className={`size-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>

                <h1 className="mt-8 max-w-5xl font-display text-4xl leading-[1.08] font-bold tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-7xl">
                  {event.title}
                </h1>

                <p className="mt-7 max-w-3xl text-base leading-8 text-white/65 sm:text-lg">
                  {event.description ||
                    'Découvrez cet événement solidaire et participez à une initiative qui fait la différence.'}
                </p>

                <div className="mt-9 flex flex-wrap gap-3">
                  {canDonate && (
                    <Link
                      to={donationUrl}
                      className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-hover"
                    >
                      Soutenir cet événement
                      <ActionArrow />
                    </Link>
                  )}

                  <a
                    href="#missions"
                    className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full border border-white/20 bg-white/5 px-7 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Découvrir les missions
                    <span aria-hidden="true">↓</span>
                  </a>
                </div>
              </div>

              {/* CARTE DATE */}
              <aside className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.07] p-7 text-white shadow-2xl backdrop-blur-sm sm:p-9">
                <div
                  aria-hidden="true"
                  className="absolute -top-20 -right-20 size-56 rounded-full bg-primary/10 blur-3xl"
                />

                <div className="relative">
                  <p className="text-xs font-bold tracking-[0.18em] text-white/45 uppercase">
                    Le rendez-vous
                  </p>

                  {dateParts ? (
                    <div className="mt-7 flex items-end gap-5">
                      <span className="font-display text-8xl leading-none font-bold tracking-tighter text-white">
                        {dateParts.day}
                      </span>

                      <div className="pb-2">
                        <p className="font-display text-2xl font-bold text-white capitalize">
                          {dateParts.month}
                        </p>
                        <p className="mt-1 text-sm text-white/50">
                          {dateParts.year}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-7 font-display text-3xl font-bold">
                      Date à confirmer
                    </p>
                  )}

                  <div className="mt-8 space-y-5 border-t border-white/10 pt-6">
                    <div className="flex items-start gap-4">
                      <CalendarIcon className="mt-0.5 size-5 shrink-0 text-primary" />
                      <div>
                        <p className="text-xs font-bold text-white/45 uppercase">
                          Date et heure
                        </p>
                        <p className="mt-1 text-sm leading-6 text-white/85">
                          {formatEventDate(event.event_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <MapPinIcon className="mt-0.5 size-5 shrink-0 text-secondary" />
                      <div>
                        <p className="text-xs font-bold text-white/45 uppercase">
                          Lieu
                        </p>
                        <p className="mt-1 text-sm leading-6 text-white/85">
                          {event.place || 'Lieu à préciser'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* INFORMATIONS PRATIQUES */}
        <section className="relative z-10 w-full px-5 sm:px-8 lg:px-14 xl:px-20">
          <div className="-mt-1 grid grid-cols-1 gap-px overflow-hidden rounded-[24px] border border-border bg-border shadow-sm sm:grid-cols-2 xl:grid-cols-4">
            <div className="bg-surface-raised p-6 sm:p-7">
              <EventInfo
                icon={<CalendarIcon className="size-5" />}
                label="Date de l'événement"
                value={formatEventDate(event.event_at)}
              />
            </div>

            <div className="bg-surface-raised p-6 sm:p-7">
              <EventInfo
                icon={<MapPinIcon className="size-5" />}
                label="Lieu de rencontre"
                value={event.place || 'Lieu à préciser'}
              />
            </div>

            <div className="bg-surface-raised p-6 sm:p-7">
              <EventInfo
                icon={<PackageIcon className="size-5" />}
                label="Type de don recherché"
                value={
                  event.expected_donation_types
                    ? formatEventDonationType(event.expected_donation_types)
                    : 'Non précisé'
                }
              />
            </div>

            <div className="bg-surface-raised p-6 sm:p-7">
              <EventInfo
                icon={<CoinsIcon className="size-5" />}
                label="Objectif de collecte"
                value={
                  goal !== null && Number.isFinite(goal)
                    ? formatAmount(goal)
                    : 'Non défini'
                }
              />
            </div>
          </div>
        </section>

        {/* PRÉSENTATION DE L'ÉVÉNEMENT */}
        <section className="w-full px-5 pt-16 sm:px-8 sm:pt-20 lg:px-14 xl:px-20">
          <div className="grid gap-10 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.7fr)] xl:gap-16">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-accent-text uppercase">
                À propos de l'événement
              </p>

              <h2 className="mt-4 max-w-4xl font-display text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Une initiative collective pour un impact concret.
              </h2>

              <p className="mt-7 max-w-4xl text-base leading-8 whitespace-pre-line text-muted">
                {event.description ||
                  'Les informations complémentaires sur cet événement seront ajoutées prochainement.'}
              </p>
            </div>

            <aside className="relative overflow-hidden rounded-[26px] bg-primary-soft p-7 sm:p-9">
              <div
                aria-hidden="true"
                className="absolute -right-12 -bottom-12 size-48 rounded-full bg-primary/10 blur-2xl"
              />

              <div className="relative">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-surface-raised text-accent-text shadow-sm">
                  <HandHeartIcon className="size-7" />
                </span>

                <h3 className="mt-6 font-display text-2xl font-bold text-foreground">
                  Chaque participation compte.
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted">
                  Que ce soit par un don, du temps ou des compétences,
                  votre contribution aide à faire avancer cette initiative.
                </p>

                <a
                  href="#missions"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-accent-text transition hover:gap-3"
                >
                  Trouver une mission
                  <ActionArrow />
                </a>
              </div>
            </aside>
          </div>
        </section>

        {/* MISSIONS */}
        <section
          id="missions"
          aria-labelledby="event-missions-title"
          className="mt-20 w-full scroll-mt-24 bg-surface-sunken/50 px-5 py-16 sm:px-8 sm:py-20 lg:px-14 xl:px-20"
        >
          <div className="w-full">
            {/* EN-TÊTE MISSIONS */}
            <div className="relative overflow-hidden rounded-[30px] bg-deep p-7 sm:p-10 lg:p-12">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_95%_10%,rgba(164,120,250,0.2),transparent_35%),radial-gradient(circle_at_0%_100%,rgba(255,107,74,0.2),transparent_35%)]"
              />

              <div className="relative grid gap-10 xl:grid-cols-[minmax(0,1fr)_440px] xl:items-end">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold tracking-[0.14em] text-white/70 uppercase">
                    <HandHeartIcon className="size-4 text-primary" />
                    Engagement bénévole
                  </span>

                  <h2
                    id="event-missions-title"
                    className="mt-7 max-w-3xl font-display text-3xl leading-tight font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
                  >
                    Passez de l'envie à l'action.
                  </h2>

                  <p className="mt-5 max-w-2xl text-sm leading-7 text-white/60 sm:text-base">
                    Retrouvez toutes les missions liées à cet événement.
                    Consultez les disponibilités, découvrez les compétences
                    recherchées et choisissez comment vous engager.
                  </p>

                  <Link
                    to="/missions"
                    className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                  >
                    Voir toutes les missions
                    <ActionArrow />
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <MissionStat
                    label="Toutes les missions"
                    value={missionStats.all}
                    variant="light"
                  />
                  <MissionStat
                    label="Missions à venir"
                    value={missionStats.upcoming}
                    variant="primary"
                  />
                  <MissionStat
                    label="Missions terminées"
                    value={missionStats.finished}
                    variant="muted"
                  />
                </div>
              </div>
            </div>

            {/* BARRE DE RECHERCHE ET FILTRES */}
            <div className="mt-8 rounded-[24px] border border-border bg-surface-raised p-5 shadow-sm sm:p-7">
              <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <div className="relative w-full xl:max-w-xl">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>

                  <input
                    type="search"
                    value={missionSearch}
                    onChange={(event) => setMissionSearch(event.target.value)}
                    placeholder="Rechercher par mission, lieu ou compétence..."
                    aria-label="Rechercher une mission"
                    className="min-h-13 w-full rounded-xl border border-border bg-surface py-3 pr-4 pl-12 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {([
                    ['all', 'Toutes'],
                    ['upcoming', 'À venir'],
                    ['finished', 'Terminées'],
                  ] as const).map(([value, label]) => {
                    const active = missionFilter === value

                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setMissionFilter(value)}
                        aria-pressed={active}
                        className={`min-h-11 rounded-xl px-5 text-sm font-bold transition ${active
                          ? 'bg-deep text-white shadow-sm'
                          : 'border border-border bg-surface text-muted hover:border-primary/40 hover:text-foreground'
                          }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                <p className="text-sm text-muted">
                  <strong className="text-foreground">
                    {filteredMissions.length}
                  </strong>{' '}
                  mission{filteredMissions.length > 1 ? 's' : ''} trouvée
                  {filteredMissions.length > 1 ? 's' : ''}
                </p>

                <label className="flex items-center gap-3 text-sm font-medium text-muted">
                  Trier par
                  <select
                    value={missionSort}
                    onChange={(event) =>
                      setMissionSort(event.target.value as MissionSort)
                    }
                    className="min-h-11 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground outline-none focus:border-primary"
                  >
                    <option value="nearest">Date la plus proche</option>
                    <option value="furthest">Date la plus éloignée</option>
                  </select>
                </label>
              </div>
            </div>

            {/* CHARGEMENT */}
            {missionsLoading ? (
              <div
                role="status"
                aria-label="Chargement des missions"
                aria-busy="true"
                className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3"
              >
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="space-y-5 rounded-[26px] border border-border bg-surface-raised p-7"
                  >
                    <Skeleton className="h-5 w-32 rounded-full" />
                    <Skeleton className="h-8 w-3/4 rounded-lg" />
                    <Skeleton className="h-4 w-full rounded-full" />
                    <Skeleton className="h-4 w-5/6 rounded-full" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                  </div>
                ))}
              </div>
            ) : missionsError ? (
              <div className="mt-8 rounded-[26px] border border-border bg-surface-raised p-10 text-center">
                <p role="alert" className="text-sm text-danger">
                  Impossible de charger les missions associées à cet événement.
                </p>

                <button
                  type="button"
                  onClick={() => setMissionsRetry((retry) => retry + 1)}
                  className="mt-5 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                >
                  Réessayer
                </button>
              </div>
            ) : filteredMissions.length === 0 ? (
              <div className="mt-8 rounded-[26px] border border-border bg-surface-raised px-6 py-16 text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary-soft text-accent-text">
                  <HandHeartIcon className="size-8" />
                </span>

                <h3 className="mt-6 font-display text-2xl font-bold text-foreground">
                  {missions.length === 0
                    ? 'Aucune mission associée'
                    : 'Aucune mission trouvée'}
                </h3>

                <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted">
                  {missions.length === 0
                    ? "Aucune mission n'est actuellement associée à cet événement."
                    : 'Aucun résultat ne correspond à votre recherche. Essayez de modifier les filtres.'}
                </p>

                {missions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMissionSearch('')
                      setMissionFilter('all')
                    }}
                    className="mt-6 text-sm font-bold text-accent-text hover:underline"
                  >
                    Réinitialiser la recherche
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-12 space-y-14">
                {/* MISSIONS À VENIR */}
                {upcomingMissions.length > 0 && (
                  <section aria-labelledby="upcoming-missions-title">
                    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="size-3 rounded-full bg-primary shadow-[0_0_0_5px_rgba(255,107,74,0.12)]" />
                          <h3
                            id="upcoming-missions-title"
                            className="font-display text-2xl font-bold text-foreground sm:text-3xl"
                          >
                            Missions à venir
                          </h3>
                        </div>

                        <p className="mt-3 text-sm text-muted">
                          Les opportunités auxquelles vous pouvez encore participer.
                        </p>
                      </div>

                      <span className="rounded-full bg-primary-soft px-4 py-2 text-sm font-bold text-accent-text">
                        {upcomingMissions.length} disponible
                        {upcomingMissions.length > 1 ? 's' : ''}
                      </span>
                    </div>

                    <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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

                {/* MISSIONS TERMINÉES */}
                {finishedMissions.length > 0 && (
                  <section
                    aria-labelledby="finished-missions-title"
                    className="border-t border-border pt-12"
                  >
                    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="size-3 rounded-full bg-muted" />
                          <h3
                            id="finished-missions-title"
                            className="font-display text-2xl font-bold text-foreground sm:text-3xl"
                          >
                            Missions terminées
                          </h3>
                        </div>

                        <p className="mt-3 text-sm text-muted">
                          Retrouvez les actions déjà réalisées ou clôturées.
                        </p>
                      </div>

                      <span className="rounded-full bg-surface-sunken px-4 py-2 text-sm font-bold text-muted">
                        {finishedMissions.length} terminée
                        {finishedMissions.length > 1 ? 's' : ''}
                      </span>
                    </div>

                    <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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
          </div>
        </section>

        {/* CAMPAGNE ASSOCIÉE */}
        {campaign && (
          <section className="w-full px-5 py-16 sm:px-8 sm:py-20 lg:px-14 xl:px-20">
            <div className="relative overflow-hidden rounded-[30px] border border-primary/20 bg-primary-soft p-7 sm:p-10 lg:p-12">
              <div
                aria-hidden="true"
                className="absolute -top-24 -right-16 size-80 rounded-full bg-primary/10 blur-3xl"
              />

              <div className="relative flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex items-start gap-5">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface-raised text-accent-text shadow-sm sm:size-16">
                    <HandHeartIcon className="size-7 sm:size-8" />
                  </span>

                  <div>
                    <p className="text-xs font-bold tracking-[0.18em] text-accent-text uppercase">
                      Campagne associée
                    </p>

                    <h2 className="mt-3 font-display text-2xl font-bold text-foreground sm:text-3xl">
                      {campaign.title}
                    </h2>

                    <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                      Cet événement contribue à cette campagne. Découvrez
                      son objectif et les différentes façons de la soutenir.
                    </p>
                  </div>
                </div>

                <Link
                  to={`/campagnes/${campaign.id_campaign}`}
                  className="inline-flex min-h-13 shrink-0 items-center justify-center gap-3 self-start rounded-full bg-deep px-7 text-sm font-bold text-white transition hover:bg-deep/90 xl:self-center"
                >
                  Découvrir la campagne
                  <ActionArrow />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* RETOUR AUX ÉVÉNEMENTS */}
        <div className="w-full border-t border-border px-5 py-8 sm:px-8 lg:px-14 xl:px-20">
          <Link
            to="/evenements"
            className="inline-flex items-center gap-3 text-sm font-bold text-muted transition hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            Retour au catalogue des événements
          </Link>
        </div>
      </main>
    </PublicLayout>
  )
}