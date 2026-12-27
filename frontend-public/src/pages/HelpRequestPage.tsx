import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'

import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import Button from '@/components/ui/Button.tsx'
import TextInput from '@/components/ui/TextInput.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'
import { useAuth } from '@/features/auth/useAuth.ts'
import {
  createAssociationHelpRequest,
  createIndividualHelpRequest,
} from '@/features/requests/api.ts'

type RequestType = 'individual' | 'association'

function optionalText(formData: FormData, name: string): string | undefined {
  const value = String(formData.get(name) ?? '').trim()
  return value || undefined
}

function optionalNumber(formData: FormData, name: string): number | undefined {
  const value = optionalText(formData, name)
  return value ? Number(value) : undefined
}

export default function HelpRequestPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const [requestType, setRequestType] = useState<RequestType>('individual')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (isLoading) {
    return (
      <PublicLayout>
        <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-28 sm:px-6">
          <div role="status" aria-label="Vérification de votre session" className="space-y-5">
            <Skeleton className="h-8 w-64 rounded-lg" />
            <Skeleton className="h-5 w-full max-w-xl rounded-full" />
            <Skeleton className="h-96 w-full rounded-3xl" />
          </div>
        </main>
      </PublicLayout>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth?mode=register" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitted(false)
    setIsSubmitting(true)

    const form = event.currentTarget
    const formData = new FormData(form)

    try {
      if (requestType === 'individual') {
        const natureNeed = String(formData.get('nature_need') ?? '').trim()
        if (!natureNeed) {
          setError('Veuillez décrire votre besoin.')
          return
        }

        await createIndividualHelpRequest({
          nature_need: natureNeed,
          address: optionalText(formData, 'address'),
          number_of_people: optionalNumber(formData, 'number_of_people'),
          household_composition: optionalText(formData, 'household_composition'),
          employment_status: optionalText(formData, 'employment_status'),
          income: optionalNumber(formData, 'income'),
        })
      } else {
        const denomination = String(formData.get('denomination') ?? '').trim()
        if (!denomination) {
          setError('Veuillez indiquer le nom de votre association.')
          return
        }

        await createAssociationHelpRequest({
          denomination,
          registration_number: optionalText(formData, 'registration_number'),
          representative_name: optionalText(formData, 'representative_name'),
          representative_role: optionalText(formData, 'representative_role'),
          public_support: optionalText(formData, 'public_support'),
        })
      }

      setSubmitted(true)
      form.reset()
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

  return (
    <PublicLayout>
      <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-28 sm:px-6">
        <header className="mb-8 max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Accompagnement
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Demander une aide
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted">
            Présentez votre situation à l’association. Votre demande sera
            étudiée par notre équipe.
          </p>
        </header>

        <section className="rounded-3xl border border-border bg-surface-raised p-5 shadow-sm sm:p-8">
          {submitted && (
            <p
              role="status"
              className="mb-6 rounded-xl border border-primary/30 bg-primary-soft p-4 text-sm font-semibold text-foreground"
            >
              Votre demande a bien été envoyée. Vous pourrez suivre son
              traitement depuis votre espace.
            </p>
          )}

          {error && (
            <div className="mb-6">
              <ErrorMessage message={error} />
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <fieldset>
              <legend className="mb-3 text-sm font-bold">
                Vous faites une demande en tant que
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {([
                  ['individual', 'Particulier'],
                  ['association', 'Association'],
                ] as const).map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-semibold transition ${
                      requestType === value
                        ? 'border-primary bg-primary-soft'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="request_type"
                      value={value}
                      checked={requestType === value}
                      onChange={() => setRequestType(value)}
                      className="size-4 accent-primary"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            {requestType === 'individual' ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-semibold sm:col-span-2">
                  <span>Décrivez votre besoin</span>
                  <textarea
                    name="nature_need"
                    required
                    rows={4}
                    className="w-full rounded-xl border border-border bg-surface-raised p-4 text-sm font-normal text-foreground outline-none transition placeholder:text-muted/60 focus-visible:border-secondary focus-visible:ring-4 focus-visible:ring-secondary/20"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Adresse</span>
                  <TextInput name="address" autoComplete="street-address" />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Nombre de personnes concernées</span>
                  <TextInput name="number_of_people" type="number" min="1" />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Composition du foyer</span>
                  <TextInput name="household_composition" />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Situation professionnelle</span>
                  <TextInput name="employment_status" />
                </label>
                <label className="space-y-2 text-sm font-semibold sm:col-span-2">
                  <span>Revenu mensuel (facultatif)</span>
                  <TextInput name="income" type="number" min="0" step="0.01" />
                </label>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-semibold">
                  <span>Nom de l’association</span>
                  <TextInput name="denomination" required />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Numéro d’enregistrement</span>
                  <TextInput name="registration_number" />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Nom du représentant</span>
                  <TextInput name="representative_name" />
                </label>
                <label className="space-y-2 text-sm font-semibold">
                  <span>Fonction du représentant</span>
                  <TextInput name="representative_role" />
                </label>
                <label className="space-y-2 text-sm font-semibold sm:col-span-2">
                  <span>Soutien public actuel</span>
                  <textarea
                    name="public_support"
                    rows={3}
                    className="w-full rounded-xl border border-border bg-surface-raised p-4 text-sm font-normal text-foreground outline-none transition placeholder:text-muted/60 focus-visible:border-secondary focus-visible:ring-4 focus-visible:ring-secondary/20"
                  />
                </label>
              </div>
            )}

            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Envoi en cours…' : 'Envoyer ma demande'}
            </Button>
          </form>
        </section>
      </main>
    </PublicLayout>
  )
}
