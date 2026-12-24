import { HeartIcon } from '@/components/icons/index.tsx'
import type { DonationMethod } from '@/features/donations/components/DonationMethodSelector.tsx'

type DonationStepId =
  'type' | 'campaign' | 'amount' | 'items' | 'handover' | 'you' | 'pay' | 'send'

type DonationStepperProps = {
  method: DonationMethod | null
  index: number
  finished: boolean
  onStepSelect: (index: number) => void
}

const stepPaths: Record<DonationMethod, { id: DonationStepId; label: string }[]> = {
  financial: [
    { id: 'type', label: 'Type' },
    { id: 'campaign', label: 'Campagne' },
    { id: 'amount', label: 'Montant' },
    { id: 'you', label: 'Vous' },
    { id: 'pay', label: 'Paiement' },
  ],
  natural: [
    { id: 'type', label: 'Type' },
    { id: 'items', label: 'Vos objets' },
    { id: 'handover', label: 'Remise' },
    { id: 'you', label: 'Vous' },
    { id: 'send', label: 'Envoi' },
  ],
}

export type { DonationStepId }

export default function DonationStepper({
  method,
  index,
  finished,
  onStepSelect,
}: DonationStepperProps) {
  const path = stepPaths[method ?? 'financial']
  const steps = [...path, { id: 'type' as const, label: 'Merci' }]
  const progress = finished ? 100 : (index / path.length) * 100
  const currentLabel = finished ? 'Merci' : path[index]?.label

  return (
    <div className="mb-5 rounded-[26px] border border-border bg-surface/80 p-4 shadow-sm backdrop-blur-xl sm:p-5">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute top-[19px] right-[8.3%] left-[8.3%] h-1 rounded-full bg-track sm:top-5"
        >
          <span
            className="donation-stepper-fill relative block h-full rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
        <ol
          aria-label="Étapes du don"
          className="relative m-0 grid list-none grid-cols-6 p-0"
        >
          {steps.map((step, stepIndex) => {
            const isFinal = stepIndex === path.length
            const isCurrent = finished ? isFinal : stepIndex === index && !isFinal
            const isDone = finished || (!isFinal && stepIndex < index)
            const isSelectable = isDone && !finished && !isFinal
            const label = isFinal ? 'Merci' : step.label

            return (
              <li
                key={`${stepIndex}-${label}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex justify-center ${
                  isCurrent ? 'donation-step-current' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={!isSelectable}
                  aria-label={`${isFinal ? '' : `Étape ${stepIndex + 1} : `}${label}${
                    isDone && !isFinal ? ', terminée' : isCurrent ? ', en cours' : ''
                  }`}
                  onClick={() => onStepSelect(stepIndex)}
                  className="group flex flex-col items-center gap-2 rounded-xl bg-transparent px-1 text-muted disabled:cursor-default"
                >
                  <span
                    className={`donation-step-dot relative grid size-[42px] place-items-center rounded-full border-2 bg-surface text-sm font-extrabold transition duration-300 ${
                      isCurrent
                        ? 'border-secondary text-foreground shadow-[0_0_0_6px_var(--color-secondary-soft)]'
                        : isDone
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border text-muted'
                    } ${isFinal && isCurrent ? 'bg-gradient-to-br from-primary to-secondary text-white' : ''} ${
                      isSelectable ? 'group-hover:scale-110' : ''
                    }`}
                  >
                    {isFinal ? (
                      <HeartIcon
                        className={`size-5 ${isCurrent ? 'fill-current' : ''}`}
                      />
                    ) : isDone ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        className="donation-step-check size-5"
                        aria-hidden="true"
                      >
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    ) : (
                      stepIndex + 1
                    )}
                  </span>
                  <span
                    className={`donation-step-label text-xs font-bold whitespace-nowrap sm:text-sm ${
                      isCurrent || isDone ? 'text-foreground' : 'text-muted'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
      <p aria-hidden="true" className="mt-3 text-center text-sm font-bold sm:hidden">
        {finished ? 'Merci !' : `Étape ${index + 1} sur 5 · ${currentLabel}`}
      </p>
    </div>
  )
}
