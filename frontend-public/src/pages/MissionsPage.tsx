import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import Button from '@/components/ui/Button.tsx'
import {
  fetchMyMissionSignIns,
  fetchPublicMissions,
  registerForMission,
} from '@/features/volunteers/api.ts'
import type {
  PublicMission,
  VolunteerMissionSignIn,
} from '@/features/volunteers/types.ts'
import { createVolunteerRequest, fetchMyRequests } from '@/features/requests/api.ts'
import type {
  VolunteerRequestResponse,
  VolunteerRequestSummary,
} from '@/features/requests/types.ts'
import { useAuth } from '@/features/auth/useAuth.ts'
import { useAsync } from '@/hooks/useAsync.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'

type ApplicationState =
  | 'checking'
  | 'none'
  | 'pending'
  | 'incomplete'
  | 'approved'
  | 'error'

type MissionFilter = 'all' | 'upcoming' | 'past' | 'undated'
type SortOption = 'nearest' | 'farthest'

type MissionStatistics = {
  upcoming: number
  past: number
  undated: number
}

const EMPTY_MISSIONS: PublicMission[] = []

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

function isMissionFinished(
  mission: PublicMission,
  now = Date.now(),
): boolean {
  const finishDate = mission.finish_at
    ? new Date(mission.finish_at).getTime()
    : null

  const isFinishedByDate =
    finishDate !== null &&
    Number.isFinite(finishDate) &&
    finishDate <= now

  const normalizedStatus = mission.status.trim().toLowerCase()

  const isFinishedByStatus = [
    'complete',
    'completed',
    'finished',
  ].includes(normalizedStatus)

  return isFinishedByDate || isFinishedByStatus
}

function isMissionCanceled(mission: PublicMission): boolean {
  const normalizedStatus = mission.status.trim().toLowerCase()

  return ['canceled', 'cancelled'].includes(normalizedStatus)
}

function getMissionCategory(
  mission: PublicMission,
  now = Date.now(),
): MissionFilter {
  if (isMissionFinished(mission, now)) return 'past'

  if (!mission.start_at) return 'undated'

  const startDate = new Date(mission.start_at).getTime()

  if (!Number.isFinite(startDate)) return 'undated'

  return startDate >= now ? 'upcoming' : 'past'
}

function formatShortDate(value: string | null): string {
  if (!value) return 'Date à préciser'

  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) return 'Date à préciser'

  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function getMissionStatusLabel(mission: PublicMission): string {
  if (isMissionCanceled(mission)) return 'Annulée'

  if (isMissionFinished(mission)) return 'Terminée'

  if (mission.status !== 'Published') {
    const labels: Record<string, string> = {
      Draft: 'Brouillon',
      Completed: 'Terminée',
      Complete: 'Terminée',
      Finished: 'Terminée',
      Cancelled: 'Annulée',
      Canceled: 'Annulée',
      In_progress: 'En cours',
    }

    return labels[mission.status] ?? 'Indisponible'
  }

  const category = getMissionCategory(mission)

  if (category === 'past') return 'Terminée'
  if (category === 'undated') return 'Date à confirmer'

  return 'À venir'
}

function getMissionStatusStyle(mission: PublicMission): string {
  if (isMissionCanceled(mission) || isMissionFinished(mission)) {
    return 'border-border bg-surface-alt text-muted'
  }

  if (mission.status !== 'Published') {
    return 'border-border bg-surface-alt text-muted'
  }

  const category = getMissionCategory(mission)

  if (category === 'upcoming') {
    return 'border-success/20 bg-success/10 text-success'
  }

  if (category === 'past') {
    return 'border-border bg-surface-alt text-muted'
  }

  return 'border-warning/20 bg-warning/10 text-foreground'
}

