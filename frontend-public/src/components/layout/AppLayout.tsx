import type { ReactNode } from 'react'
import Footer from '@/components/layout/Footer.tsx'
import Header, { type NavItem } from '@/components/layout/Header.tsx'
import PageContainer from '@/components/layout/PageContainer.tsx'
import type { AuthSession } from '@/features/auth/types.ts'

type AppLayoutProps = {
  title: string
  navItems: NavItem[]
  footerText: string
  children: ReactNode
  isAuthenticated?: boolean
  authLoading?: boolean
  user?: AuthSession['user'] | null
  onLogout?: () => void
  logoutPending?: boolean
  fullWidth?: boolean
  showFooter?: boolean
  overlayHeader?: boolean
}

export default function AppLayout({
  title,
  navItems,
  footerText,
  children,
  isAuthenticated,
  authLoading,
  user,
  onLogout,
  logoutPending,
  fullWidth = false,
  showFooter = true,
  overlayHeader = false,
}: AppLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Header
        title={title}
        items={navItems}
        isAuthenticated={isAuthenticated}
        authLoading={authLoading}
        user={user}
        onLogout={onLogout}
        logoutPending={logoutPending}
        overlay={overlayHeader}
      />

      <PageContainer fullWidth={fullWidth}>
        {children}
      </PageContainer>

      {showFooter && <Footer text={footerText} />}
    </div>
  )
}
