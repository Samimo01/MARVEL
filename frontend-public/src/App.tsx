import { Navigate, Route, Routes } from 'react-router-dom'

import CampaignsPage from '@/pages/CampaignsPage.tsx'
import CampaignDetailPage from '@/pages/CampaignDetailPage.tsx'
import EventsPage from '@/pages/EventsPage.tsx'
import EventDetailPage from '@/pages/EventDetailPage.tsx'
import HomePage from '@/pages/HomePage.tsx'
import NotFoundPage from '@/pages/NotFoundPage.tsx'
import AuthPage from '@/pages/AuthPage.tsx'
import DonationPage from '@/features/donations/DonationPage.tsx'
import DonorSpacePage from '@/features/donations/DonorSpacePage.tsx'
import ProfilePage from '@/features/auth/ProfilePage.tsx'
import HelpRequestPage from '@/pages/HelpRequestPage.tsx'
import MissionsPage from '@/pages/MissionsPage.tsx'
import ResetPasswordPage from '@/pages/ResetPasswordPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route path="/campagnes" element={<CampaignsPage />} />
      <Route
        path="/campagnes/:id_campaign"
        element={<CampaignDetailPage />}
      />

      <Route path="/evenements" element={<EventsPage />} />
      <Route
        path="/evenements/:id_event"
        element={<EventDetailPage />}
      />
      <Route path="/don" element={<DonationPage />} />
      <Route path="/espace-donateur" element={<DonorSpacePage />} />
      <Route path="/profil" element={<ProfilePage />} />
      <Route path="/demande-aide" element={<HelpRequestPage />} />
      <Route path="/missions" element={<MissionsPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/inscription"
        element={<Navigate to="/auth?mode=register" replace />}
      />

      <Route
        path="/connexion"
        element={<Navigate to="/auth?mode=login" replace />}
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
