import CampaignCatalog from '@/features/campaigns/components/CampaignCatalog.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'

export default function CampaignsPage() {
  return (
    <PublicLayout fullWidth>
      <main className="w-full pb-10 sm:pb-14">
        <CampaignCatalog />
      </main>
    </PublicLayout>
  )
}
