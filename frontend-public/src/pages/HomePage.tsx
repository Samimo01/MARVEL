import PublicLayout from '@/pages/PublicLayout.tsx'

import HeroSection from '@/features/home/components/HeroSection.tsx'
import SolidaritySection from '@/features/home/components/SolidaritySection.tsx'
import CampaignsSection from '@/features/home/components/CampaignsSection.tsx'
import EventsMissionsSection from '@/features/home/components/EventsMissionsSection.tsx'
import HelpSection from '@/features/home/components/HelpSection.tsx'
import DonationsSection from '@/features/home/components/DonationsSection.tsx'
import JoinSection from '@/features/home/components/JoinSection.tsx'
import '@/features/home/scroll-reveal.css'
import '@/features/home/home-layout.css'

export default function HomePage() {
  return (
    <PublicLayout fullWidth>
      <HeroSection />
      <SolidaritySection />
      <CampaignsSection />
      <EventsMissionsSection />
      <HelpSection />
      <DonationsSection />
      <JoinSection />
    </PublicLayout>
  )
}