function MissionHero({
  statistics,
  total,
}: {
  statistics: MissionStatistics
  total: number
}) {
  return (
    <section className="relative isolate flex min-h-[470px] items-center overflow-hidden rounded-b-[32px] bg-[#171322] text-white sm:min-h-[500px]">
      <img
        src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=2000&q=80"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#171322]/95 via-[#171322]/80 to-[#171322]/35"
      />

      <div className="mx-auto grid w-full max-w-[1400px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_300px] lg:px-10">
        <div className="max-w-[780px]">
          <nav
            aria-label="Fil d’Ariane"
            className="mb-6 flex items-center gap-2 text-xs font-medium text-white/70"
          >
            <Link to="/" className="transition hover:text-white">
              Accueil
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-white">
              Missions bénévoles
            </span>
          </nav>

          <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
            Agir ensemble, concrètement
          </p>

          <h1 className="mt-4 max-w-[760px] font-display text-[clamp(2.8rem,6vw,4.5rem)] leading-[1.04] font-extrabold tracking-[-.035em]">
            Chaque geste compte.
            <span className="mt-1 block text-champagne">
              Chaque mission aussi.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            Découvrez les missions proposées par MARVEL, trouvez celle qui
            correspond à vos disponibilités et participez à nos actions solidaires.
          </p>

          <a
            href="#mission-results"
            className="group mt-7 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-[0_10px_26px_rgba(255,107,74,.26)] transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover"
          >
            Découvrir les missions
            <ActionArrow />
          </a>
        </div>

        <aside
          aria-label="Statistiques des missions"
          className="rounded-[26px] border border-white/20 bg-white/10 p-5 shadow-[0_18px_50px_rgba(0,0,0,.18)] backdrop-blur-xl"
        >
          <h2 className="text-xs font-bold tracking-[0.14em] text-white/65 uppercase">
            Les missions
          </h2>

          <dl className="mt-3 divide-y divide-white/15 border-y border-white/15">
            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-sm text-white/85">À venir</dt>
              <dd className="font-display text-3xl font-extrabold text-champagne">
                {statistics.upcoming}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-sm text-white/85">Terminées</dt>
              <dd className="font-display text-3xl font-extrabold text-champagne">
                {statistics.past}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-sm text-white/85">Date à confirmer</dt>
              <dd className="font-display text-3xl font-extrabold text-champagne">
                {statistics.undated}
              </dd>
            </div>
          </dl>

          <p className="mt-4 text-[11px] text-white/55">
            {total} mission(s) au total
          </p>
        </aside>
      </div>
    </section>
  )
}

