import { useEffect, useId } from 'react'
import { createPortal } from 'react-dom'

/** Umumiy dialog oynasi: Esc va fon bosilganda yopiladi (busy bo'lmasa). */
function Dialog({ open, title, size, tone, onClose, busy = false, actions, children }) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  if (!open) return null

  const className = [
    'ui-dialog',
    size && `ui-dialog--${size}`,
    tone === 'danger' && 'ui-dialog--danger',
  ]
    .filter(Boolean)
    .join(' ')

  return createPortal(
    <div className="ui-dialog-overlay" onMouseDown={() => !busy && onClose?.()}>
      <div
        className={className}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="ui-dialog__head">
          <h2 id={titleId} className="ui-dialog__title">
            {title}
          </h2>
          {onClose && (
            <button
              type="button"
              className="ui-dialog__close"
              onClick={onClose}
              disabled={busy}
              aria-label="Yopish"
            >
              ×
            </button>
          )}
        </div>
        <div className="ui-dialog__body">{children}</div>
        {actions && <div className="ui-dialog__actions">{actions}</div>}
      </div>
    </div>,
    document.body,
  )
}

export default Dialog
