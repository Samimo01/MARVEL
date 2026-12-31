import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import ActionArrow from '@/components/icons/ActionArrow.tsx'
import {
  HandHeartIcon,
  LockIcon,
  UserIcon,
  UsersIcon,
} from '@/components/icons/index.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import TextInput from '@/components/ui/TextInput.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'
import { useAuth } from '@/features/auth/useAuth.ts'
import {
  createAssociationHelpRequest,
  createIndividualHelpRequest,
} from '@/features/requests/api.ts'
import type {
  AssociationHelpRequestPayload,
  IndividualHelpRequestPayload,
} from '@/features/requests/types.ts'

type RequestType = 'individual' | 'association'

type IndividualDraft = {
  nature_need: string
  address: string
  number_of_people: string
  household_composition: string
  employment_status: string
  income: string
}

type AssociationDraft = {
  public_support: string
  denomination: string
  registration_number: string
  representative_name: string
  representative_role: string
}

const initialIndividualDraft: IndividualDraft = {
  nature_need: '',
  address: '',
  number_of_people: '',
  household_composition: '',
  employment_status: '',
  income: '',
}

const initialAssociationDraft: AssociationDraft = {
  public_support: '',
  denomination: '',
  registration_number: '',
  representative_name: '',
  representative_role: '',
}

function optionalText(value: string): string | undefined {
  return value.trim() || undefined
}

function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim()
  return trimmed ? Number(trimmed) : undefined
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="max-w-[65%] text-right font-semibold break-words text-foreground">
        {value || '—'}
      </dd>
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-6 break-words text-foreground">
        {value || 'Non renseigné'}
      </dd>
    </div>
  )
}

