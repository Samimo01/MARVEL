import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Skeleton from '@/components/feedback/Skeleton.tsx'
import ActionArrow from '@/components/icons/ActionArrow.tsx'
import { HeartIcon } from '@/components/icons/index.tsx'
import type { Campaign } from '@/features/campaigns/types.ts'
import { fetchPublicCampaigns } from '@/features/campaigns/api.ts'
import { useAuth } from '@/features/auth/useAuth.ts'
import DonationHeartSummary from '@/features/donations/components/DonationHeartSummary.tsx'
import DonationHero from '@/features/donations/components/DonationHero.tsx'
import { type DonationMethod } from '@/features/donations/components/DonationMethodSelector.tsx'
import DonationStepper, {
  type DonationStepId,
} from '@/features/donations/components/DonationStepper.tsx'
import {
  AccountStep,
  AmountStep,
  CampaignStep,
  DonationTypeStep,
  FinancialReviewStep,
  HandoverStep,
  NaturalItemsStep,
  NaturalReviewStep,
} from '@/features/donations/components/DonationSteps.tsx'
import {
  createFinancialDonation,
  createNaturalDonation,
  getFinancialPaymentStatus,
  initiateFinancialPayment,
  listActiveObjectTypes,
  uploadNaturalDonationItemImage,
} from '@/features/donations/api.ts'
import type {
  FinancialDonation,
  FinancialDonationPayload,
  NaturalDonationDraftItem,
  NaturalDonationPayload,
  NaturalDonationWithItems,
  ObjectType,
  PaymentStatus,
  RecoveryMode,
} from '@/features/donations/types.ts'
import { formatAmount } from '@/lib/format.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'
import '@/styles/donation-page.css'

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

function createDraftItem(): NaturalDonationDraftItem {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    id_object: '',
    declared_quantity: '1',
    declared_state: 'Good',
    description: '',
  }
}

type PendingImage = {
  itemId: string
  image: File
}

const stepIds: Record<DonationMethod, DonationStepId[]> = {
  financial: ['type', 'campaign', 'amount', 'you', 'pay'],
  natural: ['type', 'items', 'handover', 'you', 'send'],
}

const heartProgress = [8, 28, 50, 72, 92]

