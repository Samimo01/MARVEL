import type { ReactNode } from 'react'
import AppLayout from '@/components/layout/AppLayout.tsx'
import { PUBLIC_FOOTER_TEXT } from '@/components/layout/Footer.tsx'
import { publicNavigationItems } from '@/components/layout/navigation-items.ts'
import useHeaderAuthActions from '@/features/auth/useHeaderAuthActions.ts'

type PublicLayoutProps = {
  children: ReactNode
  fullWidth?: boolean
  showFooter?: boolean
}

export default function PublicLayout({
  children,
  fullWidth = false,
  showFooter = true,
}: PublicLayoutProps) {
  const { isAuthenticated, isLoading, user, logoutPending, handleLogout } =
    useHeaderAuthActions()

  return (
    <AppLayout
      title="MARVEL"
      navItems={publicNavigationItems}
      footerText={PUBLIC_FOOTER_TEXT}
      isAuthenticated={isAuthenticated}
      authLoading={isLoading}
      user={user}
      onLogout={handleLogout}
      logoutPending={logoutPending}
      fullWidth={fullWidth}
      showFooter={showFooter}
      overlayHeader={fullWidth}
    >
      {children}
    </AppLayout>
  )
}
