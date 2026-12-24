import { useState, type FormEvent } from 'react'

import type { FinancialDonationPayload } from '@/features/donations/types.ts'
import type { Campaign } from '@/features/campaigns/types.ts'

type FinancialDonationFormProps = {
  campaigns: Campaign[]
  campaignsLoading: boolean
  campaignsError: string | null
  pending: boolean
  error: string | null
  onSubmit: (payload: FinancialDonationPayload) => void
}

const suggestedAmounts = ['500', '1000', '2500']

export default function FinancialDonationForm({
  campaigns,
  campaignsLoading,
  campaignsError,
  pending,
  error,
  onSubmit,
}: FinancialDonationFormProps) {
  const [amount, setAmount] = useState('')
  const [campaignId, setCampaignId] = useState('')
  const [anonymous, setAnonymous] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({
      amount: amount.trim(),
      id_campaign: campaignId,
      is_anonymous: anonymous,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Votre don financier</h2>
        <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
          Choisissez une campagne et indiquez un montant en dinars algériens (Da).
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="donation-campaign"
          className="text-sm font-semibold text-foreground"
        >
          Campagne à soutenir
        </label>
        <select
          id="donation-campaign"
          required
          value={campaignId}
          onChange={(event) => setCampaignId(event.target.value)}
          disabled={campaignsLoading || campaigns.length === 0}
          className="bg-background min-h-12 w-full rounded-xl border border-border px-4 text-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        >
          <option value="">
            {campaignsLoading ? 'Chargement des campagnes…' : 'Sélectionner une campagne'}
          </option>
          {campaigns.map((campaign) => (
            <option key={campaign.id_campaign} value={campaign.id_campaign}>
              {campaign.title}
            </option>
          ))}
        </select>
        {campaignsError && (
          <p role="alert" className="text-destructive text-sm">
            {campaignsError}
          </p>
        )}
        {!campaignsLoading && !campaignsError && campaigns.length === 0 && (
          <p className="text-muted-foreground text-sm">
            Aucune campagne n’est disponible pour le moment.
          </p>
        )}
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-foreground">Montant du don</legend>
        <div className="flex flex-wrap gap-2">
          {suggestedAmounts.map((suggested) => (
            <button
              key={suggested}
              type="button"
              onClick={() => setAmount(suggested)}
              aria-pressed={amount === suggested}
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors motion-reduce:transition-none ${
                amount === suggested
                  ? 'border-primary bg-primary/10 text-accent-text'
                  : 'border-border text-foreground hover:border-primary'
              }`}
            >
              {suggested} Da
            </button>
          ))}
        </div>
        <div className="relative">
          <label className="sr-only" htmlFor="donation-amount">
            Montant personnalisé en Da
          </label>
          <input
            id="donation-amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="Autre montant"
            className="bg-background min-h-12 w-full rounded-xl border border-border px-4 pr-16 text-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm">
            Da
          </span>
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4">
        <input
          type="checkbox"
          checked={anonymous}
          onChange={(event) => setAnonymous(event.target.checked)}
          className="mt-1 size-4 accent-primary"
        />
        <span>
          <span className="block text-sm font-semibold text-foreground">
            Garder mon don anonyme
          </span>
          <span className="text-muted-foreground mt-1 block text-sm leading-relaxed">
            Votre don reste dans votre espace personnel. Votre identité n’apparaît pas sur
            le reçu.
          </span>
        </span>
      </label>

      {error && (
        <p
          role="alert"
          className="bg-destructive/10 text-destructive rounded-xl p-3 text-sm"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || campaignsLoading || campaigns.length === 0 || !campaignId}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
      >
        {pending ? 'Enregistrement…' : 'Valider mon don'}
      </button>
      <p className="text-muted-foreground text-xs leading-relaxed">
        Le paiement est actuellement simulé : aucun transfert réel n’est effectué et
        aucune donnée de carte bancaire n’est demandée.
      </p>
    </form>
  )
}