export default function HelpRequestPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const formRef = useRef<HTMLFormElement>(null)
  const [requestType, setRequestType] = useState<RequestType>('individual')
  const [currentStep, setCurrentStep] = useState(0)
  const [individualDraft, setIndividualDraft] =
    useState<IndividualDraft>(initialIndividualDraft)
  const [associationDraft, setAssociationDraft] = useState<AssociationDraft>(
    initialAssociationDraft,
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (isLoading) {
    return (
      <PublicLayout>
        <main className="mx-auto w-full max-w-4xl px-4 pt-28 pb-16 sm:px-6">
          <div
            role="status"
            aria-label="Vérification de votre session"
            className="space-y-5"
          >
            <Skeleton className="h-8 w-64 rounded-lg" />
            <Skeleton className="h-5 w-full max-w-xl rounded-full" />
            <Skeleton className="h-96 w-full rounded-3xl" />
          </div>
        </main>
      </PublicLayout>
    )
  }

  const stepLabels = [
    'Profil',
    'Besoin',
    requestType === 'association' ? 'Structure' : 'Situation',
    'Envoi',
  ]
  const stepNames = [
    'Votre profil',
    requestType === 'individual' ? 'Votre besoin' : 'Votre soutien public',
    stepLabels[2],
    'Prêt pour l’envoi',
  ]
  const progress = ((currentStep + 1) / stepLabels.length) * 100

  function updateIndividualField(field: keyof IndividualDraft, value: string) {
    setIndividualDraft((current) => ({ ...current, [field]: value }))
  }

  function updateAssociationField(field: keyof AssociationDraft, value: string) {
    setAssociationDraft((current) => ({ ...current, [field]: value }))
  }

  function advanceStep() {
    if (!formRef.current?.reportValidity()) return
    setError('')
    setSubmitted(false)
    setCurrentStep((step) => Math.min(step + 1, stepLabels.length - 1))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (currentStep < stepLabels.length - 1) {
      advanceStep()
      return
    }

    setError('')
    setSubmitted(false)
    setIsSubmitting(true)

    try {
      if (requestType === 'individual') {
        const payload: IndividualHelpRequestPayload = {
          nature_need: individualDraft.nature_need.trim(),
          address: optionalText(individualDraft.address),
          number_of_people: optionalNumber(individualDraft.number_of_people),
          household_composition: optionalText(individualDraft.household_composition),
          employment_status: optionalText(individualDraft.employment_status),
          income: optionalNumber(individualDraft.income),
        }
        await createIndividualHelpRequest(payload)
      } else {
        const payload: AssociationHelpRequestPayload = {
          denomination: associationDraft.denomination.trim(),
          registration_number: optionalText(associationDraft.registration_number),
          representative_name: optionalText(associationDraft.representative_name),
          representative_role: optionalText(associationDraft.representative_role),
          public_support: optionalText(associationDraft.public_support),
        }
        await createAssociationHelpRequest(payload)
      }

      setSubmitted(true)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Impossible d’envoyer votre demande pour le moment.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const summaryRows: [string, string][] =
    requestType === 'individual'
      ? currentStep === 1
        ? [
            ['Statut', 'Particulier'],
            ['Besoin', individualDraft.nature_need.trim() ? 'Renseigné' : '—'],
            ['Situation', '—'],
          ]
        : [
            ...(currentStep === 0 ? [['Statut', 'Particulier'] as [string, string]] : []),
            ['Adresse', individualDraft.address],
            ['Personnes', individualDraft.number_of_people],
            [
              'Revenu mensuel',
              individualDraft.income ? `${individualDraft.income} Da` : 'Facultatif',
            ],
          ]
      : currentStep === 2
        ? [
            ['Association', associationDraft.denomination],
            ['Enregistrement', associationDraft.registration_number],
            ['Représentant', associationDraft.representative_name],
          ]
        : [
            ['Statut', 'Association'],
            [
              'Soutien public',
              associationDraft.public_support.trim() ? 'Renseigné' : 'Facultatif',
            ],
          ]

  return (
    <PublicLayout fullWidth>
      <div className="flex flex-1 flex-col bg-surface-muted">
        <header className="relative isolate overflow-hidden border-b border-border bg-surface-muted">
          <img
            src="https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=1800&q=80"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className={`absolute inset-0 h-full w-full object-cover object-center ${
              currentStep === 0 ? 'opacity-40' : 'opacity-30'
            }`}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-surface-muted via-surface-muted/85 to-surface-muted/50"
          />
          {currentStep === 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-surface-muted via-transparent to-surface-muted/60"
            />
          )}
          {currentStep === 0 ? (
            <div className="relative mx-auto w-full max-w-6xl px-6 pt-28 pb-14">
              <nav
                aria-label="Fil d’Ariane"
                className="mb-4 flex items-center gap-2 text-sm text-muted"
              >
                <Link to="/" className="text-primary hover:underline">
                  Accueil
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="text-foreground">
                  Demander une aide
                </span>
              </nav>
              <p className="mb-2 text-xs font-semibold tracking-wide text-primary uppercase">
                — Accompagnement
              </p>
              <h1 className="mb-4 max-w-2xl font-display text-[32px] leading-[1.2] font-extrabold sm:text-[52px]">
                Parlons de votre <span className="text-primary">situation.</span>
              </h1>
              <p className="mb-6 max-w-xl text-base leading-6 text-muted">
                Un parcours simple, humain et confidentiel en quatre étapes pour présenter
                votre besoin à l’équipe MARVEL.
              </p>
            </div>
          ) : (
            <div className="relative mx-auto w-full max-w-6xl px-6 pt-28 pb-10">
              <nav
                aria-label="Fil d’Ariane"
                className="mb-2 flex items-center gap-2 text-sm text-muted"
              >
                <Link to="/" className="text-primary hover:underline">
                  Accueil
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="text-foreground">
                  Demander une aide
                </span>
              </nav>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-2xl leading-tight font-bold sm:text-4xl">
                  Demander une aide
                </h1>
                {currentStep === 2 && (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${
                      requestType === 'individual'
                        ? 'bg-primary/15 text-primary'
                        : 'bg-secondary/15 text-secondary'
                    }`}
                  >
                    Parcours{' '}
                    {requestType === 'individual' ? 'Particulier' : 'Association'}
                  </span>
                )}
              </div>
            </div>
          )}
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
          {!isAuthenticated ? (
            <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-surface p-6 text-center sm:p-8">
              <h2 className="font-display text-2xl font-bold text-foreground">
                Connectez-vous pour demander une aide
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">
                Votre compte permet à l’équipe MARVEL de suivre votre demande et de vous
                recontacter. Choisissez une option pour continuer vers le formulaire.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/auth?mode=login&next=%2Fdemande-aide"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-surface-raised px-7 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  Se connecter
                </Link>
                <Link
                  to="/auth?mode=register&next=%2Fdemande-aide"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
                >
                  Créer un compte
                </Link>
              </div>
            </section>
          ) : (
            <>
              <ol
                aria-label="Étapes de la demande d’aide"
                className="grid grid-cols-4 items-center gap-2 rounded-xl border border-border bg-surface p-4 sm:px-8"
              >
                {stepLabels.map((label, index) => {
                  const isComplete = index < currentStep || submitted
                  const isCurrent = index === currentStep && !submitted

                  return (
                    <li
                      key={label}
                      aria-current={isCurrent ? 'step' : undefined}
                      className="flex flex-col items-center gap-1 text-center"
                    >
                      <span
                        className={`grid size-10 place-items-center rounded-full border text-base font-bold tabular-nums ${
                          isComplete
                            ? 'border-primary bg-primary/10 text-primary'
                            : isCurrent
                              ? 'border-secondary bg-secondary/15 text-foreground'
                              : 'border-border bg-surface-raised text-muted'
                        }`}
                      >
                        {isComplete ? '✓' : index + 1}
                      </span>
                      <span
                        className={`text-xs ${
                          isCurrent ? 'font-bold text-foreground' : 'text-muted'
                        }`}
                      >
                        {label}
                      </span>
                    </li>
                  )
                })}
              </ol>

              <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-[minmax(0,1.65fr)_minmax(13rem,.85fr)]">
            <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
              <form ref={formRef} onSubmit={(event) => void handleSubmit(event)}>
                <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                  Étape {currentStep + 1} sur {stepLabels.length}
                  {currentStep === 2
                    ? ` · ${requestType === 'individual' ? 'Particulier' : 'Association'}`
                    : ''}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-foreground">
                  {currentStep === 0
                    ? 'Vous faites une demande en tant que'
                    : currentStep === 1
                      ? requestType === 'individual'
                        ? 'Décrivez votre besoin'
                        : 'Soutien public actuel'
                      : currentStep === 2
                        ? requestType === 'individual'
                          ? 'Votre situation familiale'
                          : 'Informations sur votre association'
                        : 'Vérifiez avant d’envoyer'}
                </h2>
                <p className="mt-1 text-sm leading-5 text-muted">
                  {currentStep === 0
                    ? 'Choisissez le cadre qui correspond le mieux à votre démarche.'
                    : currentStep === 1
                      ? requestType === 'individual'
                        ? 'Expliquez librement ce qui vous amène à solliciter MARVEL. Quelques phrases suffisent pour orienter notre équipe.'
                        : 'Indiquez les soutiens publics actuels dont bénéficie votre association.'
                      : currentStep === 2
                        ? requestType === 'individual'
                          ? 'Ces informations nous aident à mieux comprendre votre situation.'
                          : 'Renseignez l’identification de votre structure et de sa personne référente.'
                        : 'Relisez vos informations. Vous pourrez encore modifier n’importe quelle étape avant l’envoi.'}
                </p>

                {error && (
                  <div className="mt-4">
                    <ErrorMessage message={error} />
                  </div>
                )}
                {submitted && (
                  <p
                    role="status"
                    className="mt-4 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success"
                  >
                    Votre demande a bien été envoyée. Vous pourrez suivre son traitement
                    depuis votre espace.
                  </p>
                )}

                <div className="mt-5">
                  {currentStep === 0 && (
                    <fieldset>
                      <legend className="sr-only">Type de demande</legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {(
                          [
                            {
                              value: 'individual',
                              title: 'Particulier',
                              description:
                                'Vous sollicitez un soutien pour vous-même ou votre foyer.',
                              Icon: UserIcon,
                            },
                            {
                              value: 'association',
                              title: 'Association',
                              description:
                                'Vous représentez une structure locale ou un collectif solidaire.',
                              Icon: UsersIcon,
                            },
                          ] as const
                        ).map(({ value, title, description, Icon }) => (
                          <label
                            key={value}
                            className={`relative flex min-h-48 cursor-pointer flex-col rounded-xl p-6 text-left transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${
                              requestType === value
                                ? 'border-2 border-primary bg-surface-raised'
                                : 'border border-border bg-surface-muted hover:border-primary/60'
                            }`}
                          >
                            <input
                              className="sr-only"
                              type="radio"
                              name="request_type"
                              value={value}
                              checked={requestType === value}
                              onChange={() => setRequestType(value)}
                              required
                            />
                            <span
                              className={`mb-3 grid size-11 place-items-center rounded ${
                                requestType === value
                                  ? 'bg-primary/15 text-primary'
                                  : 'bg-secondary/15 text-violet-text'
                              }`}
                            >
                              <Icon className="size-6" />
                            </span>
                            <span className="text-lg font-bold text-foreground">
                              {title}
                            </span>
                            <span className="mt-1 text-sm leading-5 text-muted">
                              {description}
                            </span>
                            {requestType === value && (
                              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-primary">
                                ✓ Sélectionné
                              </span>
                            )}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  {currentStep === 1 && requestType === 'individual' && (
                    <label className="grid gap-2 text-sm font-semibold text-foreground">
                      Votre message à l’équipe
                      <textarea
                        name="nature_need"
                        aria-label="Votre message à l’équipe"
                        rows={6}
                        value={individualDraft.nature_need}
                        onChange={(event) =>
                          updateIndividualField('nature_need', event.target.value)
                        }
                        placeholder="Ex. : Nous traversons une période difficile suite à une perte d’emploi et avons besoin d’un soutien alimentaire pour notre foyer de 4 personnes..."
                        className="w-full rounded-md border border-border bg-surface-raised p-4 text-base leading-6 font-normal text-foreground outline-none placeholder:text-muted/60 focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                      <span className="text-sm font-normal text-muted">
                        Soyez aussi précis que possible sur l’urgence ou la nature du
                        soutien souhaité.
                      </span>
                    </label>
                  )}

                  {currentStep === 1 && requestType === 'association' && (
                    <label className="grid gap-2 text-sm font-semibold text-foreground">
                      Soutiens publics actuels
                      <textarea
                        name="public_support"
                        aria-label="Soutiens publics actuels"
                        rows={6}
                        value={associationDraft.public_support}
                        onChange={(event) =>
                          updateAssociationField('public_support', event.target.value)
                        }
                        placeholder="Précisez les aides ou soutiens publics dont votre structure bénéficie actuellement."
                        className="w-full rounded-md border border-border bg-surface-raised p-4 text-base leading-6 font-normal text-foreground outline-none placeholder:text-muted/60 focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                      <span className="text-sm font-normal text-muted">
                        Cette information sera transmise avec les informations de votre
                        association.
                      </span>
                    </label>
                  )}

                  {currentStep === 2 && requestType === 'individual' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Adresse
                        <TextInput
                          name="address"
                          autoComplete="street-address"
                          value={individualDraft.address}
                          onChange={(event) =>
                            updateIndividualField('address', event.target.value)
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Nombre de personnes concernées
                        <TextInput
                          name="number_of_people"
                          type="number"
                          min="1"
                          value={individualDraft.number_of_people}
                          onChange={(event) =>
                            updateIndividualField('number_of_people', event.target.value)
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Composition du foyer
                        <TextInput
                          name="household_composition"
                          value={individualDraft.household_composition}
                          onChange={(event) =>
                            updateIndividualField(
                              'household_composition',
                              event.target.value,
                            )
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Situation professionnelle
                        <TextInput
                          name="employment_status"
                          value={individualDraft.employment_status}
                          onChange={(event) =>
                            updateIndividualField('employment_status', event.target.value)
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground sm:col-span-2">
                        Revenu mensuel (facultatif)
                        <TextInput
                          name="income"
                          type="number"
                          min="0"
                          step="0.01"
                          value={individualDraft.income}
                          onChange={(event) =>
                            updateIndividualField('income', event.target.value)
                          }
                        />
                      </label>
                    </div>
                  )}

                  {currentStep === 2 && requestType === 'association' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Nom de l’association
                        <TextInput
                          name="denomination"
                          value={associationDraft.denomination}
                          onChange={(event) =>
                            updateAssociationField('denomination', event.target.value)
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Numéro d’enregistrement
                        <TextInput
                          name="registration_number"
                          value={associationDraft.registration_number}
                          onChange={(event) =>
                            updateAssociationField(
                              'registration_number',
                              event.target.value,
                            )
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Nom du représentant
                        <TextInput
                          name="representative_name"
                          value={associationDraft.representative_name}
                          onChange={(event) =>
                            updateAssociationField(
                              'representative_name',
                              event.target.value,
                            )
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-foreground">
                        Fonction du représentant
                        <TextInput
                          name="representative_role"
                          value={associationDraft.representative_role}
                          onChange={(event) =>
                            updateAssociationField(
                              'representative_role',
                              event.target.value,
                            )
                          }
                        />
                      </label>
                      <div className="grid gap-1 text-sm font-semibold text-foreground sm:col-span-2">
                        Soutien public actuel
                        <p className="min-h-24 rounded-md border border-border bg-surface-raised p-4 text-base leading-6 font-normal whitespace-pre-wrap text-foreground">
                          {associationDraft.public_support || 'Non renseigné'}
                        </p>
                      </div>
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="space-y-4">
                      {requestType === 'individual' ? (
                        <>
                          <section className="rounded-xl border border-border bg-surface-muted p-6">
                            <h3 className="mb-2 flex items-center justify-between gap-3 text-sm font-bold text-foreground">
                              Profil
                              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] text-primary">
                                Particulier
                              </span>
                            </h3>
                            <dl className="divide-y divide-border/70">
                              <ReviewRow
                                label="Besoin décrit"
                                value={individualDraft.nature_need}
                              />
                              <div className="grid gap-x-6 sm:grid-cols-2">
                                <ReviewRow
                                  label="Adresse"
                                  value={individualDraft.address}
                                />
                                <ReviewRow
                                  label="Personnes concernées"
                                  value={individualDraft.number_of_people}
                                />
                                <ReviewRow
                                  label="Composition du foyer"
                                  value={individualDraft.household_composition}
                                />
                                <ReviewRow
                                  label="Situation professionnelle"
                                  value={individualDraft.employment_status}
                                />
                                <ReviewRow
                                  label="Revenu mensuel (facultatif)"
                                  value={
                                    individualDraft.income
                                      ? `${individualDraft.income} Da`
                                      : ''
                                  }
                                />
                              </div>
                            </dl>
                          </section>
                        </>
                      ) : (
                        <>
                          <section className="rounded-xl border border-border bg-surface-muted p-6">
                            <h3 className="mb-2 flex items-center justify-between gap-3 text-sm font-bold text-foreground">
                              Association
                              <span className="rounded-full bg-secondary/15 px-2.5 py-1 text-[10px] text-secondary">
                                Structure
                              </span>
                            </h3>
                            <dl className="divide-y divide-border/70">
                              <ReviewRow
                                label="Nom de l’association"
                                value={associationDraft.denomination}
                              />
                              <div className="grid gap-x-6 sm:grid-cols-2">
                                <ReviewRow
                                  label="Numéro d’enregistrement"
                                  value={associationDraft.registration_number}
                                />
                                <ReviewRow
                                  label="Représentant"
                                  value={associationDraft.representative_name}
                                />
                                <ReviewRow
                                  label="Fonction"
                                  value={associationDraft.representative_role}
                                />
                              </div>
                              <ReviewRow
                                label="Soutien public actuel"
                                value={associationDraft.public_support}
                              />
                            </dl>
                          </section>
                        </>
                      )}
                      <div className="flex items-start gap-2 rounded border border-secondary/30 bg-secondary/10 p-4">
                        <LockIcon className="mt-0.5 size-5 shrink-0 text-violet-text" />
                        <p className="text-sm leading-5 text-muted">
                          Chaque demande est étudiée avec attention par notre équipe, sans
                          garantie d’acceptation. Vos données restent strictement
                          confidentielles.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
                  {currentStep > 0 && !submitted ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError('')
                        setCurrentStep((step) => Math.max(step - 1, 0))
                      }}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface-raised px-6 text-sm font-semibold text-foreground transition hover:bg-surface-soft"
                    >
                      <ActionArrow direction="left" />
                      {currentStep === 3 ? 'Modifier' : 'Retour'}
                    </button>
                  ) : (
                    <span />
                  )}

                  {currentStep < stepLabels.length - 1 ? (
                    <button
                      type="button"
                      onClick={advanceStep}
                      className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
                    >
                      {currentStep === 2 ? 'Vérifier ma demande' : 'Continuer'}
                      <ActionArrow />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting || submitted}
                      className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting
                        ? 'Envoi en cours…'
                        : submitted
                          ? 'Demande envoyée'
                          : 'Envoyer ma demande'}
                      <ActionArrow />
                    </button>
                  )}
                </div>
              </form>
            </section>

            <aside className="flex flex-col gap-4">
              <section
                aria-label="Progression de votre demande"
                className="flex flex-col gap-4 rounded-xl border border-secondary/30 bg-secondary/10 p-6"
              >
                <div className="flex items-center justify-between gap-3 text-xs font-semibold tracking-wide text-violet-text uppercase">
                  <span>Votre démarche</span>
                  <span className="font-mono text-sm text-foreground tabular-nums">
                    {submitted ? 'Envoyée' : `${progress} %`}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-foreground">
                  Étape {currentStep + 1} :{' '}
                  {submitted ? 'Demande transmise' : stepNames[currentStep]}
                </h2>
                <div
                  role="progressbar"
                  aria-label="Progression du formulaire"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={submitted ? 100 : progress}
                  className="h-2 overflow-hidden rounded-full bg-surface-raised"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-300"
                    style={{ width: `${submitted ? 100 : progress}%` }}
                  />
                </div>
              </section>

              {currentStep < 3 && (
                <section className="rounded-xl border border-border bg-surface p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-foreground">Votre dossier</h2>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        currentStep === 2
                          ? requestType === 'individual'
                            ? 'bg-primary/15 text-primary'
                            : 'bg-secondary/15 text-secondary'
                          : 'border border-border bg-surface-raised text-muted'
                      }`}
                    >
                      {currentStep === 2
                        ? requestType === 'individual'
                          ? 'Particulier'
                          : 'Association'
                        : currentStep === 0
                          ? 'Brouillon'
                          : submitted
                            ? 'Envoyé'
                            : 'En cours'}
                    </span>
                  </div>
                  <dl className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
                    {summaryRows.map(([label, value]) => (
                      <SummaryRow key={label} label={label} value={value} />
                    ))}
                  </dl>
                </section>
              )}

              {currentStep === 0 ? (
                <section className="rounded-xl border border-border bg-surface-muted p-6">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <HandHeartIcon className="size-4 text-primary" />À votre rythme
                  </h2>
                  <p className="text-sm leading-5 text-muted">
                    Aucune pièce justificative n’est exigée à cette étape. Si votre
                    demande nécessite un complément, l’équipe MARVEL vous contactera
                    directement.
                  </p>
                </section>
              ) : currentStep === 3 ? (
                <section className="rounded-xl border border-border bg-surface-muted p-6">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <HandHeartIcon className="size-5 text-primary" />
                    Et après l’envoi ?
                  </h2>
                  <p className="mt-2 text-sm leading-5 text-muted">
                    Votre dossier est transmis directement à l’équipe d’accompagnement
                    MARVEL qui vous recontactera par e-mail ou téléphone.
                  </p>
                </section>
              ) : null}
            </aside>
          </div>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  )
}