function MissionCard({
  mission,
  isAuthenticated,
  isVolunteer,
  signIns,
  signInsLoading,
  signInsError,
  onRegister,
  isRegistering,
  feedback,
}: {
  mission: PublicMission
  isAuthenticated: boolean
  isVolunteer: boolean
  signIns: VolunteerMissionSignIn[]
  signInsLoading: boolean
  signInsError: string | null
  onRegister: (mission: PublicMission) => void
  isRegistering: boolean
  feedback?: { message: string; isSuccess: boolean }
}) {
  const registration = signIns.find(
    (item) =>
      item.sign_in.id_mission === mission.id_mission &&
      !item.sign_in.is_canceled,
  )

  const category = getMissionCategory(mission)
  const isPast = isMissionFinished(mission)
  const isUpcoming = category === 'upcoming' && !isPast
  const isPublished = mission.status === 'Published'
  const isCanceled = isMissionCanceled(mission)

  const skills =
    mission.required_skills.length > 0
      ? mission.required_skills
      : []

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-border bg-surface-raised shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_45px_rgba(23,20,41,.09)]">
      <div className="relative overflow-hidden bg-surface-alt px-6 pt-6 pb-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.13em] text-primary uppercase">
            <span className="size-2 rounded-full bg-primary" />
            Mission bénévole
          </span>

          <span
            className={`rounded-full border px-3 py-1.5 text-[11px] font-bold ${getMissionStatusStyle(mission)}`}
          >
            {getMissionStatusLabel(mission)}
          </span>
        </div>

        <h2 className="mt-5 min-h-[3.5rem] font-display text-xl leading-snug font-bold text-foreground transition group-hover:text-primary sm:text-2xl">
          {mission.title}
        </h2>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="size-4 text-primary"
            >
              <path
                d="M6.25 2.5v2.083M13.75 2.5v2.083M3.333 7.083h13.334M4.583 4.167h10.834c.92 0 1.666.746 1.666 1.666v9.584c0 .92-.746 1.666-1.666 1.666H4.583c-.92 0-1.666-.746-1.666-1.666V5.833c0-.92.746-1.666 1.666-1.666Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {formatShortDate(mission.start_at)}
          </span>

          {mission.place && (
            <span className="inline-flex items-center gap-2">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="size-4 text-primary"
              >
                <path
                  d="M16.25 8.333c0 4.167-6.25 9.167-6.25 9.167S3.75 12.5 3.75 8.333a6.25 6.25 0 1 1 12.5 0Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle
                  cx="10"
                  cy="8.333"
                  r="2.083"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              {mission.place}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-surface px-4 py-3">
            <p className="text-[11px] font-semibold text-muted">Début</p>
            <p className="mt-1 text-sm font-bold text-foreground">
              {formatShortDate(mission.start_at)}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface px-4 py-3">
            <p className="text-[11px] font-semibold text-muted">Fin</p>
            <p className="mt-1 text-sm font-bold text-foreground">
              {formatShortDate(mission.finish_at)}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-bold tracking-wide text-foreground uppercase">
            Lieu de la mission
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {mission.place || 'Lieu à préciser'}
          </p>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-bold tracking-wide text-foreground uppercase">
            Compétences recherchées
          </h3>

          {skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-border bg-surface-alt px-3 py-1.5 text-xs font-medium text-muted"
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

        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-muted">
              Places disponibles
            </p>
            <p className="mt-1 text-sm font-bold text-foreground">
              {mission.remaining_seats === null
                ? 'Non limitées'
                : `${mission.remaining_seats} place${mission.remaining_seats > 1 ? 's' : ''}`}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary"
          >
            <svg viewBox="0 0 20 20" fill="none" className="size-5">
              <path
                d="M10 10a3.125 3.125 0 1 0 0-6.25A3.125 3.125 0 0 0 10 10ZM4.167 16.25c.417-2.292 2.5-3.75 5.833-3.75s5.417 1.458 5.833 3.75"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </div>

        <div className="mt-auto border-t border-border pt-5">
          {feedback && (
            <p
              role={feedback.isSuccess ? 'status' : 'alert'}
              className={`mb-3 rounded-xl px-4 py-3 text-sm ${feedback.isSuccess
                ? 'bg-success/10 text-success'
                : 'bg-danger/10 text-danger'
                }`}
            >
              {feedback.message}
            </p>
          )}

          {isPast ? (
            <Button
              disabled
              variant="secondary"
              className="w-full"
            >
              Mission terminée
            </Button>
          ) : isCanceled || !isPublished ? (
            <Button
              disabled
              variant="secondary"
              className="w-full"
            >
              Mission indisponible
            </Button>
          ) : !isUpcoming ? (
            <Button
              disabled
              variant="secondary"
              className="w-full"
            >
              Date à confirmer
            </Button>
          ) : registration ? (
            <div className="rounded-xl border border-success/20 bg-success/10 px-4 py-3">
              <p className="text-sm font-bold text-success">
                {registration.sign_in.is_validated
                  ? 'Vous êtes inscrit à cette mission.'
                  : 'Votre inscription n’a pas pu être confirmée : la mission est complète.'}
              </p>
            </div>
          ) : !isAuthenticated ? (
            <Link
              to="/auth?mode=register"
              className="group/link inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-black text-primary-foreground shadow-[0_10px_25px_rgba(255,107,74,.18)] transition hover:bg-primary-hover"
            >
              Créer un compte pour participer
              <ActionArrow />
            </Link>
          ) : !isVolunteer ? (
            <p className="rounded-xl bg-surface-alt px-4 py-3 text-sm leading-relaxed text-muted">
              Une demande de bénévolat doit être acceptée avant de pouvoir
              s’inscrire à une mission.
            </p>
          ) : signInsLoading ? (
            <Button
              disabled
              className="w-full"
            >
              Vérification de vos inscriptions…
            </Button>
          ) : signInsError ? (
            <Button
              disabled
              variant="secondary"
              className="w-full"
            >
              Vérifiez vos inscriptions avant de continuer
            </Button>
          ) : mission.remaining_seats === 0 ? (
            <Button
              disabled
              variant="secondary"
              className="w-full"
            >
              Mission complète
            </Button>
          ) : (
            <Button
              className="w-full"
              onClick={() => onRegister(mission)}
              loading={isRegistering}
              disabled={isRegistering}
            >
              {isRegistering
                ? 'Inscription…'
                : 'M’inscrire à cette mission'}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

function VolunteerApplication({
  state,
  request,
  error,
  onRetry,
  onSubmit,
  onRefreshAccess,
  isSubmitting,
}: {
  state: ApplicationState
  request: VolunteerRequestSummary | null
  error: string | null
  onRetry: () => void
  onSubmit: (payload: {
    availability: string
    skills?: string
    motivations: string
  }) => Promise<void>
  onRefreshAccess: () => void
  isSubmitting: boolean
}) {
  const [availability, setAvailability] = useState('')
  const [skills, setSkills] = useState('')
  const [motivations, setMotivations] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!availability.trim() || !motivations.trim()) {
      setFormError('Indiquez vos disponibilités et vos motivations.')
      return
    }

    setFormError(null)

    await onSubmit({
      availability: availability.trim(),
      skills: skills.trim() || undefined,
      motivations: motivations.trim(),
    })
  }

  return (
    <section
      aria-labelledby="volunteer-application-title"
      className="mb-10 overflow-hidden rounded-[24px] border border-border bg-surface-raised shadow-sm"
    >
      <div className="border-b border-border bg-surface-alt px-6 py-5 sm:px-8">
        <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
          Rejoindre nos bénévoles
        </p>
        <h2
          id="volunteer-application-title"
          className="mt-2 font-display text-xl font-bold text-foreground sm:text-2xl"
        >
          Participer aux missions
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Rejoignez notre équipe et prenez part aux actions solidaires de MARVEL.
        </p>
      </div>

      <div className="p-6 sm:p-8">
        {state === 'checking' && (
          <div role="status" aria-busy="true" className="space-y-3">
            <Skeleton className="h-5 w-2/3 rounded-full" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        )}

        {state === 'error' && (
          <ErrorMessage
            message={error || 'Impossible de vérifier votre demande.'}
            retryLabel="Réessayer"
            onRetry={onRetry}
          />
        )}

        {state === 'pending' && (
          <div className="rounded-2xl border border-warning/20 bg-warning/10 p-5">
            <p className="font-bold text-foreground">
              Votre demande est en cours de traitement.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Vous pourrez vous inscrire aux missions après son acceptation.
            </p>
            {request?.reason && (
              <p className="mt-3 text-sm text-muted">
                Dernier message : {request.reason}
              </p>
            )}
          </div>
        )}

        {state === 'incomplete' && (
          <div className="rounded-2xl border border-warning/20 bg-warning/10 p-5">
            <p className="font-bold text-foreground">
              Votre demande nécessite des informations complémentaires.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Contactez l’équipe MARVEL pour mettre à jour votre dossier.
            </p>
            {request?.reason && (
              <p className="mt-3 text-sm text-muted">
                Motif : {request.reason}
              </p>
            )}
          </div>
        )}

        {state === 'approved' && (
          <div className="rounded-2xl border border-success/20 bg-success/10 p-5">
            <p className="font-bold text-success">
              Votre demande a été acceptée !
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Actualisez votre accès bénévole pour pouvoir vous inscrire aux missions.
            </p>

            <div className="mt-4">
              <Button onClick={onRefreshAccess} variant="secondary">
                Actualiser mon accès
              </Button>
            </div>

            {error && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {error}
              </p>
            )}
          </div>
        )}

        {state === 'none' && (
          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            {request?.status === 'Refuse' && (
              <div className="rounded-xl bg-surface-alt p-4 text-sm text-muted sm:col-span-2">
                Votre précédente demande n’a pas été acceptée.
                {request.reason && (
                  <span className="mt-1 block">{request.reason}</span>
                )}
              </div>
            )}

            <label className="grid gap-2 text-sm font-bold text-foreground">
              Vos disponibilités
              <textarea
                required
                value={availability}
                onChange={(event) => setAvailability(event.target.value)}
                rows={3}
                className="rounded-xl border border-border bg-surface px-4 py-3 font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="Jours, horaires ou fréquence"
              />
            </label>

            <label className="grid gap-2 text-sm font-bold text-foreground">
              Compétences ou expérience
              <textarea
                value={skills}
                onChange={(event) => setSkills(event.target.value)}
                rows={3}
                className="rounded-xl border border-border bg-surface px-4 py-3 font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="Facultatif"
              />
            </label>

            <label className="grid gap-2 text-sm font-bold text-foreground sm:col-span-2">
              Pourquoi souhaitez-vous devenir bénévole ?
              <textarea
                required
                value={motivations}
                onChange={(event) => setMotivations(event.target.value)}
                rows={3}
                className="rounded-xl border border-border bg-surface px-4 py-3 font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="Présentez brièvement vos motivations"
              />
            </label>

            {formError && (
              <p role="alert" className="text-sm text-danger sm:col-span-2">
                {formError}
              </p>
            )}

            {error && (
              <p role="alert" className="text-sm text-danger sm:col-span-2">
                {error}
              </p>
            )}

            <div className="sm:col-span-2">
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
                Envoyer ma demande de bénévolat
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

function MissionCatalogSkeleton() {
  return (
    <div
      role="status"
      aria-label="Chargement des missions"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="rounded-[24px] border border-border bg-surface-raised p-6">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="mt-4 h-12 w-full rounded-xl" />
        <div className="mt-5 flex flex-wrap gap-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-10 w-28 rounded-full" />
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="space-y-5 rounded-[24px] border border-border bg-surface-raised p-6"
          >
            <Skeleton className="h-5 w-32 rounded-full" />
            <Skeleton className="h-7 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-full rounded-full" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function MissionsPage() {
  const missionState = useAsync(fetchPublicMissions)

  const {
    isAuthenticated,
    isLoading: authLoading,
    roles,
    refreshSession,
  } = useAuth()

  const isVolunteer = roles.includes('Volunteer')

  const [signIns, setSignIns] = useState<VolunteerMissionSignIn[]>([])
  const [signInsLoading, setSignInsLoading] = useState(false)
  const [signInsError, setSignInsError] = useState<string | null>(null)
  const [signInsRetry, setSignInsRetry] = useState(0)

  const [registeringMissionId, setRegisteringMissionId] = useState<string | null>(
    null,
  )

  const [registrationFeedback, setRegistrationFeedback] = useState<
    Record<string, { message: string; isSuccess: boolean }>
  >({})

  const [applicationState, setApplicationState] =
    useState<ApplicationState>('checking')

  const [volunteerRequest, setVolunteerRequest] =
    useState<VolunteerRequestSummary | null>(null)

  const [applicationError, setApplicationError] = useState<string | null>(null)
  const [applicationRetry, setApplicationRetry] = useState(0)
  const [applicationSubmitting, setApplicationSubmitting] = useState(false)

  const [search, setSearch] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<MissionFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('nearest')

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
  }, [authLoading, isAuthenticated, isVolunteer, signInsRetry])

  useEffect(() => {
    if (authLoading) return

    if (!isAuthenticated || isVolunteer) {
      setApplicationState('none')
      setVolunteerRequest(null)
      setApplicationError(null)
      return
    }

    let active = true

    setApplicationState('checking')
    setApplicationError(null)

    fetchMyRequests()
      .then(async ({ volunteer_requests }) => {
        if (!active) return

        const latestRequest = volunteer_requests[0] ?? null
        setVolunteerRequest(latestRequest)

        if (!latestRequest) {
          setApplicationState('none')
          return
        }

        if (['Submissive', 'In_progress'].includes(latestRequest.status)) {
          setApplicationState('pending')
          return
        }

        if (latestRequest.status === 'Incomplete') {
          setApplicationState('incomplete')
          return
        }

        if (latestRequest.status === 'Accept') {
          try {
            const session = await refreshSession()

            if (!active) return

            setApplicationState(
              session?.roles.includes('Volunteer') ? 'none' : 'approved',
            )
            return
          } catch (error) {
            if (!active) return

            setApplicationError(getErrorMessage(error))
            setApplicationState('approved')
            return
          }
        }

        setApplicationState('none')
      })
      .catch((error: unknown) => {
        if (!active) return

        setApplicationError(getErrorMessage(error))
        setApplicationState('error')
      })

    return () => {
      active = false
    }
  }, [applicationRetry, authLoading, isAuthenticated, isVolunteer, refreshSession])

  const missions =
    missionState.status === 'success'
      ? missionState.data
      : EMPTY_MISSIONS

  const statistics = useMemo<MissionStatistics>(() => {
    const counts: MissionStatistics = {
      upcoming: 0,
      past: 0,
      undated: 0,
    }

    for (const mission of missions) {
      const category = getMissionCategory(mission)
      counts[category] += 1
    }

    return counts
  }, [missions])

  const filteredMissions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('fr')
    const now = Date.now()

    const filtered = missions.filter((mission) => {
      const searchableFields = [
        mission.title,
        mission.place ?? '',
        ...mission.required_skills,
      ]

      const matchesSearch =
        !normalizedSearch ||
        searchableFields.some((field) =>
          field.toLocaleLowerCase('fr').includes(normalizedSearch),
        )

      const matchesFilter =
        selectedFilter === 'all' ||
        getMissionCategory(mission, now) === selectedFilter

      return matchesSearch && matchesFilter
    })

    return [...filtered].sort((a, b) => {
      const dateA = a.start_at ? new Date(a.start_at).getTime() : NaN
      const dateB = b.start_at ? new Date(b.start_at).getTime() : NaN

      const validA = Number.isFinite(dateA)
      const validB = Number.isFinite(dateB)

      if (!validA && !validB) return 0
      if (!validA) return 1
      if (!validB) return -1

      const chronologicalOrder = dateA - dateB

      if (selectedFilter === 'past') {
        return sortBy === 'nearest'
          ? -chronologicalOrder
          : chronologicalOrder
      }

      return sortBy === 'nearest'
        ? chronologicalOrder
        : -chronologicalOrder
    })
  }, [missions, search, selectedFilter, sortBy])

  async function handleRegister(mission: PublicMission) {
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

      missionState.reload()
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

  async function handleVolunteerApplication(payload: {
    availability: string
    skills?: string
    motivations: string
  }) {
    setApplicationSubmitting(true)
    setApplicationError(null)

    try {
      const request: VolunteerRequestResponse =
        await createVolunteerRequest(payload)

      setVolunteerRequest(request)
      setApplicationState('pending')
    } catch (error) {
      setApplicationError(getErrorMessage(error))
    } finally {
      setApplicationSubmitting(false)
    }
  }

  async function handleRefreshAccess() {
    setApplicationError(null)

    try {
      const session = await refreshSession()

      if (!session?.roles.includes('Volunteer')) {
        setApplicationError(
          'Le rôle bénévole n’est pas encore disponible sur votre session.',
        )
      }
    } catch (error) {
      setApplicationError(getErrorMessage(error))
    }
  }

  const filters: {
    value: MissionFilter
    label: string
    count: number
  }[] = [
      { value: 'all', label: 'Toutes', count: missions.length },
      { value: 'upcoming', label: 'À venir', count: statistics.upcoming },
      { value: 'past', label: 'Terminées', count: statistics.past },
      { value: 'undated', label: 'Date à confirmer', count: statistics.undated },
    ]

  return (
    <PublicLayout fullWidth>
      <main className="min-h-screen w-full bg-surface pb-20">
        {missionState.status === 'loading' ? (
          <>
            <MissionHero
              statistics={{ upcoming: 0, past: 0, undated: 0 }}
              total={0}
            />
            <div className="mx-auto w-full max-w-[1400px] space-y-10 px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
              <MissionCatalogSkeleton />
            </div>
          </>
        ) : missionState.status === 'error' ? (
          <>
            <MissionHero
              statistics={{ upcoming: 0, past: 0, undated: 0 }}
              total={0}
            />
            <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 lg:px-10">
              <ErrorMessage
                message="Impossible de charger les missions. Réessayez dans un instant."
                retryLabel="Réessayer"
                onRetry={missionState.reload}
              />
            </div>
          </>
        ) : (
          <>
            <MissionHero statistics={statistics} total={missions.length} />

            <div
              id="mission-results"
              className="mx-auto w-full max-w-[1400px] scroll-mt-24 space-y-10 px-5 py-10 sm:px-8 sm:py-14 lg:px-10"
            >
              {isAuthenticated && !isVolunteer && !authLoading && (
                <VolunteerApplication
                  state={applicationState}
                  request={volunteerRequest}
                  error={applicationError}
                  onRetry={() =>
                    setApplicationRetry((retry) => retry + 1)
                  }
                  onSubmit={handleVolunteerApplication}
                  onRefreshAccess={handleRefreshAccess}
                  isSubmitting={applicationSubmitting}
                />
              )}

              {signInsError && isVolunteer && (
                <div>
                  <ErrorMessage
                    message={`Impossible de vérifier vos inscriptions : ${signInsError}`}
                    retryLabel="Réessayer"
                    onRetry={() =>
                      setSignInsRetry((retry) => retry + 1)
                    }
                  />
                </div>
              )}

              <section
                aria-label="Recherche et filtres des missions"
                className="rounded-[24px] border border-border bg-surface-raised p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                    <div>
                      <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
                        Notre catalogue
                      </p>
                      <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
                        Trouver une mission
                      </h2>
                      <p className="mt-2 text-sm text-muted">
                        Explorez les missions et trouvez celle qui vous correspond.
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="min-w-0 flex-1 xl:w-[min(34vw,420px)]">
                        <label htmlFor="mission-search" className="sr-only">
                          Rechercher une mission
                        </label>
                        <input
                          id="mission-search"
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Titre, lieu ou compétence…"
                          className="min-h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm text-foreground transition outline-none placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <label
                          htmlFor="mission-sort"
                          className="shrink-0 text-sm font-medium text-muted"
                        >
                          Trier
                        </label>

                        <div className="relative">
                          <select
                            id="mission-sort"
                            value={sortBy}
                            onChange={(event) =>
                              setSortBy(
                                event.target.value === 'farthest'
                                  ? 'farthest'
                                  : 'nearest',
                              )
                            }
                            className="min-h-12 min-w-0 appearance-none rounded-xl border border-border bg-surface py-3 pr-12 pl-4 text-sm font-semibold text-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                          >
                            <option value="nearest">Plus proche / récente</option>
                            <option value="farthest">Plus éloignée / ancienne</option>
                          </select>

                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
                          >
                            <path
                              d="m5 7.5 5 5 5-5"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-border pt-5">
                    {filters.map((filter) => {
                      const isSelected = selectedFilter === filter.value

                      return (
                        <button
                          key={filter.value}
                          type="button"
                          onClick={() => setSelectedFilter(filter.value)}
                          aria-pressed={isSelected}
                          className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${isSelected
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

              <section
                id="liste-missions"
                aria-label="Résultats des missions"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                      {selectedFilter === 'upcoming'
                        ? 'Missions à venir'
                        : selectedFilter === 'past'
                          ? 'Missions terminées'
                          : selectedFilter === 'undated'
                            ? 'Missions à date confirmer'
                            : 'Toutes les missions'}
                    </h2>

                    <p className="mt-1 text-sm text-muted" aria-live="polite">
                      <span className="font-bold text-foreground">
                        {filteredMissions.length}
                      </span>{' '}
                      mission(s) affichée(s)
                    </p>
                  </div>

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

                {filteredMissions.length === 0 ? (
                  <div className="rounded-[24px] border border-dashed border-border bg-surface-raised px-6 py-16 text-center">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="size-7"
                      >
                        <circle
                          cx="10.5"
                          cy="10.5"
                          r="6.5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <path
                          d="m15.5 15.5 5 5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                      Aucune mission trouvée
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                      Modifiez votre recherche ou vos filtres pour découvrir
                      d’autres missions.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSearch('')
                        setSelectedFilter('all')
                      }}
                      className="mt-5 min-h-11 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                    >
                      Voir toutes les missions
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 2xl:grid-cols-3">
                    {filteredMissions.map((mission) => (
                      <MissionCard
                        key={mission.id_mission}
                        mission={mission}
                        isAuthenticated={isAuthenticated}
                        isVolunteer={isVolunteer}
                        signIns={signIns}
                        signInsLoading={signInsLoading || authLoading}
                        signInsError={signInsError}
                        onRegister={handleRegister}
                        isRegistering={
                          registeringMissionId === mission.id_mission
                        }
                        feedback={registrationFeedback[mission.id_mission]}
                      />
                    ))}
                  </div>
                )}
              </section>

              <div className="border-t border-border pt-7">
                <Link
                  to="/"
                  className="group inline-flex items-center gap-2 text-sm font-bold text-primary transition hover:gap-3"
                >
                  <ActionArrow direction="left" />
                  Retour à l’accueil
                </Link>
              </div>
            </div>
          </>
        )}
      </main>
    </PublicLayout>
  )
}