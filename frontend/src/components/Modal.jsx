import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

function Modal({
  open,
  title,
  children,
  onClose,
  closeDisabled = false,
  className = '',
  showCloseButton = true,
  size = 'wide',
}) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const closeDisabledRef = useRef(closeDisabled)
  const wasOpenRef = useRef(false)

  onCloseRef.current = onClose
  closeDisabledRef.current = closeDisabled

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false
      return undefined
    }

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialog = dialogRef.current
    const justOpened = !wasOpenRef.current
    wasOpenRef.current = true

    if (justOpened) {
      const focusTarget =
        dialog?.querySelector(
          'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
        ) ||
        dialog?.querySelector(
          'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
        )
      ;(focusTarget || dialog)?.focus()
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !closeDisabledRef.current) {
        onCloseRef.current()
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
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      if (!open) {
        previousFocus?.focus?.()
      }
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="ui-dialog-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className={`ui-dialog ui-dialog--${size} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="ui-dialog__head">
          <h2 id={titleId} className="ui-dialog__title">
            {title}
          </h2>
          {showCloseButton && (
            <button type="button" className="ui-dialog__close" onClick={onClose} disabled={closeDisabled} aria-label="Yopish">
              ×
            </button>
          )}
        </div>
        <div className="ui-dialog__body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export default Modal
