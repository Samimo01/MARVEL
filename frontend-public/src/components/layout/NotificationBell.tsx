import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FilePlus,
  Flag,
  FolderX,
  Gift,
  HandCoins,
  MapPin,
  Megaphone,
  PackageCheck,
  PackageOpen,
  PackageX,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Target,
  Truck,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  Warehouse,
  XCircle,
  type LucideIcon,
} from 'lucide-react'

import { focusRing } from '@/components/layout/classes.ts'
import * as api from '@/features/notifications/api.ts'
import type { Notification } from '@/features/notifications/types.ts'
import { useUnreadCount } from '@/features/notifications/useUnreadCount.ts'

const ENTITY_ROUTES: Record<string, (id: string) => string> = {

  // help_request ,volunteer_request,beneficiary_file sont temporaire
  help_request: (id) => `/requests/${id}`,
  volunteer_request: (id) => `/requests/${id}`,
  natural_don: () => `/espace-donateur`,
  financial_don: () => `/espace-donateur`,
  beneficiary_file: (id) => `/beneficiary-files/${id}`,
  mission: () => `/missions`,
  campaign: (id) => `/campagnes/${id}`,
  role: () => `/profil`,
}

function targetPath(n: Notification): string | null {
  if (!n.entity_type || !n.entity_id) return null
  const build = ENTITY_ROUTES[n.entity_type]
  return build ? build(n.entity_id) : null
}

// ============================================================
// Tons → couleurs Tailwind
// ⚠️ Si `text-info` n'existe pas, remplacer par `text-sky-600`
// ============================================================
type Tone = 'success' | 'danger' | 'attention' | 'info' | 'neutral'

const TONE_CLASS: Record<Tone, string> = {
  success: 'text-success',
  danger: 'text-danger',
  attention: 'text-warning',
  info: 'text-info',
  neutral: 'text-muted',
}

// ============================================================
// event_type → { icône, ton } — table complète
// ============================================================
type Visual = { icon: LucideIcon; tone: Tone }

const EVENT_VISUAL: Record<string, Visual> = {
  // ── Demandes d'aide ──
  'help_request.submitted': { icon: FilePlus, tone: 'info' },
  'help_request.accepted': { icon: CheckCircle2, tone: 'success' },
  'help_request.refused': { icon: XCircle, tone: 'danger' },
  'help_request.incomplete': { icon: AlertCircle, tone: 'attention' },

  // ── Demandes de bénévolat ──
  'volunteer_request.submitted': { icon: UserPlus, tone: 'info' },
  'volunteer_request.accepted': { icon: UserCheck, tone: 'success' },
  'volunteer_request.refused': { icon: UserX, tone: 'danger' },
  'volunteer_request.incomplete': { icon: AlertCircle, tone: 'attention' },

  // ── Dons en nature ──
  'natural_don.declared': { icon: Gift, tone: 'info' },
  'natural_don.validated': { icon: PackageCheck, tone: 'success' },
  'natural_don.refused': { icon: PackageX, tone: 'danger' },
  'natural_don.collection_planned': { icon: Truck, tone: 'info' },
  'natural_don.in_stock': { icon: Warehouse, tone: 'success' },
  'natural_don_item.non_compliant': { icon: ShieldAlert, tone: 'attention' },

  // ── Dons financiers ──
  'financial_don.success': { icon: HandCoins, tone: 'success' },
  'financial_don.failed': { icon: CreditCard, tone: 'danger' },

  // ── Campagnes ──
  'campaign.goal_reached': { icon: Target, tone: 'success' },
  'campaign.closed': { icon: Flag, tone: 'neutral' },

  // ── Distributions ──
  'distribution.planned': { icon: CalendarClock, tone: 'info' },
  'distribution.exited': { icon: PackageOpen, tone: 'info' },
  'distribution.canceled': { icon: CalendarX, tone: 'danger' },

  // ── Dossiers bénéficiaires ──
  'beneficiary_file.suspended': { icon: PauseCircle, tone: 'attention' },
  'beneficiary_file.closed': { icon: FolderX, tone: 'neutral' },

  // ── Inscriptions / présences ──
  'sign_in.submitted': { icon: ClipboardList, tone: 'info' },
  'sign_in.validated': { icon: CalendarCheck, tone: 'success' },

  // ── Stock ──
  'stock.below_limit': { icon: AlertTriangle, tone: 'attention' },

  // ── Missions ──
  'mission.published': { icon: Megaphone, tone: 'info' },
  'mission.canceled': { icon: CalendarX, tone: 'danger' },
  'mission.complete': { icon: Users, tone: 'success' },

  // ── Collectes ──
  'collect.planned': { icon: MapPin, tone: 'info' },

  // ── Rôles ──
  'role.assigned': { icon: ShieldCheck, tone: 'success' },
  'role.revoked': { icon: ShieldOff, tone: 'attention' },
}

