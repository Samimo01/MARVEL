import * as api from './api.ts'

type Listener = () => void
type Status = 'idle' | 'loading' | 'loaded' | 'error'

const POLL_INTERVAL_MS = 30_000

const state = {
  count: 0,
  status: 'idle' as Status,
  listeners: new Set<Listener>(),
  intervalId: null as number | null,
  inflight: false,
}

function notify() {
  state.listeners.forEach((l) => l())
}

async function poll() {
  if (state.inflight) return
  state.inflight = true

  // Premier appel : on passe en "loading" pour que le badge affiche un indicateur
  if (state.status === 'idle') {
    state.status = 'loading'
    notify()
  }

  try {
    const data = await api.getUnreadCount()
    const next = data.unread_count
    const changed = next !== state.count || state.status !== 'loaded'
    state.count = next
    state.status = 'loaded'
    if (changed) notify()
  } catch {
    // On ne repasse en "error" que si on n'a jamais rien reçu
    if (state.status === 'loading') {
      state.status = 'error'
      notify()
    }
  } finally {
    state.inflight = false
  }
}

function onVisibility() {
  if (document.visibilityState === 'visible') poll()
}

export function subscribe(listener: Listener): () => void {
  const wasEmpty = state.listeners.size === 0
  state.listeners.add(listener)

  if (wasEmpty) {
    poll()
    state.intervalId = window.setInterval(poll, POLL_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', poll)
  }

  return () => {
    state.listeners.delete(listener)
    if (state.listeners.size === 0) {
      if (state.intervalId !== null) {
        window.clearInterval(state.intervalId)
        state.intervalId = null
      }
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', poll)
    }
  }
}

export const getCount = () => state.count
export const getStatus = () => state.status
export const refresh = () => poll()

export function decrement(by = 1) {
  if (state.count > 0) {
    state.count = Math.max(0, state.count - by)
    notify()
  }
}

export function setCount(value: number) {
  state.count = value
  state.status = 'loaded'
  notify()
}