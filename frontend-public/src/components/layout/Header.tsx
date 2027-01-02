import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'

import Skeleton from '@/components/feedback/Skeleton.tsx'
import { MenuIcon } from '@/components/icons/index.tsx'
import JoinButton from '@/components/layout/JoinButton.tsx'
import { focusRing } from '@/components/layout/classes.ts'
import HeaderUtilities from '@/components/layout/HeaderUtilities.tsx'
import MobileMenu from '@/components/layout/MobileMenu.tsx'
import NotificationBell from '@/components/layout/NotificationBell.tsx'
import ProfileMenu from '@/components/layout/ProfileMenu.tsx'
import type { NavItem } from '@/components/layout/types.ts'
import type { AuthSession } from '@/features/auth/types.ts'

export type { NavItem } from '@/components/layout/types.ts'

type HeaderProps = {
  title: string
  items: NavItem[]
  isAuthenticated?: boolean
  authLoading?: boolean
  user?: AuthSession['user'] | null
  onLogout?: () => void
  logoutPending?: boolean
  overlay?: boolean
}

const navLinkClass = (
  { isActive }: { isActive: boolean },
  isDark: boolean,
) =>
  `rounded-full px-3.5 py-2 text-sm font-semibold transition-colors duration-200 ${focusRing} ${
    isDark
      ? isActive
        ? 'bg-foreground/10 text-foreground'
        : 'text-muted hover:bg-foreground/5 hover:text-foreground'
      : isActive
        ? 'bg-white/15 text-white'
        : 'text-white/80 hover:bg-white/10 hover:text-white'
  }`

export default function Header({
  title,
  items,
  isAuthenticated = false,
  authLoading = false,
  user = null,
  onLogout,
  logoutPending = false,
  overlay = false,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('marvel-theme') === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const theme = isDark ? 'dark' : 'light'

    document.documentElement.dataset.theme = theme

    try {
      localStorage.setItem('marvel-theme', theme)
    } catch {
      // Le thème reste fonctionnel même si le stockage est indisponible.
    }
  }, [isDark])

  const toggleTheme = () => setIsDark((current) => !current)

  useEffect(() => {
    if (!menuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const vIndex = title.indexOf('V')
  const visibleItems = items.filter((item) => item.to !== '/espace-donateur')

  return (
    <header
      className={`sticky top-0 z-40 px-3 py-3 sm:px-4 lg:px-6 ${
        overlay ? '-mb-20' : ''
      }`}
    >
      <div
        className={`mx-auto flex h-14 w-fit max-w-full items-center gap-5 rounded-full border pl-5 pr-2 shadow-[0_4px_18px_rgba(0,0,0,.06)] ring-1 ring-inset ${
          isDark
            ? 'border-foreground/10 bg-foreground/10 ring-foreground/5 backdrop-blur-xl'
            : 'border-white/20 bg-[#171429]/55 ring-white/15 backdrop-blur-2xl'
        }`}
      >
        <NavLink
          to="/"
          className={`rounded-md text-lg font-black tracking-[0.14em] transition-opacity duration-200 hover:opacity-80 ${isDark ? 'text-foreground' : 'text-white'} ${focusRing}`}
          aria-label="Retour à l'accueil"
        >
          {vIndex === -1 ? (
            title
          ) : (
            <>
              {title.slice(0, vIndex)}
              <span className="text-primary">V</span>
              {title.slice(vIndex + 1)}
            </>
          )}
        </NavLink>

        <div className="hidden items-center gap-4 lg:flex">
          <nav
            aria-label="Navigation principale"
            className="flex items-center gap-1"
          >
            {visibleItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={(linkState) => navLinkClass(linkState, isDark)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <span
            aria-hidden="true"
            className={`h-6 w-px ${isDark ? 'bg-border/70' : 'bg-white/25'}`}
          />

          <HeaderUtilities isDark={isDark} onToggleTheme={toggleTheme} />

          {isAuthenticated && <NotificationBell isDark={isDark} />}

          {authLoading ? (
            <Skeleton className="h-10 w-28 rounded-full" />
          ) : isAuthenticated ? (
            <ProfileMenu
              user={user}
              onLogout={onLogout}
              logoutPending={logoutPending}
            />
          ) : (
            <JoinButton />
          )}
        </div>

        <div className="ml-auto flex items-center gap-2 lg:hidden">
          {authLoading ? (
            <Skeleton className="size-10 rounded-full" />
          ) : isAuthenticated ? (
            <ProfileMenu
              user={user}
              onLogout={onLogout}
              logoutPending={logoutPending}
            />
          ) : null}

          {isAuthenticated && <NotificationBell isDark={isDark} />}

          <HeaderUtilities isDark={isDark} onToggleTheme={toggleTheme} />

          <button
            type="button"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 ${
              isDark
                ? 'border-border/60 bg-foreground/5 text-foreground hover:bg-foreground/10'
                : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
            } ${focusRing}`}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </div>

      <MobileMenu
        open={menuOpen}
        items={visibleItems}
        isAuthenticated={isAuthenticated}
        onNavigate={() => setMenuOpen(false)}
      />
    </header>
  )
}