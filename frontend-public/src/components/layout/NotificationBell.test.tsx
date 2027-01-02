import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

import NotificationBell from '@/components/layout/NotificationBell.tsx'
import * as api from '@/features/notifications/api.ts'
import type {
  Notification,
  NotificationPage,
} from '@/features/notifications/types.ts'

// ── Mock stable de useUnreadCount ──────────────────────────
const mocks = vi.hoisted(() => ({
  mockUnread: {
    count: 0,
    isLoading: false,
    refresh: vi.fn(),
    decrement: vi.fn(),
    setCount: vi.fn(),
  },
}))

vi.mock('@/features/notifications/useUnreadCount.ts', () => ({
  useUnreadCount: () => mocks.mockUnread,
}))

vi.mock('@/features/notifications/api.ts', () => ({
  listNotifications: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
  getUnreadCount: vi.fn(),
}))

const listMock = api.listNotifications as unknown as Mock
const markAsReadMock = api.markAsRead as unknown as Mock
const markAllAsReadMock = api.markAllAsRead as unknown as Mock

// ── Fixtures ───────────────────────────────────────────────
function makeNotification(
  overrides: Partial<Notification> = {},
): Notification {
  return {
    id_notif: 'notif-1',
    title: 'Demande refusée',
    message: 'Motif : pièces incomplètes',
    sent_at: '2026-01-01T12:00:00Z',
    entity_type: 'help_request',
    entity_id: 'req-1',
    event_type: 'help_request.refused',
    is_read: false,
    created_at: '2026-01-01T12:00:00Z',
    updated_at: '2026-01-01T12:00:00Z',
    ...overrides,
  }
}

function makePage(
  items: Notification[],
  overrides: Partial<NotificationPage> = {},
): NotificationPage {
  return {
    items,
    total: items.length,
    page: 1,
    page_size: 20,
    total_pages: items.length ? 1 : 0,
    ...overrides,
  }
}

// ── Probe de navigation ────────────────────────────────────
function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

function renderBell() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <NotificationBell isDark={false} />
      <Routes>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

// ── Setup ──────────────────────────────────────────────────
beforeEach(() => {
  vi.clearAllMocks()
  mocks.mockUnread.count = 0
  mocks.mockUnread.isLoading = false
  listMock.mockResolvedValue(makePage([]))
  markAsReadMock.mockResolvedValue(makeNotification())
  markAllAsReadMock.mockResolvedValue({ updated_count: 0 })
})

