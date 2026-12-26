import CampaignCatalog from '@/features/campaigns/components/CampaignCatalog.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'

export default function CampaignsPage() {
  return (
    <PublicLayout fullWidth>
      <main className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-28 sm:px-6 sm:pb-14 sm:pt-32 lg:px-10">
        <CampaignCatalog />
      </main>
    </PublicLayout>
  )
}