function resolveVisual(eventType: string | null): Visual {
  if (!eventType) return { icon: Bell, tone: 'neutral' }

  const exact = EVENT_VISUAL[eventType]
  if (exact) return exact

  const suffix = eventType.toLowerCase().split('.').pop() ?? ''
  if (
    ['accepted', 'success', 'validated', 'in_stock', 'complete'].includes(
      suffix,
    )
  ) {
    return { icon: CheckCircle2, tone: 'success' }
  }
  if (['refused', 'failed', 'canceled', 'revoked'].includes(suffix)) {
    return { icon: XCircle, tone: 'danger' }
  }
  if (
    ['incomplete', 'non_compliant', 'below_limit', 'suspended'].includes(suffix)
  ) {
    return { icon: AlertCircle, tone: 'attention' }
  }
  if (
    ['submitted', 'published', 'planned', 'declared'].includes(suffix)
  ) {
    return { icon: FilePlus, tone: 'info' }
  }
  return { icon: Bell, tone: 'neutral' }
}

// ============================================================
// Formatage temps relatif
// ============================================================
function formatRelative(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000))
  if (diffSec < 60) return "à l'instant"
  const diffMin = Math.round(diffSec / 60)
  if (diffMin < 60) return `il y a ${diffMin} min`
  const diffH = Math.round(diffMin / 60)
  if (diffH < 24) return `il y a ${diffH} h`
  const diffD = Math.round(diffH / 24)
  if (diffD < 7) return `il y a ${diffD} j`
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// ============================================================
// Composant
// ============================================================
type NotificationBellProps = {
  isDark: boolean
}

type Tab = 'unread' | 'all'

const PAGE_SIZE = 20

