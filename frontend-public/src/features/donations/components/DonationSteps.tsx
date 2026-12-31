import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import Skeleton from '@/components/feedback/Skeleton.tsx'
import ActionArrow from '@/components/icons/ActionArrow.tsx'
import { HeartIcon, LockIcon } from '@/components/icons/index.tsx'
import type { Campaign } from '@/features/campaigns/types.ts'
import type { DonationMethod } from '@/features/donations/components/DonationMethodSelector.tsx'
import type {
  NaturalDonationDraftItem,
  ObjectState,
  ObjectType,
  RecoveryMode,
} from '@/features/donations/types.ts'
import { objectStateLabels } from '@/features/donations/presentation.ts'
import { formatAmount } from '@/lib/format.ts'

type StepHeadingProps = {
  number: number
  title: string
  description: string
}

function StepHeading({ number, title, description }: StepHeadingProps) {
  return (
    <header className="mb-6">
      <span className="mb-2 inline-block text-xs font-extrabold tracking-[0.1em] text-violet-text uppercase">
        Étape {number} sur 5
      </span>
      <h2 className="font-display text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 leading-relaxed text-muted">{description}</p>
    </header>
  )
}

type DonationTypeStepProps = {
  value: DonationMethod | null
  onChange: (method: DonationMethod) => void
  onDoubleClick: () => void
}

export function DonationTypeStep({
  value,
  onChange,
  onDoubleClick,
}: DonationTypeStepProps) {
  const options: {
    id: DonationMethod
    title: string
    description: string
    tag: string
    icon: 'money' | 'nature'
  }[] = [
    {
      id: 'financial',
      title: 'Don financier',
      description: 'Le montant de votre choix, pour la campagne qui vous parle.',
      tag: 'Paiement simulé',
      icon: 'money',
    },
    {
      id: 'natural',
      title: 'Don en nature',
      description: 'Proposez des objets utiles ; on organise la remise ensemble.',
      tag: 'Sur proposition',
      icon: 'nature',
    },
  ]

  return (
    <>
      <StepHeading
        number={1}
        title="Comment souhaitez-vous donner ?"
        description="Deux chemins, un même élan."
      />
      <fieldset className="m-0 grid min-w-0 gap-4 border-0 p-0 md:grid-cols-2">
        <legend className="sr-only">Choisir le type de don</legend>
        {options.map((option) => {
          const selected = value === option.id
          return (
            <label
              key={option.id}
              onDoubleClick={onDoubleClick}
              className={`donation-choice-card group relative flex min-h-[245px] cursor-pointer flex-col items-start gap-2 overflow-hidden rounded-[22px] border-[1.5px] p-5 transition duration-300 sm:p-6 ${
                selected
                  ? 'border-primary shadow-[0_0_0_4px_var(--color-primary-soft),0_16px_40px_rgba(27,15,59,.12)]'
                  : 'border-border bg-surface hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl'
              }`}
            >
              <input
                className="sr-only"
                type="radio"
                name="donation-method"
                value={option.id}
                checked={selected}
                onChange={() => onChange(option.id)}
              />
              <span
                aria-hidden="true"
                className={`grid size-14 place-items-center rounded-[18px] text-surface-inverted transition duration-500 group-hover:scale-110 group-hover:-rotate-6 ${
                  option.icon === 'money' ? 'bg-primary' : 'bg-champagne'
                }`}
              >
                {option.icon === 'money' ? <FinanceIcon /> : <BoxIcon />}
              </span>
              <span className="mt-2 font-display text-xl font-bold">{option.title}</span>
              <span className="text-sm leading-relaxed text-muted">
                {option.description}
              </span>
              <span
                className={`mt-auto inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-bold ${
                  option.id === 'financial'
                    ? 'border-primary/40 text-accent-text'
                    : 'border-border text-muted'
                }`}
              >
                {option.tag}
              </span>
              <span
                aria-hidden="true"
                className={`absolute top-4 right-4 grid size-7 place-items-center rounded-full bg-primary text-primary-foreground transition ${
                  selected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                }`}
              >
                <CheckIcon />
              </span>
            </label>
          )
        })}
      </fieldset>
    </>
  )
}