export default function DonationPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const [searchParams] = useSearchParams()
  const preselectedCampaignId = searchParams.get('campaign')
  const [method, setMethod] = useState<DonationMethod | null>(null)
  const [stepIndex, setStepIndex] = useState(0)

  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [campaignsLoading, setCampaignsLoading] = useState(true)
  const [campaignsError, setCampaignsError] = useState<string | null>(null)
  const [campaignId, setCampaignId] = useState('')
  const [amount, setAmount] = useState('')
  const [anonymous, setAnonymous] = useState(false)

  const [objectTypes, setObjectTypes] = useState<ObjectType[]>([])
  const [objectTypesLoading, setObjectTypesLoading] = useState(true)
  const [objectTypesError, setObjectTypesError] = useState<string | null>(null)
  const [items, setItems] = useState<NaturalDonationDraftItem[]>([createDraftItem()])
  const [recoveryMode, setRecoveryMode] = useState<RecoveryMode>('Deposit')
  const [address, setAddress] = useState('')
  const [consent, setConsent] = useState(false)

  const [pending, setPending] = useState(false)
  const [paymentPending, setPaymentPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [naturalImageError, setNaturalImageError] = useState<string | null>(null)
  const [financialDonation, setFinancialDonation] = useState<FinancialDonation | null>(
    null,
  )
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null)
  const [naturalDonation, setNaturalDonation] = useState<NaturalDonationWithItems | null>(
    null,
  )
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([])

  useEffect(() => {
    let active = true
    fetchPublicCampaigns()
      .then((result) => {
        if (active) setCampaigns(result)
      })
      .catch((error: unknown) => {
        if (active) setCampaignsError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setCampaignsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (isLoading || !isAuthenticated) return

    let active = true
    listActiveObjectTypes()
      .then((result) => {
        if (active) setObjectTypes(result)
      })
      .catch((error: unknown) => {
        if (active) setObjectTypesError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setObjectTypesLoading(false)
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, isLoading])

  const finished = Boolean(financialDonation || naturalDonation)
  const campaignIdForFlow = finished
    ? ''
    : campaignId ||
      (preselectedCampaignId &&
      campaigns.some((item) => item.id_campaign === preselectedCampaignId)
        ? preselectedCampaignId
        : '')

  const campaign = useMemo(
    () => campaigns.find((item) => item.id_campaign === campaignIdForFlow),
    [campaignIdForFlow, campaigns],
  )
  const path = method ? stepIds[method] : null
  const step = path?.[stepIndex] ?? 'type'
  const progress = finished ? 100 : method ? (heartProgress[stepIndex] ?? 8) : 0

  function resetDraft() {
    setCampaignId('')
    setAmount('')
    setAnonymous(false)
    setItems([createDraftItem()])
    setRecoveryMode('Deposit')
    setAddress('')
    setConsent(false)
  }

  function clearResults() {
    setFormError(null)
    setPaymentError(null)
    setNaturalImageError(null)
    setFinancialDonation(null)
    setPaymentStatus(null)
    setNaturalDonation(null)
    setPendingImages([])
  }

  function selectMethod(nextMethod: DonationMethod) {
    clearResults()
    setMethod(nextMethod)
    setStepIndex(0)
    setConsent(false)
  }

  function updateItem(localId: string, patch: Partial<NaturalDonationDraftItem>) {
    setItems((current) =>
      current.map((item) => (item.localId === localId ? { ...item, ...patch } : item)),
    )
  }

  function continueStep(): boolean {
    setFormError(null)
    if (!method) {
      setFormError('Choisissez le type de don qui vous convient pour continuer.')
      return false
    }

    if (stepIndex === 1 && method === 'financial') {
      if (campaignsLoading) {
        setFormError('Attendez le chargement des campagnes avant de continuer.')
        return false
      }
      if (campaignsError || campaigns.length === 0) {
        setFormError('Aucune campagne disponible. Réessayez plus tard.')
        return false
      }
      if (!campaignIdForFlow) {
        setFormError('Choisissez une campagne pour continuer.')
        return false
      }
    }

    if (stepIndex === 1 && method === 'natural') {
      const hasInvalidItem = items.some(
        (item) =>
          !item.id_object ||
          !Number.isFinite(Number(item.declared_quantity)) ||
          Number(item.declared_quantity) <= 0,
      )
      if (objectTypesLoading) {
        setFormError('Attendez le chargement des types d’objets avant de continuer.')
        return false
      }
      if (objectTypesError || objectTypes.length === 0) {
        setFormError('Aucun type d’objet disponible. Réessayez plus tard.')
        return false
      }
      if (hasInvalidItem) {
        setFormError(
          'Choisissez un type d’objet et une quantité supérieure à zéro pour chaque objet.',
        )
        return false
      }
    }

    if (stepIndex === 2 && method === 'financial') {
      if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
        setFormError('Saisissez un montant supérieur à zéro.')
        return false
      }
    }

    if (stepIndex === 2 && method === 'natural') {
      if (recoveryMode === 'Collect' && !address.trim()) {
        setFormError('Saisissez l’adresse où l’équipe pourra récupérer les objets.')
        return false
      }
    }

    if (stepIndex === 3 && !isAuthenticated) {
      setFormError('Connectez-vous pour associer ce don à votre espace donateur.')
      return false
    }

    setStepIndex((current) => Math.min(current + 1, 4))
    return true
  }

  async function confirmPayment(donationId: string) {
    setPaymentPending(true)
    setPaymentError(null)
    try {
      await initiateFinancialPayment(donationId)
      const result = await getFinancialPaymentStatus(donationId)
      setPaymentStatus(result)
    } catch (error) {
      setPaymentError(
        `Votre don a été enregistré, mais le statut du paiement simulé n’a pas pu être confirmé. ${getErrorMessage(error)}`,
      )
    } finally {
      setPaymentPending(false)
    }
  }

  async function submitFinancialDonation() {
    if (!campaignIdForFlow || Number(amount) <= 0) return
    setPending(true)
    setFormError(null)
    setPaymentError(null)
    try {
      const payload: FinancialDonationPayload = {
        amount,
        id_campaign: campaignIdForFlow,
        is_anonymous: anonymous,
      }
      const result = await createFinancialDonation(payload)
      setFinancialDonation(result)
      resetDraft()
      await confirmPayment(result.id_don_f)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function submitNaturalDonation() {
    setPending(true)
    setFormError(null)
    setNaturalImageError(null)
    setPendingImages([])
    try {
      const submittedItems = items
      const payload: NaturalDonationPayload = {
        recovery_mode: recoveryMode,
        collection_address: recoveryMode === 'Collect' ? address.trim() : null,
        items: submittedItems.map(
          ({ id_object, declared_quantity, declared_state, description }) => ({
            id_object,
            declared_quantity,
            declared_state,
            description: description.trim() || null,
          }),
        ),
      }
      const result = await createNaturalDonation(payload)
      setNaturalDonation(result)
      resetDraft()

      const uploads = submittedItems.flatMap((draft, index) => {
        const createdItem = result.items[index]
        return draft.image && createdItem
          ? [{ itemId: createdItem.id_nat, image: draft.image }]
          : []
      })
      const uploadResults = await Promise.allSettled(
        uploads.map(({ itemId, image }) =>
          uploadNaturalDonationItemImage(result.id_don_n, itemId, image),
        ),
      )
      const failedUploads = uploads.filter(
        (_, index) => uploadResults[index].status === 'rejected',
      )
      if (failedUploads.length > 0) {
        setPendingImages(failedUploads)
        setNaturalImageError(
          `La proposition a bien été enregistrée, mais ${failedUploads.length} photo(s) n’ont pas pu être envoyée(s). Vous pouvez réessayer.`,
        )
      }
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const retryImageUploads = useCallback(async () => {
    if (!naturalDonation || pendingImages.length === 0) return
    setPending(true)
    try {
      const results = await Promise.allSettled(
        pendingImages.map(({ itemId, image }) =>
          uploadNaturalDonationItemImage(naturalDonation.id_don_n, itemId, image),
        ),
      )
      const failedImages = pendingImages.filter(
        (_, index) => results[index].status === 'rejected',
      )
      setPendingImages(failedImages)
      setNaturalImageError(
        failedImages.length > 0
          ? `L’envoi de ${failedImages.length} photo(s) a encore échoué. Vérifiez votre connexion et réessayez.`
          : null,
      )
    } finally {
      setPending(false)
    }
  }, [naturalDonation, pendingImages])

  const titleForHeart = campaign?.title

  return (
    <PublicLayout fullWidth>
      <DonationHero />

      <main
        id="donation-wizard"
        className="scroll-mt-6 bg-surface-muted px-4 py-8 sm:px-6 sm:py-12 lg:py-16"
      >
        <div className="mx-auto w-full max-w-[1180px]">
          {isLoading ? (
            <section
              role="status"
              aria-label="Chargement du parcours de don"
              aria-busy="true"
              className="mx-auto max-w-4xl space-y-7 rounded-[28px] border border-border bg-surface p-6 shadow-sm sm:p-9"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-3 w-28 rounded-full" />
                <Skeleton className="h-3 w-24 rounded-full" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
              <div className="space-y-4">
                <Skeleton className="h-8 w-64 max-w-full rounded-lg" />
                <Skeleton className="h-4 w-full max-w-xl rounded-full" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1].map((item) => (
                  <div
                    key={item}
                    className="space-y-4 rounded-2xl border border-border p-5"
                  >
                    <Skeleton className="size-12 rounded-2xl" />
                    <Skeleton className="h-6 w-2/3 rounded-full" />
                    <Skeleton className="h-4 w-full rounded-full" />
                    <Skeleton className="h-4 w-4/5 rounded-full" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-12 w-40 rounded-full" />
            </section>
          ) : !isAuthenticated ? (
            <section className="mx-auto max-w-2xl rounded-[28px] border border-border bg-surface p-6 text-center shadow-sm sm:p-9">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/15 text-primary">
                <HeartIcon className="size-7" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold">
                Connectez-vous pour donner
              </h2>
              <p className="mx-auto mt-2 max-w-lg leading-relaxed text-muted">
                Un compte est nécessaire pour enregistrer votre don et suivre son
                traitement. Connectez-vous d’abord ; vous pourrez ensuite démarrer votre
                parcours de don.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  to="/auth?mode=login&next=%2Fdon"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground transition hover:-translate-y-0.5 hover:bg-primary-hover"
                >
                  Se connecter <ActionArrow className="ml-2" />
                </Link>
                <Link
                  to="/auth?mode=register&next=%2Fdon"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-surface px-6 font-bold transition hover:border-primary"
                >
                  Créer un compte
                </Link>
              </div>
            </section>
          ) : (
            <>
              <DonationStepper
                method={method}
                index={stepIndex}
                finished={finished}
                onStepSelect={(nextIndex) => {
                  if (!finished && nextIndex < stepIndex) {
                    setFormError(null)
                    setStepIndex(nextIndex)
                  }
                }}
              />

              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:gap-7">
                <section className="min-w-0 rounded-[26px] border border-border bg-surface p-5 shadow-sm sm:p-7 lg:p-8">
                  {finished ? (
                    <ThankYouPanel
                      method={method ?? 'financial'}
                      financialDonation={financialDonation}
                      paymentStatus={paymentStatus}
                      paymentPending={paymentPending}
                      paymentError={paymentError}
                      naturalDonation={naturalDonation}
                      naturalImageError={naturalImageError}
                      pendingImages={pendingImages}
                      uploadPending={pending}
                      onRetryPayment={() =>
                        financialDonation
                          ? confirmPayment(financialDonation.id_don_f)
                          : Promise.resolve()
                      }
                      onRetryImages={retryImageUploads}
                      onAnotherDonation={() => {
                        clearResults()
                        setMethod(null)
                        setStepIndex(0)
                        resetDraft()
                      }}
                    />
                  ) : (
                    <div key={step} className="donation-panel-enter">
                      {step === 'type' && (
                        <DonationTypeStep
                          value={method}
                          onChange={selectMethod}
                          onDoubleClick={continueStep}
                        />
                      )}
                      {step === 'campaign' && (
                        <CampaignStep
                          campaigns={campaigns}
                          loading={campaignsLoading}
                          error={campaignsError}
                          selectedId={campaignIdForFlow}
                          onSelect={setCampaignId}
                          onDoubleClick={continueStep}
                        />
                      )}
                      {step === 'amount' && (
                        <>
                          <AmountStep
                            amount={amount}
                            onAmountChange={setAmount}
                            campaign={campaign}
                            onDoubleClick={continueStep}
                          />
                          <label className="mt-5 grid cursor-pointer grid-cols-[20px_1fr] items-start gap-3 text-sm leading-5">
                            <input
                              type="checkbox"
                              checked={anonymous}
                              onChange={(event) => setAnonymous(event.target.checked)}
                              className="size-5 shrink-0 accent-primary"
                            />
                            <span className="relative top-[2px]">
                              Rester anonyme sur le justificatif de don. Le don restera
                              visible dans votre espace donateur.
                            </span>
                          </label>
                        </>
                      )}
                      {step === 'items' && (
                        <NaturalItemsStep
                          items={items}
                          objectTypes={objectTypes}
                          loading={objectTypesLoading}
                          error={objectTypesError}
                          onUpdate={updateItem}
                          onAdd={() =>
                            setItems((current) => [...current, createDraftItem()])
                          }
                          onRemove={(localId) =>
                            setItems((current) =>
                              current.filter((item) => item.localId !== localId),
                            )
                          }
                        />
                      )}
                      {step === 'handover' && (
                        <HandoverStep
                          recoveryMode={recoveryMode}
                          address={address}
                          onModeChange={setRecoveryMode}
                          onAddressChange={setAddress}
                        />
                      )}
                      {step === 'you' && <AccountStep authenticated={isAuthenticated} />}
                      {step === 'pay' && (
                        <FinancialReviewStep
                          campaign={campaign}
                          amount={amount}
                          anonymous={anonymous}
                          pending={pending}
                          error={formError}
                          onConfirm={submitFinancialDonation}
                        />
                      )}
                      {step === 'send' && (
                        <NaturalReviewStep
                          items={items}
                          objectTypes={objectTypes}
                          recoveryMode={recoveryMode}
                          address={address}
                          consent={consent}
                          onConsentChange={setConsent}
                          pending={pending}
                          error={formError}
                          onConfirm={submitNaturalDonation}
                        />
                      )}
                    </div>
                  )}

                  {!finished && (
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null)
                          setStepIndex((current) => Math.max(0, current - 1))
                        }}
                        disabled={stepIndex === 0}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-bold text-muted transition hover:bg-surface-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      >
                        <ActionArrow direction="left" />
                        Retour
                      </button>
                      {stepIndex < 4 ? (
                        <button
                          type="button"
                          onClick={continueStep}
                          className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-[0_8px_22px_rgba(255,107,74,.2)] transition hover:-translate-y-0.5 hover:bg-primary-hover"
                        >
                          Continuer <ActionArrow className="ml-2" />
                        </button>
                      ) : (
                        <span className="text-right text-xs font-semibold text-muted">
                          {method === 'financial'
                            ? 'Aucun paiement réel ne sera effectué.'
                            : 'Votre proposition sera étudiée avant toute remise.'}
                        </span>
                      )}
                    </div>
                  )}
                  {!finished && formError && step !== 'pay' && step !== 'send' && (
                    <p
                      role="alert"
                      className="mt-3 rounded-xl bg-danger/10 p-3 text-sm text-danger"
                    >
                      {formError}
                    </p>
                  )}
                </section>

                <DonationHeartSummary
                  method={finished ? null : method}
                  step={step}
                  progress={progress}
                  campaignTitle={titleForHeart}
                  amount={amount}
                  items={items}
                  objectTypes={objectTypes}
                  recoveryMode={recoveryMode}
                  authenticated={Boolean(method) && isAuthenticated && !finished}
                  finished={finished}
                />
              </div>
            </>
          )}
        </div>
      </main>
    </PublicLayout>
  )
}

type ThankYouPanelProps = {
  method: DonationMethod
  financialDonation: FinancialDonation | null
  paymentStatus: PaymentStatus | null
  paymentPending: boolean
  paymentError: string | null
  naturalDonation: NaturalDonationWithItems | null
  naturalImageError: string | null
  pendingImages: PendingImage[]
  uploadPending: boolean
  onRetryPayment: () => Promise<void>
  onRetryImages: () => Promise<void>
  onAnotherDonation: () => void
}

function ThankYouPanel({
  method,
  financialDonation,
  paymentStatus,
  paymentPending,
  paymentError,
  naturalDonation,
  naturalImageError,
  pendingImages,
  uploadPending,
  onRetryPayment,
  onRetryImages,
  onAnotherDonation,
}: ThankYouPanelProps) {
  const isFinancial = method === 'financial'

  return (
    <section
      role="status"
      aria-live="polite"
      className="donation-thanks rounded-[24px] border border-border bg-surface-raised p-5 text-center sm:p-8"
    >
      <svg
        viewBox="0 0 120 110"
        aria-hidden="true"
        className="mx-auto mb-4 size-20 overflow-visible"
      >
        <path
          className="donation-thanks-heart"
          d="M60 104C20 76 4 54 4 34 4 16 18 4 34 4c12 0 21 7 26 16 5-9 14-16 26-16 16 0 30 12 30 30 0 20-16 42-56 70z"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <p className="text-xs font-extrabold tracking-[.14em] text-primary uppercase">
        {isFinancial ? 'Don financier enregistré' : 'Proposition enregistrée'}
      </p>
      <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
        Merci pour votre générosité.
      </h2>
      {isFinancial && financialDonation ? (
        <div className="mx-auto mt-3 max-w-xl">
          <p className="leading-relaxed text-muted">
            Votre don de{' '}
            <strong className="text-foreground">
              {formatAmount(financialDonation.amount)}
            </strong>{' '}
            a bien été enregistré.{' '}
            {paymentStatus?.status === 'Success'
              ? 'Le paiement est confirmé en mode simulation.'
              : 'La confirmation de paiement simulé reste en attente.'}
          </p>
          <p className="mt-2 rounded-2xl bg-secondary-soft p-3 text-sm leading-relaxed">
            Aucun paiement réel n’a été effectué.
          </p>
          {paymentStatus?.reference_payment && (
            <p className="mt-3 text-sm text-muted">
              Référence de simulation :{' '}
              <span className="font-mono font-bold text-foreground">
                {paymentStatus.reference_payment}
              </span>
            </p>
          )}
          {paymentError && (
            <>
              <p role="alert" className="mt-3 text-sm text-danger">
                {paymentError}
              </p>
              <button
                type="button"
                onClick={() => void onRetryPayment()}
                disabled={paymentPending}
                className="mt-3 min-h-11 rounded-full border border-primary px-4 font-bold text-accent-text disabled:opacity-60"
              >
                {paymentPending ? 'Vérification…' : 'Réessayer la confirmation'}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="mx-auto mt-3 max-w-xl">
          <p className="leading-relaxed text-muted">
            Votre proposition est en attente d’étude par l’équipe MARVEL. Une déclaration
            ne signifie pas encore que les objets ont été acceptés ou collectés.
          </p>
          {naturalImageError && (
            <>
              <p role="alert" className="mt-3 text-sm text-danger">
                {naturalImageError}
              </p>
              {pendingImages.length > 0 && (
                <button
                  type="button"
                  onClick={() => void onRetryImages()}
                  disabled={uploadPending}
                  className="mt-3 min-h-11 rounded-full border border-primary px-4 font-bold text-accent-text disabled:opacity-60"
                >
                  {uploadPending ? 'Envoi des photos…' : 'Réessayer l’envoi des photos'}
                </button>
              )}
            </>
          )}
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/espace-donateur"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover"
        >
          {isFinancial ? 'Retrouver mes dons' : 'Suivre ma proposition'}
          <ActionArrow className="ml-2" />
        </Link>
        <button
          type="button"
          onClick={onAnotherDonation}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-5 font-bold transition hover:border-primary"
        >
          Faire un autre don
        </button>
      </div>
      {naturalDonation && (
        <span className="sr-only">
          Référence de proposition {naturalDonation.id_don_n}
        </span>
      )}
    </section>
  )
}
