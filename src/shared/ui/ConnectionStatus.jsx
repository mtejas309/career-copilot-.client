import { useSyncExternalStore } from 'react'

function subscribe(update) {
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return () => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
  }
}

export default function ConnectionStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)
  if (online) return null
  return (
    <p role="status" className="fixed inset-x-0 top-0 z-50 bg-amber-100 p-2 text-center text-sm text-amber-950">
      You are offline. Reconnect before saving changes.
    </p>
  )
}
