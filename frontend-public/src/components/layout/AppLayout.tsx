import type { ReactNode } from 'react'
import Footer from '@/components/layout/Footer.tsx'
import Header, { type NavItem } from '@/components/layout/Header.tsx'
import PageContainer from '@/components/layout/PageContainer.tsx'

type AppLayoutProps = {
  title: string
  navItems: NavItem[]
  footerText: string
  children: ReactNode
  isAuthenticated?: boolean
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
