import { useMemo } from 'react'

import type { DonationMethod } from '@/features/donations/components/DonationMethodSelector.tsx'
import type { DonationStepId } from '@/features/donations/components/DonationStepper.tsx'
import type {
  NaturalDonationDraftItem,
  ObjectType,
  RecoveryMode,
} from '@/features/donations/types.ts'
import { formatAmount } from '@/lib/format.ts'

type DonationHeartSummaryProps = {
  method: DonationMethod | null
  step: DonationStepId
  progress: number
  campaignTitle?: string
  amount: string
  items: NaturalDonationDraftItem[]
  objectTypes: ObjectType[]
  recoveryMode: RecoveryMode
  authenticated: boolean
  finished: boolean
}

const moods: Record<DonationStepId, string> = {
  type: 'Par où commencer ?',
  campaign: 'Une cause qui vous parle ?',
  amount: 'À votre mesure.',
  items: 'Tout peut servir.',
  handover: 'On s’organise.',
  you: 'Presque prêt·e.',
  pay: 'Dernière ligne droite.',
  send: 'Dernière ligne droite.',
}

export default function DonationHeartSummary({
  method,
  step,
  progress,
  campaignTitle,
  amount,
  items,
  objectTypes,
  recoveryMode,
  authenticated,
  finished,
}: DonationHeartSummaryProps) {
  const itemNames = useMemo(() => {
    const names = new Map(objectTypes.map((item) => [item.id_object, item.name]))
    return items
      .map((item) => names.get(item.id_object))
      .filter((name): name is string => Boolean(name))
      .join(', ')
  }, [items, objectTypes])

  const liquidOffset = Math.max(0, 104 - progress * 1.02)
  const totalLabel =
    finished || method === null
      ? formatAmount(0)
      : method === 'financial'
        ? formatAmount(amount || 0)
        : 'En nature'
  const summary = (
    <dl className="m-0">
      <SummaryRow
        label="Type"
        value={
          method === 'financial'
            ? 'Don financier'
            : method === 'natural'
              ? 'Don en nature'
              : ''
        }
      />
      {method === 'natural' ? (
        <>
          <SummaryRow label="Objets" value={itemNames} />
          <SummaryRow
            label="Quantité"
            value={items
              .map((item) => item.declared_quantity)
              .filter(Boolean)
              .join(', ')}
          />
          <SummaryRow
            label="Remise"
            value={recoveryMode === 'Collect' ? 'Collecte à votre adresse' : 'Dépôt'}
          />
        </>
      ) : (
        <SummaryRow
          label="Campagne"
          value={method === 'financial' ? (campaignTitle ?? '') : ''}
        />
      )}
      <SummaryRow label="Donateur" value={authenticated ? 'Connecté·e' : ''} />
    </dl>
  )

  return (
    <aside
      aria-label="Récapitulatif vivant de votre don"
      className="grid gap-3 lg:sticky lg:top-24"
    >
      <section
        className={`donation-heart-card flex items-center gap-4 rounded-3xl p-4 text-white sm:p-5 ${
          finished ? 'donation-heart-card--full' : ''
        }`}
      >
        <svg
          viewBox="0 0 120 110"
          aria-label={`Votre élan : ${Math.round(progress)} %`}
          role="img"
          className="donation-heart-svg h-[60px] w-[66px] shrink-0 overflow-visible sm:h-[70px] sm:w-[76px]"
        >
          <defs>
            <clipPath id="donation-heart-clip">
              <path d="M60 104C20 76 4 54 4 34 4 16 18 4 34 4c12 0 21 7 26 16 5-9 14-16 26-16 16 0 30 12 30 30 0 20-16 42-56 70z" />
            </clipPath>
            <linearGradient id="donation-heart-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff6b4a" />
              <stop offset="1" stopColor="#a478fa" />
            </linearGradient>
          </defs>
          <path
            fill="rgb(255 255 255 / 8%)"
            d="M60 104C20 76 4 54 4 34 4 16 18 4 34 4c12 0 21 7 26 16 5-9 14-16 26-16 16 0 30 12 30 30 0 20-16 42-56 70z"
          />
          <g clipPath="url(#donation-heart-clip)">
            <g
              className="donation-heart-level"
              style={{ transform: `translateY(${liquidOffset}px)` }}
            >
              <path
                className="donation-heart-wave donation-heart-wave--secondary"
                fill="#f7e7b6"
                opacity=".55"
                d="M0 4Q10 -2 20 4T40 4T60 4T80 4T100 4T120 4T140 4T160 4T180 4V140H0Z"
              />
              <path
                className="donation-heart-wave"
                fill="url(#donation-heart-gradient)"
                d="M0 8Q10 2 20 8T40 8T60 8T80 8T100 8T120 8T140 8T160 8T180 8V140H0Z"
              />
            </g>
          </g>
          <path
            fill="none"
            stroke="rgb(255 255 255 / 55%)"
            strokeWidth="3"
            d="M60 104C20 76 4 54 4 34 4 16 18 4 34 4c12 0 21 7 26 16 5-9 14-16 26-16 16 0 30 12 30 30 0 20-16 42-56 70z"
          />
        </svg>
        <div className="relative z-10 grid gap-0.5">
          <span className="text-[0.68rem] font-bold tracking-[0.12em] text-white/70 uppercase">
            Votre élan
          </span>
          <strong className="font-display text-base leading-tight sm:text-lg">
            {finished ? 'Merci !' : moods[step]}
          </strong>
          <span className="text-sm font-extrabold text-champagne">
            {Math.round(progress)} %
          </span>
        </div>
      </section>

      <section className="hidden rounded-[22px] border border-border bg-surface p-5 shadow-sm md:block">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold">Votre don</h2>
          <span className="rounded-full border border-primary/40 px-2.5 py-1 text-[0.68rem] font-bold text-accent-text">
            Démo
          </span>
        </div>
        {summary}
        <div className="mt-4 flex items-baseline justify-between gap-2 border-t-2 border-dashed border-border pt-4">
          <span className="text-sm font-bold text-muted">Montant</span>
          <strong className="font-display text-xl">{totalLabel}</strong>
        </div>
        <p className="mt-2 mb-0 text-xs leading-relaxed text-muted">
          Aucun paiement réel n’est effectué ; aucune donnée bancaire n’est demandée.
        </p>
      </section>

      <details className="rounded-2xl border border-border bg-surface p-4 shadow-sm md:hidden">
        <summary className="cursor-pointer font-bold">Voir le récapitulatif</summary>
        <div className="mt-3">
          {summary}
          <p className="mt-3 mb-0 font-bold">{totalLabel}</p>
        </div>
      </details>
    </aside>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-dashed border-border py-2 text-sm last:border-0">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd
        className={`m-0 max-w-[65%] text-right font-semibold break-words ${value ? '' : 'text-muted/50'}`}
      >
        {value || '—'}
      </dd>
    </div>
  )
}
