import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { registerToastHandlers } from '../services/api'
import { createSafeId } from '../utils/browser'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (type, message) => {
      const id = createSafeId()
      setToasts((current) => [...current, { id, type, message }])
      setTimeout(() => removeToast(id), 4000)
    },
    [removeToast],
  )

  const showSuccess = useCallback(
    (message) => showToast('success', message),
    [showToast],
  )

  const showError = useCallback(
    (message) => showToast('error', message),
    [showToast],
  )

  useEffect(() => {
    registerToastHandlers({ showSuccess, showError })
  }, [showSuccess, showError])

  const value = useMemo(
    () => ({ showSuccess, showError }),
    [showSuccess, showError],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="ui-toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`ui-toast ui-toast--${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}
