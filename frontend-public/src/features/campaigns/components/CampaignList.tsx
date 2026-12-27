import { useState } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '@/components/feedback/EmptyState.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Spinner from '@/components/feedback/Spinner.tsx'
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns.ts'
import CampaignCard from '@/features/campaigns/components/CampaignCard.tsx'
import HomeActionArrow from '@/features/home/components/HomeActionArrow.tsx'

const INITIAL_CAMPAIGNS = 3
const CAMPAIGNS_STEP = 3
const MAX_HOME_CAMPAIGNS = 6

export default function CampaignList() {
  const state = useCampaigns()
  const [visibleCount, setVisibleCount] = useState(INITIAL_CAMPAIGNS)

  if (state.status === 'loading') {
    return <Spinner label="Chargement des campagnes..." />
  }

  if (state.status === 'error') {
    return (
      <ErrorMessage
        message="Impossible de charger les campagnes. Réessayez dans un instant."
        retryLabel="Réessayer"
        onRetry={state.reload}
      />
    )
  }

  if (state.data.length === 0) {
    return <EmptyState message="Aucune campagne en cours pour le moment." />
  }

  const visibleCampaigns = state.data.slice(0, visibleCount)

  const canShowMore =
    visibleCount < state.data.length &&
    visibleCount < MAX_HOME_CAMPAIGNS

  const showAllCampaigns =
    visibleCount >= MAX_HOME_CAMPAIGNS ||
    visibleCount >= state.data.length

  return (
    <div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibleCampaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id_campaign}
            campaign={campaign}
          />
        ))}
      </div>

      {canShowMore && (
        <div className="mt-9 flex justify-center">
          <button
            type="button"
            onClick={() =>
              setVisibleCount((count) =>
                Math.min(count + CAMPAIGNS_STEP, MAX_HOME_CAMPAIGNS),
              )
            }
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-border px-7 text-sm font-bold text-foreground transition hover:border-primary hover:bg-primary-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Voir plus
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      )}

      {showAllCampaigns && (
        <div className="mt-9 flex justify-center">
          <Link
            to="/campagnes"
            className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Voir toutes les campagnes
            <HomeActionArrow />
          </Link>
        </div>
      )}
    </div>
  )
}
