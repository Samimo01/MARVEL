import { useEffect, useState } from 'react'
import * as store from './store.ts'

export function useUnreadCount() {
  const [snap, setSnap] = useState(() => ({
    count: store.getCount(),
    status: store.getStatus(),
  }))

  useEffect(() => {
    return store.subscribe(() =>
      setSnap({ count: store.getCount(), status: store.getStatus() }),
    )
  }, [])

  const isLoading = snap.status === 'idle' || snap.status === 'loading'

  return {
    count: snap.count,
    status: snap.status,
    isLoading,
    refresh: store.refresh,
    decrement: store.decrement,
    setCount: store.setCount,
  }
}