import { useEffect, useId, useRef } from 'react'

function Modal({
  open,
  title,
  children,
  onClose,
  closeDisabled = false,
  className = '',
  showCloseButton = true,
}) {
  const titleId = useId()
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const previousFocus = document.activeElement
    const dialog = dialogRef.current
    const focusTarget = dialog?.querySelector(
      'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )
    ;(focusTarget || dialog)?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !closeDisabled) {
        onClose()
        return
      }

      if (event.key === 'Tab' && dialog) {
        const focusable = Array.from(
          dialog.querySelectorAll(
            'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusable.length === 0) {
          event.preventDefault()
          dialog.focus()
        } else if (event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault()
          focusable.at(-1).focus()
        } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
          event.preventDefault()
          focusable[0].focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [open, closeDisabled, onClose])

  if (!open) return null

  return (
    <div
      className="zayavka-preview-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className={`zayavka-preview-modal__content ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <h2 id={titleId} className="visually-hidden">
          {title}
        </h2>
        {showCloseButton && (
          <button
            type="button"
            className="zayavka-preview-modal__close"
            onClick={onClose}
            disabled={closeDisabled}
          >
            Yopish
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

export default Modal
