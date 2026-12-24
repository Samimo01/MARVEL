import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import ProfileAvatar from '@/features/auth/components/ProfileAvatar.tsx'
import type { AuthSession } from '@/features/auth/types.ts'
import { focusRing } from '@/components/layout/classes.ts'

type ProfileMenuProps = {
  user: AuthSession['user'] | null
  onLogout?: () => void
  logoutPending: boolean
}

type MenuPosition = {
  top: number
  left: number
  width: number
}

export default function ProfileMenu({ user, onLogout, logoutPending }: ProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const displayName = user ? `${user.firstname} ${user.lastname}`.trim() : 'Mon compte'
  const initials =
    `${user?.firstname.trim().charAt(0) ?? ''}${user?.lastname.trim().charAt(0) ?? ''}`.toLocaleUpperCase() ||
    user?.email.charAt(0).toLocaleUpperCase() ||
    'U'

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open) return

    function updatePosition() {
      const trigger = triggerRef.current?.getBoundingClientRect()
      const anchor = containerRef.current?.getBoundingClientRect()
      if (!trigger || !anchor) return

      const viewportPadding = 12
      const width = Math.min(256, Math.max(0, window.innerWidth - viewportPadding * 2))
      const left = Math.max(
        viewportPadding - anchor.left,
        Math.min(
          trigger.right - width - anchor.left,
          window.innerWidth - width - viewportPadding - anchor.left,
        ),
      )
      const menuHeight = menuRef.current?.offsetHeight ?? 0
      const top = Math.max(
        viewportPadding - anchor.top,
        Math.min(
          trigger.bottom + viewportPadding - anchor.top,
          window.innerHeight - menuHeight - viewportPadding - anchor.top,
        ),
      )

      setMenuPosition({ top, left, width })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Ouvrir le menu du profil de ${displayName}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className={`grid size-10 place-items-center overflow-hidden rounded-full border border-border bg-surface-raised text-sm font-bold text-foreground shadow-sm transition hover:ring-2 hover:ring-primary/40 ${focusRing}`}
      >
        <ProfileAvatar
          imageUrl={user?.image_url ?? null}
          alt=""
          initials={initials}
          className="grid size-full place-items-center"
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          style={
            menuPosition
              ? {
                  top: menuPosition.top,
                  left: menuPosition.left,
                  width: menuPosition.width,
                }
              : { top: 0, left: 0, width: 256, visibility: 'hidden' }
          }
          className="absolute z-50 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-border bg-surface p-2 text-foreground shadow-xl"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-sm font-bold">{displayName}</p>
            {user?.email && <p className="truncate text-xs text-muted">{user.email}</p>}
          </div>
          <nav aria-label="Menu du profil" className="grid gap-1 pt-2">
            <Link
              to="/profil"
              onClick={() => setOpen(false)}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition hover:bg-foreground/5 ${focusRing}`}
            >
              Mon profil
            </Link>
            <Link
              to="/espace-donateur"
              onClick={() => setOpen(false)}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition hover:bg-foreground/5 ${focusRing}`}
            >
              Mon espace donateur
            </Link>
            <div aria-hidden="true" className="my-1 h-px bg-border/70" />
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onLogout?.()
              }}
              disabled={logoutPending}
              className={`rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
            >
              {logoutPending ? 'Déconnexion…' : 'Déconnexion'}
            </button>
          </nav>
        </div>
      )}
    </div>
  )
}