type CampaignStepProps = {
  campaigns: Campaign[]
  loading: boolean
  error: string | null
  selectedId: string
  onSelect: (campaignId: string) => void
  onDoubleClick: () => void
}

export function CampaignStep({
  campaigns,
  loading,
  error,
  selectedId,
  onSelect,
  onDoubleClick,
}: CampaignStepProps) {
  return (
    <>
      <StepHeading
        number={2}
        title="Quelle campagne soutenir ?"
        description="Votre don aidera une action concrète. Choisissez la campagne qui vous parle."
      />
      {loading ? (
        <div
          role="status"
          aria-label="Chargement des campagnes"
          aria-busy="true"
          className="grid gap-3"
        >
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="flex gap-4 rounded-2xl border border-border p-4"
            >
              <Skeleton className="size-5 shrink-0 rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-5 w-2/3 rounded-full" />
                <Skeleton className="h-4 w-full rounded-full" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <p role="alert" className="rounded-2xl bg-danger/10 p-4 text-sm text-danger">
          Impossible de charger les campagnes : {error}
        </p>
      ) : campaigns.length === 0 ? (
        <p className="rounded-2xl border border-border p-5 text-muted">
          Aucune campagne n’est ouverte aux dons pour le moment.
        </p>
      ) : (
        <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
          <legend className="sr-only">Campagne à soutenir</legend>
          {campaigns.map((campaign) => {
            const selected = selectedId === campaign.id_campaign
            const progress = Math.min(
              100,
              Math.max(
                0,
                campaign.progress_percent ||
                  (Number(campaign.goal) > 0
                    ? (Number(campaign.collected_amount) / Number(campaign.goal)) * 100
                    : 0),
              ),
            )

            return (
              <label
                key={campaign.id_campaign}
                onDoubleClick={onDoubleClick}
                className={`group relative flex cursor-pointer items-center gap-3 rounded-[20px] border-[1.5px] bg-surface p-3 pr-12 transition duration-300 hover:translate-x-1 hover:shadow-md sm:gap-4 ${
                  selected
                    ? 'border-primary shadow-[0_0_0_4px_var(--color-primary-soft)]'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="donation-campaign"
                  value={campaign.id_campaign}
                  checked={selected}
                  onChange={() => onSelect(campaign.id_campaign)}
                />
                {campaign.image_url ? (
                  <img
                    src={campaign.image_url}
                    alt=""
                    loading="lazy"
                    className="size-[68px] shrink-0 rounded-[14px] object-cover sm:size-[88px]"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid size-[68px] shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-primary/25 via-secondary/25 to-champagne sm:size-[88px]"
                  >
                    <HeartIcon className="size-8 text-primary" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display font-bold sm:text-lg">
                    {campaign.title}
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-muted sm:text-sm">
                    {Math.round(progress)} % atteints
                    {campaign.finish_at
                      ? ` · jusqu’au ${new Intl.DateTimeFormat('fr-DZ', {
                          dateStyle: 'medium',
                        }).format(new Date(campaign.finish_at))}`
                      : ''}
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-2 block h-1.5 overflow-hidden rounded-full bg-track"
                  >
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-primary to-secondary"
                      style={{ width: `${progress}%` }}
                    />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 right-3 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground transition ${
                    selected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                  }`}
                >
                  <CheckIcon />
                </span>
              </label>
            )
          })}
        </fieldset>
      )}
      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-secondary-soft p-4 text-sm leading-relaxed">
        <HeartIcon className="mt-0.5 size-4 shrink-0 text-violet-text" />
        <span>
          Les campagnes affichées proviennent du catalogue MARVEL. Le don sera rattaché à
          celle que vous sélectionnez.
        </span>
      </p>
    </>
  )
}

type AmountStepProps = {
  amount: string
  onAmountChange: (amount: string) => void
  campaign: Campaign | undefined
  onDoubleClick: () => void
}

