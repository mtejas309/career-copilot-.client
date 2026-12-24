import { useCallback, useEffect, useState } from 'react'
import { ToastContext } from '../../hooks/useToast'

export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const notify = useCallback((message, tone = 'success') => setToast({ message, tone }), [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={notify}>
      {children}
      {toast && (
        <div role={toast.tone === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-6 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-4 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${toast.tone === 'error' ? 'bg-red-800' : 'bg-emerald-800'}`}>
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </ToastContext.Provider>
  )
}