describe('NotificationBell', () => {
  describe('trigger (cloche)', () => {
    it('exposes an aria-label reflecting the unread count', () => {
      mocks.mockUnread.count = 3
      renderBell()

      expect(
        screen.getByRole('button', { name: /notifications \(3 non lues\)/i }),
      ).toBeInTheDocument()
    })

    it('shows a pulsing dot while loading and hides the numeric badge', () => {
      mocks.mockUnread.isLoading = true
      mocks.mockUnread.count = 5
      renderBell()

      // Le aria-label est "Notifications (chargement…)" — on matche le mot
      // "chargement" sans exiger l'ordre complet.
      const trigger = screen.getByRole('button', { name: /chargement/i })

      // Dot pulsant
      const dot = trigger.querySelector('span[aria-hidden="true"]')
      expect(dot).not.toBeNull()
      expect(dot?.className).toMatch(/animate-pulse/)

      // Badge numérique masqué
      expect(within(trigger).queryByText('5')).toBeNull()
    })

    it('hides the numeric badge when unread count is zero', () => {
      renderBell()

      const trigger = screen.getByRole('button', {
        name: /^notifications$/i,
      })
      expect(within(trigger).queryByText(/^\d+$/)).toBeNull()
    })

    it('clamps counts above 99 to "99+"', () => {
      mocks.mockUnread.count = 142
      renderBell()

      expect(screen.getByText('99+')).toBeInTheDocument()
    })
  })

  describe('panel', () => {
    it('opens on trigger click and fetches unread notifications', async () => {
      mocks.mockUnread.count = 1
      listMock.mockResolvedValue(
        makePage([makeNotification()], { total: 1 }),
      )
      renderBell()

      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      expect(
        await screen.findByRole('dialog', { name: /notifications/i }),
      ).toBeInTheDocument()
      expect(listMock).toHaveBeenCalledWith({
        is_read: false,
        page: 1,
        page_size: 20,
      })
    })

    it('renders title, message and a tone-colored icon container', async () => {
      mocks.mockUnread.count = 1
      listMock.mockResolvedValue(
        makePage([
          makeNotification({
            title: 'Demande refusée',
            message: 'Motif : pièces incomplètes',
            event_type: 'help_request.refused',
          }),
        ]),
      )
      renderBell()

      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      expect(await screen.findByText('Demande refusée')).toBeInTheDocument()
      expect(screen.getByText('Motif : pièces incomplètes')).toBeInTheDocument()
      // help_request.refused → tone "danger"
      expect(document.querySelector('[data-tone="danger"]')).not.toBeNull()
    })

    it('shows an empty state for the unread tab', async () => {
      listMock.mockResolvedValue(makePage([]))
      renderBell()

      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      expect(
        await screen.findByText(/aucune notification non lue/i),
      ).toBeInTheDocument()
    })

    it('closes when pressing Escape', async () => {
      renderBell()

      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))
      expect(await screen.findByRole('dialog')).toBeInTheDocument()

      fireEvent.keyDown(document, { key: 'Escape' })

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull()
      })
    })

    it('surfaces an error message when listNotifications rejects', async () => {
      listMock.mockRejectedValueOnce(new Error('boom'))
      renderBell()

      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      expect(
        await screen.findByText(/impossible de charger les notifications/i),
      ).toBeInTheDocument()
    })
  })

  describe('tabs', () => {
    it('defaults to "Non lues" tab with is_read=false', async () => {
      renderBell()
      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      await waitFor(() =>
        expect(listMock).toHaveBeenCalledWith({
          is_read: false,
          page: 1,
          page_size: 20,
        }),
      )

      expect(
        screen.getByRole('tab', { name: /non lues/i }),
      ).toHaveAttribute('aria-selected', 'true')
    })

    it('switches to "Toutes" tab without is_read filter', async () => {
      renderBell()
      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))
      await waitFor(() => expect(listMock).toHaveBeenCalledTimes(1))

      fireEvent.click(screen.getByRole('tab', { name: /toutes/i }))

      await waitFor(() => {
        expect(listMock).toHaveBeenLastCalledWith({
          is_read: undefined,
          page: 1,
          page_size: 20,
        })
      })
      expect(
        screen.getByRole('tab', { name: /toutes/i }),
      ).toHaveAttribute('aria-selected', 'true')
    })
  })

  describe('pagination', () => {
    it('shows "Voir plus" when items < total and loads the next page', async () => {
      mocks.mockUnread.count = 30
      listMock
        .mockResolvedValueOnce(
          makePage([makeNotification({ id_notif: 'n1', title: 'N1' })], {
            total: 25,
          }),
        )
        .mockResolvedValueOnce(
          makePage(
            Array.from({ length: 5 }, (_, i) =>
              makeNotification({
                id_notif: `n${i + 2}`,
                title: `N${i + 2}`,
              }),
            ),
            { total: 25, page: 2 },
          ),
        )

      renderBell()
      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      const loadMore = await screen.findByRole('button', {
        name: /voir plus \(1\/25\)/i,
      })
      fireEvent.click(loadMore)

      await waitFor(() => {
        expect(listMock).toHaveBeenLastCalledWith({
          is_read: false,
          page: 2,
          page_size: 20,
        })
      })
      expect(await screen.findByText('N2')).toBeInTheDocument()
    })
  })

  describe('actions', () => {
    it('marks an item as read, decrements the badge and navigates on click', async () => {
      mocks.mockUnread.count = 1
      listMock.mockResolvedValue(
        makePage([
          makeNotification({
            id_notif: 'notif-abc',
            entity_type: 'help_request',
            entity_id: 'req-xyz',
          }),
        ]),
      )
      renderBell()
      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      const item = await screen.findByRole('button', {
        name: /demande refusée/i,
      })
      fireEvent.click(item)

      await waitFor(() =>
        expect(markAsReadMock).toHaveBeenCalledWith('notif-abc'),
      )
      expect(mocks.mockUnread.decrement).toHaveBeenCalledWith(1)

      // navigate() tourne après await markAsRead → waitFor la location aussi
      await waitFor(() => {
        expect(screen.getByTestId('location')).toHaveTextContent(
          '/requests/req-xyz',
        )
      })
    })

    it('calls markAllAsRead when clicking "Tout marquer comme lu"', async () => {
      mocks.mockUnread.count = 2
      listMock.mockResolvedValue(
        makePage([
          makeNotification({ id_notif: 'a', is_read: false }),
          makeNotification({ id_notif: 'b', is_read: false }),
        ]),
      )
      renderBell()
      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      const markAll = await screen.findByRole('button', {
        name: /tout marquer comme lu/i,
      })
      fireEvent.click(markAll)

      await waitFor(() => expect(markAllAsReadMock).toHaveBeenCalledTimes(1))
      expect(mocks.mockUnread.setCount).toHaveBeenCalledWith(0)
    })

    it('hides "Tout marquer comme lu" when no unread items are visible', async () => {
      listMock.mockResolvedValue(
        makePage([makeNotification({ is_read: true })]),
      )
      renderBell()
      fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

      // Attendre le chargement
      expect(await screen.findByText('Demande refusée')).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /tout marquer comme lu/i }),
      ).toBeNull()
    })
  })
})