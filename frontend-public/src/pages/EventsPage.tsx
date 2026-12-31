import EventCatalog from '@/features/campaigns/components/EventCatalog.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'

export default function EventsPage() {
  return (
    <PublicLayout fullWidth>
      <main className="w-full pb-10 sm:pb-14">
        <EventCatalog />
      </main>
    </PublicLayout>
  )
}
