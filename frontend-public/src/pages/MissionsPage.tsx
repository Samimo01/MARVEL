import { useEffect, useState, type FormEvent } from 'react'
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
import { getUpcomingMissions } from '@/features/volunteers/presentation.ts'
import { createVolunteerRequest, fetchMyRequests } from '@/features/requests/api.ts'
import type {
  VolunteerRequestResponse,
  VolunteerRequestSummary,
} from '@/features/requests/types.ts'
import { useAuth } from '@/features/auth/useAuth.ts'
import { useAsync } from '@/hooks/useAsync.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'

type ApplicationState =
  'checking' | 'none' | 'pending' | 'incomplete' | 'approved' | 'error'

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
    (item) => item.sign_in.id_mission === mission.id_mission && !item.sign_in.is_canceled,
  )
  const skills =
    mission.required_skills.length > 0
      ? mission.required_skills.join(' · ')
      : 'Aucune compétence spécifique requise'

  return (
    <article className="flex h-full flex-col rounded-[24px] border border-border bg-surface-raised p-6 shadow-sm sm:p-8">
      <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
        Mission bénévole
      </p>
      <h2 className="mt-3 text-xl leading-snug font-bold sm:text-2xl">{mission.title}</h2>

      <dl className="mt-6 space-y-4 text-sm">
        <div>
          <dt className="font-bold text-foreground">Début</dt>
          <dd className="mt-1 text-muted">{formatMissionDate(mission.start_at)}</dd>
        </div>
        {mission.finish_at && (
          <div>
            <dt className="font-bold text-foreground">Fin</dt>
            <dd className="mt-1 text-muted">{formatMissionDate(mission.finish_at)}</dd>
          </div>
        )}
        <div>
          <dt className="font-bold text-foreground">Lieu</dt>
          <dd className="mt-1 text-muted">{mission.place || 'À préciser'}</dd>
        </div>
        <div>
          <dt className="font-bold text-foreground">Compétences recherchées</dt>
          <dd className="mt-1 text-muted">{skills}</dd>
        </div>
        <div>
          <dt className="font-bold text-foreground">Places disponibles</dt>
          <dd className="mt-1 text-muted">
            {mission.remaining_seats === null
              ? 'Non limitées'
              : `${mission.remaining_seats} place${mission.remaining_seats > 1 ? 's' : ''}`}
          </dd>
        </div>
      </dl>

      <div className="mt-auto pt-7">
        {feedback && (
          <p
            role={feedback.isSuccess ? 'status' : 'alert'}
            className={`mb-3 text-sm ${feedback.isSuccess ? 'text-success' : 'text-danger'}`}
          >
            {feedback.message}
          </p>
        )}
        {registration ? (
          <p className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-bold text-accent-text">
            {registration.sign_in.is_validated
              ? 'Vous êtes inscrit à cette mission.'
              : 'Votre inscription n’a pas pu être confirmée : la mission est complète.'}
          </p>
        ) : !isAuthenticated ? (
          <Link
            to="/auth?mode=register"
            className="group inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 font-black text-primary-foreground shadow-[0_12px_30px_rgba(255,107,74,.22)] transition hover:bg-primary-hover"
          >
            Créer un compte pour participer <ActionArrow />
          </Link>
        ) : !isVolunteer ? (
          <p className="rounded-xl bg-surface-alt px-4 py-3 text-sm text-muted">
            Une demande de bénévolat doit être acceptée avant de pouvoir s’inscrire à une
            mission.
          </p>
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
            {isRegistering ? 'Inscription…' : 'M’inscrire à cette mission'}
          </Button>
        )}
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
      className="mb-10 rounded-[24px] border border-border bg-surface-raised p-6 sm:p-8"
    >
      <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
        Rejoindre nos bénévoles
      </p>
      <h2 id="volunteer-application-title" className="mt-2 text-xl font-bold sm:text-2xl">
        Participer aux missions
      </h2>

      {state === 'checking' && (
        <div role="status" aria-busy="true" className="mt-5 space-y-3">
          <Skeleton className="h-5 w-2/3 rounded-full" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      )}

      {state === 'error' && (
        <div className="mt-5">
          <ErrorMessage
            message={error || 'Impossible de vérifier votre demande.'}
            retryLabel="Réessayer"
            onRetry={onRetry}
          />
        </div>
      )}

      {state === 'pending' && (
        <p className="mt-4 rounded-xl bg-primary-soft p-4 text-sm leading-relaxed text-accent-text">
          Votre demande de bénévolat est en attente de traitement. Vous pourrez vous
          inscrire aux missions après son acceptation.
          {request?.reason && (
            <span className="mt-2 block">Dernier message : {request.reason}</span>
          )}
        </p>
      )}

      {state === 'incomplete' && (
        <p className="mt-4 rounded-xl bg-warning/10 p-4 text-sm leading-relaxed text-foreground">
          Votre demande nécessite des informations complémentaires. Contactez l’équipe
          MARVEL pour mettre à jour votre dossier.
          {request?.reason && (
            <span className="mt-2 block">Motif : {request.reason}</span>
          )}
        </p>
      )}

      {state === 'approved' && (
        <div className="mt-4">
          <p className="mb-4 rounded-xl bg-primary-soft p-4 text-sm text-accent-text">
            Votre demande est acceptée. Actualisez votre accès bénévole pour pouvoir vous
            inscrire.
          </p>
          <Button onClick={onRefreshAccess} variant="secondary">
            Actualiser mon accès
          </Button>
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}

      {state === 'none' && (
        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          {request?.status === 'Refuse' && (
            <p className="rounded-xl bg-surface-alt p-4 text-sm text-muted sm:col-span-2">
              Votre précédente demande n’a pas été acceptée.
              {request.reason && <span className="mt-1 block">{request.reason}</span>}
            </p>
          )}
          <label className="grid gap-2 text-sm font-bold">
            Vos disponibilités
            <textarea
              required
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
              rows={3}
              className="rounded-xl border border-border bg-surface px-4 py-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Jours, horaires ou fréquence"
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Compétences ou expérience
            <textarea
              value={skills}
              onChange={(event) => setSkills(event.target.value)}
              rows={3}
              className="rounded-xl border border-border bg-surface px-4 py-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Facultatif"
            />
          </label>
          <label className="grid gap-2 text-sm font-bold sm:col-span-2">
            Pourquoi souhaitez-vous devenir bénévole ?
            <textarea
              required
              value={motivations}
              onChange={(event) => setMotivations(event.target.value)}
              rows={3}
              className="rounded-xl border border-border bg-surface px-4 py-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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
    </section>
  )
}

export default function MissionsPage() {
  const missionState = useAsync(fetchPublicMissions)
  const { isAuthenticated, isLoading: authLoading, roles, refreshSession } = useAuth()
  const isVolunteer = roles.includes('Volunteer')
  const [signIns, setSignIns] = useState<VolunteerMissionSignIn[]>([])
  const [signInsLoading, setSignInsLoading] = useState(false)
  const [signInsError, setSignInsError] = useState<string | null>(null)
  const [signInsRetry, setSignInsRetry] = useState(0)
  const [registeringMissionId, setRegisteringMissionId] = useState<string | null>(null)
  const [registrationFeedback, setRegistrationFeedback] = useState<
    Record<string, { message: string; isSuccess: boolean }>
  >({})
  const [applicationState, setApplicationState] = useState<ApplicationState>('checking')
  const [volunteerRequest, setVolunteerRequest] =
    useState<VolunteerRequestSummary | null>(null)
  const [applicationError, setApplicationError] = useState<string | null>(null)
  const [applicationRetry, setApplicationRetry] = useState(0)
  const [applicationSubmitting, setApplicationSubmitting] = useState(false)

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
    missionState.status === 'success' ? getUpcomingMissions(missionState.data) : []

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
        ...current.filter((item) => item.sign_in.id_mission !== mission.id_mission),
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
      const request: VolunteerRequestResponse = await createVolunteerRequest(payload)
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

  return (
    <PublicLayout>
      <main className="min-h-screen bg-surface px-4 pt-28 pb-20 sm:px-6 sm:pt-32 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <header className="mb-10 max-w-3xl">
            <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
              Participer à nos actions
            </p>
            <h1 className="mt-3 font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Missions bénévoles
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              Découvrez les missions publiées à venir, leurs dates, leurs lieux et les
              compétences recherchées. Connectez-vous comme bénévole pour vous inscrire.
            </p>
          </header>

          {isAuthenticated && !isVolunteer && !authLoading && (
            <VolunteerApplication
              state={applicationState}
              request={volunteerRequest}
              error={applicationError}
              onRetry={() => setApplicationRetry((retry) => retry + 1)}
              onSubmit={handleVolunteerApplication}
              onRefreshAccess={handleRefreshAccess}
              isSubmitting={applicationSubmitting}
            />
          )}

          {signInsError && isVolunteer && (
            <div className="mb-6">
              <ErrorMessage
                message={`Impossible de vérifier vos inscriptions : ${signInsError}`}
                retryLabel="Réessayer"
                onRetry={() => setSignInsRetry((retry) => retry + 1)}
              />
            </div>
          )}

          {missionState.status === 'loading' ? (
            <div
              role="status"
              aria-label="Chargement des missions"
              aria-busy="true"
              className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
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
                  <Skeleton className="h-14 w-full rounded-xl" />
                </div>
              ))}
            </div>
          ) : missionState.status === 'error' ? (
            <ErrorMessage
              message="Impossible de charger les missions pour le moment."
              retryLabel="Réessayer"
              onRetry={missionState.reload}
            />
          ) : missions.length === 0 ? (
            <p className="rounded-[24px] border border-border bg-surface-raised p-8 text-center text-muted">
              Aucune mission bénévole publiée à venir pour le moment.
            </p>
          ) : (
            <div className="grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
              {missions.map((mission) => (
                <MissionCard
                  key={mission.id_mission}
                  mission={mission}
                  isAuthenticated={isAuthenticated}
                  isVolunteer={isVolunteer}
                  signIns={signIns}
                  signInsLoading={signInsLoading}
                  signInsError={signInsError}
                  onRegister={handleRegister}
                  isRegistering={registeringMissionId === mission.id_mission}
                  feedback={registrationFeedback[mission.id_mission]}
                />
              ))}
            </div>
          )}

          <Link
            to="/"
            className="group mt-10 inline-flex items-center gap-2 text-sm font-bold text-primary"
          >
            Retour à l’accueil <ActionArrow direction="left" />
          </Link>
        </div>
      </main>
    </PublicLayout>
  )
}
