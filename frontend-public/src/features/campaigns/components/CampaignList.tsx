import EmptyState from '@/components/feedback/EmptyState.tsx'
import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Spinner from '@/components/feedback/Spinner.tsx'
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns.ts'
import CampaignCard from '@/features/campaigns/components/CampaignCard.tsx'

export default function CampaignList() {
  const state = useCampaigns()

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

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {state.data.map((campaign) => (
        <CampaignCard
          key={campaign.id_campaign}
          campaign={campaign}
        />
      ))}
    </div>
  )
}