const suggestedAmounts = ['500', '1000', '2500', '5000']

export function AmountStep({
  amount,
  onAmountChange,
  campaign,
  onDoubleClick,
}: AmountStepProps) {
  const numericAmount = Number(amount) || 0
  const goal = Number(campaign?.goal) || 0
  const collected = Number(campaign?.collected_amount) || 0
  const before = goal > 0 ? Math.min(100, (collected / goal) * 100) : 0
  const after = goal > 0 ? Math.min(100, ((collected + numericAmount) / goal) * 100) : 0

  return (
    <>
      <StepHeading
        number={3}
        title="Quel montant ?"
        description="Chaque montant compte. Choisissez celui qui vous convient."
      />
      <div className="grid gap-5">
        <output
          aria-live="polite"
          className="bg-gradient-to-r from-primary to-secondary bg-clip-text py-2 text-center font-display text-5xl leading-none font-extrabold tracking-tight text-transparent sm:text-7xl"
        >
          {formatAmount(numericAmount)}
        </output>

        <fieldset className="m-0 grid min-w-0 grid-cols-2 gap-2 border-0 p-0 sm:grid-cols-4">
          <legend className="sr-only">Montants suggérés</legend>
          {suggestedAmounts.map((suggestion) => (
            <label
              key={suggestion}
              onDoubleClick={onDoubleClick}
              className="cursor-pointer"
            >
              <input
                className="peer sr-only"
                type="radio"
                name="suggested-amount"
                value={suggestion}
                checked={amount === suggestion}
                onChange={() => onAmountChange(suggestion)}
              />
              <span className="flex min-h-[52px] items-center justify-center rounded-2xl border-[1.5px] border-border bg-surface px-3 text-sm font-extrabold transition duration-200 peer-checked:scale-[1.03] peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-surface peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary hover:-translate-y-0.5 hover:border-foreground sm:text-base">
                {formatAmount(suggestion)}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="grid gap-2">
          <label
            htmlFor="donation-amount-range"
            className="flex flex-wrap justify-between gap-2 text-sm font-semibold text-muted"
          >
            <span>Ajuster le montant</span>
            <span>100 Da – 10 000 Da</span>
          </label>
          <input
            id="donation-amount-range"
            type="range"
            min="100"
            max="10000"
            step="100"
            value={Math.min(10000, Math.max(100, numericAmount || 100))}
            onChange={(event) => onAmountChange(event.target.value)}
            className="h-2 w-full cursor-pointer accent-primary"
          />
          <label htmlFor="donation-amount-custom" className="mt-2 text-sm font-bold">
            Autre montant
          </label>
          <div className="relative">
            <input
              id="donation-amount-custom"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(event) => onAmountChange(event.target.value)}
              className="min-h-[52px] w-full rounded-2xl border-[1.5px] border-border bg-surface-muted px-4 pr-16 transition outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15"
              placeholder="Ex. 1 500"
            />
            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center font-bold text-muted">
              Da
            </span>
          </div>
        </div>

        {campaign && (
          <div className="rounded-[20px] border border-border bg-surface-raised p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
              <span className="max-w-[70%] truncate">« {campaign.title} »</span>
              <span className="rounded-full bg-surface px-2.5 py-1 text-xs text-muted">
                Aperçu estimé
              </span>
            </div>
            <div
              aria-label={`La campagne passerait de ${before.toFixed(1)} à ${after.toFixed(1)} pour cent`}
              role="img"
              className="relative h-3 overflow-hidden rounded-full bg-track"
            >
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-700"
                style={{ width: `${before}%` }}
              />
              <span
                className="absolute inset-y-0 rounded-full bg-[repeating-linear-gradient(45deg,var(--color-champagne)_0_6px,#ffd98a_6px_12px)] transition-all duration-700"
                style={{
                  left: `${before}%`,
                  width: `${Math.max(0, after - before)}%`,
                }}
              />
            </div>
            <p className="mt-2 mb-0 text-xs leading-relaxed text-muted">
              Avec votre don, l’avancement estimé passerait de {before.toFixed(1)} % à{' '}
              {after.toFixed(1)} %.
            </p>
          </div>
        )}
      </div>
    </>
  )
}

type NaturalItemsStepProps = {
  items: NaturalDonationDraftItem[]
  objectTypes: ObjectType[]
  loading: boolean
  error: string | null
  onUpdate: (localId: string, patch: Partial<NaturalDonationDraftItem>) => void
  onAdd: () => void
  onRemove: (localId: string) => void
}

export function NaturalItemsStep({
  items,
  objectTypes,
  loading,
  error,
  onUpdate,
  onAdd,
  onRemove,
}: NaturalItemsStepProps) {
  return (
    <>
      <StepHeading
        number={2}
        title="Que souhaitez-vous donner ?"
        description="Ajoutez un ou plusieurs objets, puis indiquez leur quantité et leur état."
      />
      {loading ? (
        <div
          role="status"
          aria-label="Chargement des types d’objets"
          aria-busy="true"
          className="space-y-4"
        >
          {[0, 1].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-border p-4"
            >
              <Skeleton className="mb-4 h-5 w-40 rounded-full" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-12 rounded-xl" />
                <Skeleton className="h-12 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <p role="alert" className="rounded-2xl bg-danger/10 p-4 text-sm text-danger">
          Impossible de charger les types d’objets : {error}
        </p>
      ) : objectTypes.length === 0 ? (
        <p className="rounded-2xl border border-border p-5 text-muted">
          Aucun type d’objet n’est disponible pour le moment.
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => (
            <section
              key={item.localId}
              aria-labelledby={`donation-item-${item.localId}`}
              className="rounded-[22px] border border-border bg-surface p-4 sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3
                  id={`donation-item-${item.localId}`}
                  className="font-display text-lg font-bold"
                >
                  Objet {index + 1}
                </h3>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.localId)}
                    className="rounded-md px-2 py-1 text-sm font-bold text-danger underline underline-offset-4"
                  >
                    Retirer
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Catégorie" htmlFor={`donation-object-${item.localId}`}>
                  <div className="relative">
                    <select
                      id={`donation-object-${item.localId}`}
                      value={item.id_object}
                      onChange={(event) =>
                        onUpdate(item.localId, { id_object: event.target.value })
                      }
                      className={`${inputClass} appearance-none pr-12`}
                    >
                      <option value="">Choisir une catégorie</option>
                      {objectTypes.map((type) => (
                        <option key={type.id_object} value={type.id_object}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </div>
                </Field>
                <Field label="Quantité" htmlFor={`donation-quantity-${item.localId}`}>
                  <input
                    id={`donation-quantity-${item.localId}`}
                    type="number"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    value={item.declared_quantity}
                    onChange={(event) =>
                      onUpdate(item.localId, { declared_quantity: event.target.value })
                    }
                    className={`${inputClass} donation-quantity-input`}
                  />
                </Field>
                <Field label="État de l’objet" htmlFor={`donation-state-${item.localId}`}>
                  <div className="relative">
                    <select
                      id={`donation-state-${item.localId}`}
                      value={item.declared_state}
                      onChange={(event) =>
                        onUpdate(item.localId, {
                          declared_state: event.target.value as ObjectState,
                        })
                      }
                      className={`${inputClass} appearance-none pr-12`}
                    >
                      {Object.entries(objectStateLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </div>
                </Field>
                <Field
                  label="Photo (facultative)"
                  htmlFor={`donation-photo-${item.localId}`}
                >
                  <input
                    id={`donation-photo-${item.localId}`}
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      onUpdate(item.localId, { image: event.target.files?.[0] })
                    }
                    className="block min-h-[52px] w-full rounded-2xl border-[1.5px] border-border bg-surface-muted px-3 py-2 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary/15 file:px-3 file:py-1 file:font-bold file:text-accent-text"
                  />
                </Field>
              </div>
              {item.image && (
                <p className="mt-2 truncate text-xs text-muted">
                  Photo choisie : {item.image.name}
                </p>
              )}
              <Field
                label="Description (facultative)"
                htmlFor={`donation-description-${item.localId}`}
                className="mt-4"
              >
                <textarea
                  id={`donation-description-${item.localId}`}
                  rows={3}
                  maxLength={500}
                  value={item.description}
                  onChange={(event) =>
                    onUpdate(item.localId, { description: event.target.value })
                  }
                  placeholder="Ex. vêtements d’hiver pour enfants, produits encore emballés…"
                  className={`${inputClass} h-auto min-h-24 resize-none py-3`}
                />
              </Field>
            </section>
          ))}
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-4 font-bold text-accent-text transition hover:bg-primary/10"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              +
            </span>
            Ajouter un objet
          </button>
        </div>
      )}
      <p className="mt-4 rounded-2xl bg-champagne/30 p-4 text-sm leading-relaxed">
        La déclaration est étudiée par l’équipe. L’acceptation et la remise ne sont pas
        automatiques.
      </p>
    </>
  )
}

type HandoverStepProps = {
  recoveryMode: RecoveryMode
  address: string
  onModeChange: (mode: RecoveryMode) => void
  onAddressChange: (address: string) => void
}

export function HandoverStep({
  recoveryMode,
  address,
  onModeChange,
  onAddressChange,
}: HandoverStepProps) {
  return (
    <>
      <StepHeading
        number={3}
        title="Comment nous le remettre ?"
        description="Vous choisissez le mode de remise. L’équipe confirme les modalités après étude."
      />
      <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2">
        <legend className="sr-only">Mode de remise</legend>
        {(
          [
            ['Deposit', 'Je le déposerai', 'Lors d’une collecte ou sur rendez-vous.'],
            [
              'Collect',
              'Je souhaite une collecte',
              'L’équipe conviendra avec vous de la suite.',
            ],
          ] as const
        ).map(([mode, title, description]) => {
          const selected = recoveryMode === mode
          return (
            <label
              key={mode}
              className={`relative flex min-h-[110px] cursor-pointer items-center gap-4 rounded-[20px] border-[1.5px] p-4 transition hover:-translate-y-0.5 ${
                selected
                  ? 'border-primary bg-primary/5 shadow-[0_0_0_4px_var(--color-primary-soft)]'
                  : 'border-border bg-surface hover:border-primary/50'
              }`}
            >
              <input
                className="sr-only"
                type="radio"
                name="donation-recovery-mode"
                value={mode}
                checked={selected}
                onChange={() => onModeChange(mode)}
              />
              <span
                className={`grid size-12 shrink-0 place-items-center rounded-2xl ${mode === 'Deposit' ? 'bg-primary/20 text-accent-text' : 'bg-champagne text-surface-inverted'}`}
              >
                {mode === 'Deposit' ? <PinIcon /> : <HomeIcon />}
              </span>
              <span className="min-w-0">
                <span className="block font-bold">{title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">
                  {description}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground transition ${
                  selected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                }`}
              >
                <CheckIcon />
              </span>
            </label>
          )
        })}
      </fieldset>
      {recoveryMode === 'Collect' ? (
        <div className="mt-5">
          <Field label="Adresse de collecte" htmlFor="donation-collection-address">
            <textarea
              id="donation-collection-address"
              value={address}
              onChange={(event) => onAddressChange(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Adresse complète où l’équipe peut récupérer les objets"
              className={`${inputClass} h-auto min-h-24 resize-y py-3`}
            />
          </Field>
          <p className="mt-2 flex items-start gap-2 rounded-2xl bg-secondary-soft p-4 text-sm leading-relaxed">
            <CalendarIcon className="mt-0.5 size-4 shrink-0 text-violet-text" />
            La date et l’horaire seront confirmés par l’équipe après étude de votre
            demande.
          </p>
        </div>
      ) : (
        <p className="mt-5 flex items-start gap-2 rounded-2xl bg-secondary-soft p-4 text-sm leading-relaxed">
          <CalendarIcon className="mt-0.5 size-4 shrink-0 text-violet-text" />
          Les prochaines collectes sont annoncées dans les événements. L’équipe vous
          confirmera le lieu après validation.
        </p>
      )}
    </>
  )
}

type AccountStepProps = {
  authenticated: boolean
}

export function AccountStep({ authenticated }: AccountStepProps) {
  return (
    <>
      <StepHeading
        number={4}
        title="Et vous ?"
        description="Un compte est nécessaire pour enregistrer et suivre votre don."
      />
      <section
        className={`rounded-[22px] border-[1.5px] p-5 sm:p-6 ${
          authenticated
            ? 'border-success/50 bg-success/10'
            : 'border-dashed border-border bg-surface-raised'
        }`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <span
            className={`grid size-13 shrink-0 place-items-center rounded-full ${
              authenticated
                ? 'bg-gradient-to-br from-primary to-champagne text-surface-inverted'
                : 'border border-dashed border-border bg-surface text-muted'
            }`}
          >
            {authenticated ? <CheckIcon /> : <UserCircleIcon />}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-bold">
              {authenticated ? 'Vous êtes connecté·e' : 'Connectez-vous pour continuer'}
            </h3>
            <p className="mt-1 mb-0 text-sm leading-relaxed text-muted">
              {authenticated
                ? 'Votre don sera associé à votre compte. Vous pourrez le retrouver dans votre espace donateur.'
                : 'Pas encore de compte ? L’inscription prend une minute. Vos choix seront conservés pendant cette visite.'}
            </p>
          </div>
        </div>
        {!authenticated && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/auth?mode=login&next=%2Fdon"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 font-bold text-primary-foreground transition hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              Se connecter <ActionArrow className="ml-2" />
            </Link>
            <Link
              to="/auth?mode=register&next=%2Fdon"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-surface px-5 font-bold transition hover:border-primary"
            >
              Créer un compte
            </Link>
          </div>
        )}
      </section>
      <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-muted">
        <LockIcon className="mt-0.5 size-4 shrink-0" />
        Vos coordonnées ne sont pas affichées publiquement. Un don anonyme reste visible
        dans votre propre espace.
      </p>
    </>
  )
}

type FinancialReviewStepProps = {
  campaign: Campaign | undefined
  amount: string
  anonymous: boolean
  pending: boolean
  error: string | null
  onConfirm: () => Promise<void>
}

export function FinancialReviewStep({
  campaign,
  amount,
  anonymous,
  pending,
  error,
  onConfirm,
}: FinancialReviewStepProps) {
  return (
    <>
      <StepHeading
        number={5}
        title="On relit, et c’est parti."
        description="Vérifiez votre don avant de le confirmer. Le paiement est simulé."
      />
      <div className="grid items-center gap-5 lg:grid-cols-2">
        <dl className="m-0">
          <ReviewRow label="Campagne" value={campaign?.title ?? 'À sélectionner'} />
          <ReviewRow
            label="Donateur"
            value={anonymous ? 'Anonyme sur le justificatif' : 'Votre compte'}
          />
          <ReviewRow label="Paiement" value="Simulé — aucun débit réel" />
          <div className="flex items-baseline justify-between gap-4 border-t-2 border-dashed border-border pt-4">
            <dt className="font-display text-lg font-extrabold">Total</dt>
            <dd className="m-0 font-display text-2xl font-extrabold">
              {formatAmount(amount)}
            </dd>
          </div>
        </dl>

        <div
          aria-label="Illustration du paiement simulé, aucune carte bancaire n’est utilisée"
          role="img"
          className="relative flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#1b0f3b_0%,#3b2380_55%,#ff6b4a_140%)] p-5 text-white shadow-[0_24px_50px_rgba(27,15,59,.35)] sm:p-6"
        >
          <span
            aria-hidden="true"
            className="absolute -right-12 -bottom-16 size-48 rounded-full border border-white/25 shadow-[0_0_0_20px_rgba(255,255,255,.05)]"
          />
          <div className="flex items-center justify-between">
            <span className="h-8 w-11 rounded-lg bg-gradient-to-br from-champagne to-[#d8bf74]" />
            <span className="font-display font-extrabold tracking-[.14em]">
              MAR<span className="text-primary">V</span>EL
            </span>
          </div>
          <span className="font-display text-sm font-bold tracking-[.14em] text-white/85">
            •••• •••• •••• DÉMO
          </span>
          <div className="flex items-end justify-between gap-2 text-xs font-bold tracking-[.08em] uppercase">
            <span>
              Paiement
              <br />
              simulé
            </span>
            <strong className="font-display text-xl tracking-normal text-white normal-case sm:text-2xl">
              {formatAmount(amount)}
            </strong>
          </div>
        </div>
      </div>
      <p className="mt-4 rounded-2xl bg-secondary-soft p-4 text-sm leading-relaxed">
        Aucun numéro de carte n’est demandé. Le backend confirme une simulation ; aucun
        paiement réel n’est effectué.
      </p>
      <HoldToConfirmButton
        label="Maintenir pour donner"
        pendingLabel="Simulation en cours…"
        help="Maintenez le bouton jusqu’au bout, ou utilisez Entrée. Aucun paiement réel ne sera effectué."
        pending={pending}
        onConfirm={onConfirm}
      />
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  )
}

type NaturalReviewStepProps = {
  items: NaturalDonationDraftItem[]
  objectTypes: ObjectType[]
  recoveryMode: RecoveryMode
  address: string
  consent: boolean
  onConsentChange: (consent: boolean) => void
  pending: boolean
  error: string | null
  onConfirm: () => Promise<void>
}

export function NaturalReviewStep({
  items,
  objectTypes,
  recoveryMode,
  address,
  consent,
  onConsentChange,
  pending,
  error,
  onConfirm,
}: NaturalReviewStepProps) {
  const objectNames = new Map(objectTypes.map((item) => [item.id_object, item.name]))

  return (
    <>
      <StepHeading
        number={5}
        title="Tout est prêt ?"
        description="Relisez votre proposition. L’équipe l’étudiera avant toute collecte ou remise."
      />
      <dl className="m-0">
        <ReviewRow
          label="Mode de remise"
          value={recoveryMode === 'Collect' ? 'Collecte à votre adresse' : 'Dépôt'}
        />
        {recoveryMode === 'Collect' && <ReviewRow label="Adresse" value={address} />}
        <ReviewRow
          label="Objets proposés"
          value={items
            .map((item) => {
              const objectName = objectNames.get(item.id_object) ?? 'Objet'
              return `${objectName} · ${item.declared_quantity} · ${objectStateLabels[item.declared_state]}`
            })
            .join(' ; ')}
        />
      </dl>
      <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => onConsentChange(event.target.checked)}
          className="mt-1 size-5 shrink-0 accent-primary"
        />
        <span>
          J’ai compris que ma proposition sera étudiée par l’équipe avant toute collecte
          ou dépôt.
        </span>
      </label>
      <HoldToConfirmButton
        label="Maintenir pour envoyer"
        pendingLabel="Envoi en cours…"
        help="Maintenez le bouton jusqu’au bout, ou utilisez Entrée pour envoyer votre proposition."
        pending={pending}
        disabled={!consent}
        onConfirm={onConfirm}
      />
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  )
}

type HoldToConfirmButtonProps = {
  label: string
  pendingLabel: string
  help: string
  pending: boolean
  disabled?: boolean
  onConfirm: () => Promise<void>
}

function HoldToConfirmButton({
  label,
  pendingLabel,
  help,
  pending,
  disabled = false,
  onConfirm,
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0)
  const animationFrame = useRef<number | null>(null)
  const startedAt = useRef(0)
  const triggered = useRef(false)

  function reset() {
    if (animationFrame.current !== null) {
      cancelAnimationFrame(animationFrame.current)
      animationFrame.current = null
    }
    setProgress(0)
  }

  async function confirm() {
    if (triggered.current || pending || disabled) return
    triggered.current = true
    try {
      await onConfirm()
    } finally {
      triggered.current = false
      setProgress(0)
    }
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (pending || disabled || (event.button !== undefined && event.button !== 0)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void confirm()
      return
    }
    startedAt.current = performance.now()
    event.currentTarget.setPointerCapture?.(event.pointerId)

    const frame = (now: number) => {
      const nextProgress = Math.min((now - startedAt.current) / 1200, 1)
      setProgress(nextProgress)
      if (nextProgress < 1) {
        animationFrame.current = requestAnimationFrame(frame)
      } else {
        animationFrame.current = null
        void confirm()
      }
    }
    animationFrame.current = requestAnimationFrame(frame)
  }

  function onPointerUp() {
    if (progress < 1) reset()
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        aria-describedby="donation-hold-help"
        aria-disabled={disabled || pending}
        aria-label={pending ? pendingLabel : label}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={reset}
        onLostPointerCapture={onPointerUp}
        onClick={(event) => {
          if (event.detail === 0) void confirm()
        }}
        onContextMenu={(event) => event.preventDefault()}
        className="group relative block min-h-16 w-full touch-none overflow-hidden rounded-full bg-primary font-extrabold text-primary-foreground shadow-[0_14px_32px_rgba(255,107,74,.32)] transition select-none hover:shadow-[0_18px_40px_rgba(255,107,74,.42)] active:scale-[.98] aria-disabled:cursor-not-allowed aria-disabled:opacity-60 motion-reduce:transition-none"
      >
        <span className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-4 text-center">
          <HeartIcon className="size-5 fill-current" />
          {pending ? pendingLabel : label}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 flex items-center justify-center gap-2 bg-[linear-gradient(90deg,#1b0f3b,#4b2a8f)] px-5 font-extrabold text-white"
          style={{ width: `${Math.max(progress * 100, 0)}%` }}
        >
          <HeartIcon className="size-5 shrink-0 fill-current" />
          <span className="whitespace-nowrap">{pending ? pendingLabel : label}</span>
        </span>
      </button>
      <div
        className="mt-2 h-1 overflow-hidden rounded-full bg-track"
        role="progressbar"
        aria-label="Progression de la confirmation"
        aria-valuenow={Math.round(progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span
          className="block h-full rounded-full bg-secondary transition-[width] duration-100"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <p
        id="donation-hold-help"
        className="mt-2 mb-0 text-center text-xs leading-relaxed text-muted"
      >
        {disabled ? 'Cochez la case pour confirmer votre compréhension.' : help}
      </p>
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed border-border py-3 text-sm last:border-0">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="m-0 max-w-[68%] text-right font-bold break-words">{value || '—'}</dd>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  children,
  className = '',
}: {
  label: string
  htmlFor: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`grid gap-2 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-bold">
        {label}
      </label>
      {children}
    </div>
  )
}

const inputClass =
  'min-h-[52px] w-full rounded-2xl border-[1.5px] border-border bg-surface-muted px-4 text-foreground outline-none transition focus:border-secondary focus:ring-4 focus:ring-secondary/15'

function FinanceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-7"
    >
      <circle cx="9" cy="14" r="6" />
      <path d="M14.5 4.6A6 6 0 1 1 18 15.3M10.5 11.5H8.8a1.3 1.3 0 0 0 0 2.6h.4a1.3 1.3 0 0 1 0 2.6H7.5M9 10.5v1M9 16.7v1" />
    </svg>
  )
}

function BoxIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="size-7"
    >
      <path d="m3 8 9-5 9 5v8l-9 5-9-5z" />
      <path d="m3 8 9 5 9-5m-9 5v8" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      className="size-4"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="size-6"
    >
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="size-6"
    >
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" />
    </svg>
  )
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4m8-4v4" />
    </svg>
  )
}

function UserCircleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="size-6"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}
