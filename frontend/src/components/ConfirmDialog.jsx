import { useEffect } from 'react'

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Tasdiqlash',
  cancelLabel = 'Bekor qilish',
  loading = false,
  danger = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) {
      return undefined
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !loading) {
        onCancel()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, loading, onCancel])

  if (!open) {
    return null
  }

  return (
    <div className="dialog-overlay" onClick={loading ? undefined : onCancel}>
      <div
        className={`dialog-card ${danger ? 'dialog-card--danger' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-card__titlebar">
          <h2 id="dialog-title" className="dialog-card__title">
            {title}
          </h2>
        </div>
        <div className="dialog-card__body">
          {description && <p className="dialog-card__description">{description}</p>}
          <div className="dialog-card__actions">
            {cancelLabel ? (
              <button
                type="button"
                className="ghost-button"
                onClick={onCancel}
                disabled={loading}
              >
                {cancelLabel}
              </button>
            ) : null}
            <button
              type="button"
              className={danger ? 'danger-button' : 'primary-button'}
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? 'Kutilmoqda...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
