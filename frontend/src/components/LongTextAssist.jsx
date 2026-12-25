import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * Barcha sahifalardagi tor matn inputlari uchun umumiy yordamchi:
 * - matn inputga sig'masa, o'ng chetda "⤢" tugmasi chiqadi (yoki F2) — kengaytirilgan muharrir ochiladi;
 * - muharrirda yozilgan matn darhol inputga yoziladi (React onChange ishlaydi);
 * - Esc — o'zgarishni bekor qilish, Enter yoki "Tayyor" — yopish;
 * - sig'magan input va kesilgan (ellipsis) matnlarga sichqoncha olib borilsa to'liq matn title sifatida ko'rinadi.
 * Inputni chiqarib tashlash uchun: data-no-expand atributi.
 */

const TEXT_TYPES = new Set(['text', 'search', 'email', 'tel', 'url'])
const nativeValueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set

function isTextInput(el) {
  return (
    el instanceof HTMLInputElement &&
    TEXT_TYPES.has(el.type) &&
    !el.closest('[data-no-expand]') &&
    el.closest('.ui-shell__main, .ui-dialog-overlay') !== null
  )
}

function isOverflowing(el) {
  return el.scrollWidth > el.clientWidth + 1
}

function writeValue(input, value) {
  if (!nativeValueSetter) return
  nativeValueSetter.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function syncTitle(el) {
  if (el.dataset.autoTitle === undefined && el.hasAttribute('title')) return
  const text = el instanceof HTMLInputElement ? el.value : el.textContent.trim()
  if (text && isOverflowing(el)) {
    el.title = text
    el.dataset.autoTitle = ''
  } else if (el.dataset.autoTitle !== undefined) {
    el.removeAttribute('title')
    delete el.dataset.autoTitle
  }
}

function LongTextAssist() {
  const [target, setTarget] = useState(null)
  const [rect, setRect] = useState(null)
  const [overflow, setOverflow] = useState(false)
  const [editor, setEditor] = useState(null) // { original, value }
  const popoverRef = useRef(null)
  const textareaRef = useRef(null)

  const measure = useCallback((el) => {
    if (!el || !el.isConnected) {
      setTarget(null)
      return
    }
    setRect(el.getBoundingClientRect())
    setOverflow(isOverflowing(el))
    el.classList.toggle('lt-has-expand', isOverflowing(el))
  }, [])

  const openEditor = useCallback((el) => {
    if (!el) return
    setTarget(el)
    setRect(el.getBoundingClientRect())
    setEditor({ original: el.value, value: el.value })
  }, [])

  const closeEditor = useCallback(
    (revert = false) => {
      if (editor && revert && target && target.value !== editor.original) {
        writeValue(target, editor.original)
      }
      setEditor(null)
      if (target?.isConnected && !target.disabled) target.focus()
    },
    [editor, target],
  )

  useEffect(() => {
    const onFocusIn = (event) => {
      const el = event.target
      if (popoverRef.current?.contains(el)) return
      if (isTextInput(el)) {
        setTarget(el)
        measure(el)
      } else {
        setTarget(null)
      }
    }
    const onInput = (event) => {
      if (isTextInput(event.target)) measure(event.target)
    }
    const onKeyDown = (event) => {
      if (event.key === 'F2' && isTextInput(event.target)) {
        event.preventDefault()
        openEditor(event.target)
      }
    }
    const onMouseOver = (event) => {
      const el = event.target
      if (!(el instanceof HTMLElement) || !el.closest('.ui-shell__main, .ui-dialog-overlay')) return
      if (el instanceof HTMLInputElement) {
        if (isTextInput(el) || el.disabled || el.readOnly) syncTitle(el)
        return
      }
      // Kesilgan matnli kataklar (td, span...) — faqat bola elementi yo'q bo'lsa
      if (el.childElementCount === 0 && el.textContent.length > 12) syncTitle(el)
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('input', onInput)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mouseover', onMouseOver)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('input', onInput)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mouseover', onMouseOver)
    }
  }, [measure, openEditor])

  // Qiymat React tomonidan o'zgarsa yoki sahifa siljisa — joylashuvni yangilash
  useEffect(() => {
    if (!target) return undefined
    const update = () => measure(target)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const observer = new ResizeObserver(update)
    observer.observe(target)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      observer.disconnect()
      target.classList.remove('lt-has-expand')
    }
  }, [target, measure])

  // Muharrirdan tashqariga bosilsa yopish
  useEffect(() => {
    if (!editor) return undefined
    const onPointerDown = (event) => {
      if (popoverRef.current?.contains(event.target) || event.target === target) return
      setEditor(null)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [editor, target])

  useLayoutEffect(() => {
    const area = textareaRef.current
    if (!area) return
    area.style.height = 'auto'
    area.style.height = `${Math.min(area.scrollHeight, 240)}px`
  }, [editor?.value])

  useEffect(() => {
    if (!editor) return
    const area = textareaRef.current
    if (area && document.activeElement !== area) {
      area.focus()
      area.setSelectionRange(area.value.length, area.value.length)
    }
  }, [editor])

  if (!target || !rect) return null

  const readOnly = target.readOnly || target.disabled
  const showButton = !editor && overflow && document.activeElement === target

  if (editor) {
    const viewport = window.innerWidth
    const width = Math.min(Math.max(rect.width, 360), viewport - 16)
    const left = Math.min(Math.max(rect.left, 8), viewport - width - 8)
    const below = window.innerHeight - rect.bottom > 220
    const style = below
      ? { left, width, top: rect.bottom + 4 }
      : { left, width, bottom: window.innerHeight - rect.top + 4 }
    const maxLength = target.maxLength > 0 ? target.maxLength : null
    const label =
      target.getAttribute('aria-label') ||
      target.closest('label')?.firstChild?.textContent?.trim() ||
      target.placeholder ||
      'Matn'
    return (
      <div ref={popoverRef} className="lt-popover" style={style} role="dialog" aria-label={`${label} — to'liq matn`}>
        <div className="lt-popover__head">
          <span>{label}</span>
          <small>
            {editor.value.length}
            {maxLength ? ` / ${maxLength}` : ''} belgi
          </small>
        </div>
        <textarea
          ref={textareaRef}
          value={editor.value}
          readOnly={readOnly}
          maxLength={maxLength || undefined}
          rows={2}
          onChange={(event) => {
            const value = event.target.value.replace(/\r?\n/g, ' ')
            setEditor((current) => ({ ...current, value }))
            writeValue(target, value)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              closeEditor(true)
            } else if (event.key === 'Enter') {
              event.preventDefault()
              closeEditor(false)
            }
          }}
        />
        <div className="lt-popover__actions">
          <span className="lt-popover__hint">{readOnly ? 'Faqat o‘qish uchun' : 'Enter — tayyor · Esc — bekor'}</span>
          {!readOnly && (
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => closeEditor(true)}>
              Bekor
            </button>
          )}
          <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => closeEditor(false)}>
            Tayyor
          </button>
        </div>
      </div>
    )
  }

  if (!showButton) return null
  return (
    <button
      type="button"
      className="lt-expand"
      style={{ top: rect.top + rect.height / 2, left: rect.right - 4 }}
      title="To'liq ko'rish va tahrirlash (F2)"
      aria-label="To'liq matnni ko'rish va tahrirlash"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => openEditor(target)}
    >
      ⤢
    </button>
  )
}

export default LongTextAssist