export default function NotificationBell({ isDark }: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('unread')
  const [page, setPage] = useState(1)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const [items, setItems] = useState<Notification[]>([])
  const [total, setTotal] = useState(0)
  const [loadingList, setLoadingList] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [position, setPosition] = useState<{
    top: number
    left: number
    width: number
  } | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const navigate = useNavigate()

  const {
    count,
    isLoading,
    refresh: refreshCount,
    decrement,
    setCount,
  } = useUnreadCount()

  // ── Fermer au clic extérieur / Échap ────────────────────
  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target) &&
        !panelRef.current?.contains(event.target)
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

  // ── Position viewport-aware ────────────────────────────
  useLayoutEffect(() => {
    if (!open) return

    function update() {
      const trigger = triggerRef.current?.getBoundingClientRect()
      const anchor = containerRef.current?.getBoundingClientRect()
      if (!trigger || !anchor) return

      const padding = 12
      const width = Math.min(380, window.innerWidth - padding * 2)
      const left = Math.max(
        padding - anchor.left,
        Math.min(
          trigger.right - width - anchor.left,
          window.innerWidth - width - padding - anchor.left,
        ),
      )
      const panelHeight = panelRef.current?.offsetHeight ?? 0
      const top = Math.max(
        padding - anchor.top,
        Math.min(
          trigger.bottom + 8 - anchor.top,
          window.innerHeight - panelHeight - padding - anchor.top,
        ),
      )
      setPosition({ top, left, width })
    }

    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const controller = new AbortController()

    async function fetchNotifications() {
      setLoadingList(true)  
      setError(null)

      try {
        const pageData = await api.listNotifications({
          is_read: tab === 'unread' ? false : undefined,
          page,
          page_size: PAGE_SIZE,
        })

        if (controller.signal.aborted) return

        setItems((prev) =>
          page === 1 ? pageData.items : [...prev, ...pageData.items],
        )
        setTotal(pageData.total)
      } catch {
        if (controller.signal.aborted) return
        setError('Impossible de charger les notifications.')
      } finally {
        if (!controller.signal.aborted) {
          setLoadingList(false)
        }
      }
    }

    fetchNotifications()

    return () => {
      controller.abort()
    }
  }, [open, tab, page, refreshTrigger])
  
  function switchTab(next: Tab) {
    if (next === tab) return
    setTab(next)
    setPage(1)
    setItems([])
    setTotal(0)
  }

  // ── Clic sur une notification ──────────────────────────
  async function handleItemClick(n: Notification) {
    if (!n.is_read) {
      if (tab === 'unread') {
        // En mode « Non lues », l'item disparaît immédiatement
        setItems((prev) => prev.filter((x) => x.id_notif !== n.id_notif))
        setTotal((t) => Math.max(0, t - 1))
      } else {
        // En mode « Toutes », on le grise
        setItems((prev) =>
          prev.map((x) =>
            x.id_notif === n.id_notif ? { ...x, is_read: true } : x,
          ),
        )
      }
      decrement(1)
      try {
        await api.markAsRead(n.id_notif)
      } catch {
        // On navigue quand même
      } finally {
        refreshCount()
      }
    }

    setOpen(false)
    const path = targetPath(n)
    if (path) navigate(path)
  }

  // ── Tout marquer comme lu ──────────────────────────────
  async function handleMarkAllRead() {
    const unreadInList = items.filter((n) => !n.is_read).length
    if (unreadInList === 0) return

    // Optimistic
    if (tab === 'unread') {
      setItems([])
      setTotal((t) => Math.max(0, t - unreadInList))
    } else {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    }
    setCount(0)

    try {
      await api.markAllAsRead()
    } catch {
      // Recovery : refetch complet
      refreshCount()
      setPage(1)
      setItems([])
      setTotal(0)
      setRefreshTrigger((k) => k + 1)
    }
  }

  const hasUnread = count > 0
  const anyUnreadInList = items.some((n) => !n.is_read)
  const hasMore = items.length < total

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={
          isLoading
            ? 'Notifications (chargement…)'
            : hasUnread
              ? `Notifications (${count} non lues)`
              : 'Notifications'
        }
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 ${focusRing} ${
          isDark
            ? 'border-border/60 bg-foreground/5 text-muted hover:bg-foreground/10 hover:text-foreground'
            : 'border-white/20 bg-white/10 text-white/85 hover:bg-white/20 hover:text-white'
        }`}
      >
        <Bell className="h-5 w-5" />

        {isLoading && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-pulse rounded-full bg-primary ring-2 ring-surface"
          />
        )}

        {!isLoading && hasUnread && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-black text-primary-foreground ring-2 ring-surface"
          >
            {count > 99 ? '99+' : count}
          </span>
        )}

        <span className="sr-only">
          {isLoading
            ? 'Chargement des notifications'
            : hasUnread
              ? `${count} notification${count > 1 ? 's' : ''} non lue${count > 1 ? 's' : ''}`
              : 'Aucune notification'}
        </span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          style={
            position
              ? {
                  top: position.top,
                  left: position.left,
                  width: position.width,
                }
              : { top: 0, left: 0, width: 380, visibility: 'hidden' }
          }
          className="absolute z-50 max-h-[min(560px,calc(100dvh-1.5rem))] overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-xl"
        >
          {/* ── Barre d'onglets ───────────────────────────── */}
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <div
              role="tablist"
              aria-label="Filtre des notifications"
              className="flex items-center gap-0.5"
            >
              {(['unread', 'all'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => switchTab(t)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${focusRing} ${
                    tab === t
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted hover:bg-foreground/5 hover:text-foreground'
                  }`}
                >
                  {t === 'unread' ? 'Non lues' : 'Toutes'}
                </button>
              ))}
            </div>

            {anyUnreadInList && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className={`rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10 ${focusRing}`}
              >
                Tout marquer comme lu
              </button>
            )}
          </div>

          {/* ── Liste ────────────────────────────────────── */}
          <div className="max-h-[440px] overflow-y-auto">
            {loadingList && items.length === 0 && (
              <div className="p-4 text-center text-sm text-muted">
                Chargement…
              </div>
            )}

            {!loadingList && error && (
              <div className="p-4 text-center text-sm text-danger">
                {error}
              </div>
            )}

            {!loadingList && !error && items.length === 0 && (
              <div className="p-8 text-center text-sm text-muted">
                {tab === 'unread'
                  ? 'Aucune notification non lue.'
                  : 'Aucune notification.'}
              </div>
            )}

            {items.length > 0 && (
              <ul className="divide-y divide-border">
                {items.map((n) => {
                  const { icon: Icon, tone } = resolveVisual(n.event_type)
                  return (
                    <li key={n.id_notif}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(n)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-foreground/5 ${focusRing} ${
                          !n.is_read ? 'bg-primary/5' : ''
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-foreground/5 ${TONE_CLASS[tone]}`}
                          data-tone={tone}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span
                              className={`truncate text-sm ${
                                n.is_read
                                  ? 'font-medium text-muted'
                                  : 'font-semibold'
                              }`}
                            >
                              {n.title || 'Notification'}
                            </span>
                            <span className="shrink-0 text-[11px] text-muted">
                              {formatRelative(n.sent_at ?? n.created_at)}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {n.message}
                          </span>
                        </span>
                        {!n.is_read && (
                          <span
                            aria-hidden="true"
                            className="mt-2 inline-block h-2 w-2 shrink-0 rounded-full bg-primary"
                          />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {/* ── Bouton « Voir plus » ─────────────────── */}
            {items.length > 0 && hasMore && (
              <div className="border-t border-border p-3 text-center">
                {loadingList ? (
                  <span className="text-xs text-muted">Chargement…</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPage((p) => p + 1)}
                    className={`text-xs font-semibold text-primary hover:underline ${focusRing}`}
                  >
                    Voir plus ({items.length}/{total})
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}