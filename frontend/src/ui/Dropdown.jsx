import { useEffect, useId, useMemo, useRef, useState } from 'react'

/**
 * Qidiruvli dropdown (bitta qiymat). items: [{ id, name, meta? }].
 * Klaviatura: ↓/↑ — harakat, Enter — tanlash, Esc — yopish.
 */
function Dropdown({
  items,
  value,
  onChange,
  placeholder = 'Tanlang',
  emptyLabel = "Ro'yxat bo'sh",
  disabled = false,
  invalid = false,
  ariaLabel,
  searchThreshold = 6,
  maxRows = 8,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const rootRef = useRef(null)
  const listRef = useRef(null)
  const searchRef = useRef(null)
  const triggerRef = useRef(null)
  const listId = useId()
  const searchable = items.length >= searchThreshold

  const selected = items.find((item) => String(item.id) === String(value))

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) =>
      [item.name, item.meta].filter(Boolean).some((text) => String(text).toLowerCase().includes(q)),
    )
  }, [items, query])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus()
  }, [open, searchable])

  const openPanel = () => {
    setQuery('')
    setCursor(Math.max(0, items.findIndex((item) => String(item.id) === String(value))))
    setOpen(true)
  }

  useEffect(() => {
    listRef.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor, open])

  const choose = (item) => {
    onChange(String(item.id))
    setOpen(false)
    setQuery('')
    triggerRef.current?.focus()
  }

  const handleKeyDown = (event) => {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openPanel()
      }
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setCursor((current) => Math.min(current + 1, visible.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (visible[cursor]) choose(visible[cursor])
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className={`ui-dropdown${open ? ' is-open' : ''}`} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className={`ui-select ui-dropdown__trigger${invalid ? ' is-invalid' : ''}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        title={selected ? [selected.name, selected.meta].filter(Boolean).join(' — ') : undefined}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        <span className={selected ? 'ui-dropdown__value' : 'ui-dropdown__placeholder'}>
          {selected ? selected.name : placeholder}
        </span>
        <span className="ui-dropdown__caret" aria-hidden="true" />
      </button>
      {open && (
        <div className="ui-dropdown__panel">
          {searchable && (
            <div className="ui-search">
              <input
                ref={searchRef}
                type="search"
                className="ui-input ui-input--sm"
                placeholder="Qidirish..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setCursor(0)
                }}
                aria-label="Qidirish"
                data-no-expand
              />
            </div>
          )}
          <div
            ref={listRef}
            id={listId}
            className="ui-dropdown__list"
            role="listbox"
            style={{ maxHeight: maxRows * 30 }}
          >
            {items.length === 0 && <div className="ui-list__empty">{emptyLabel}</div>}
            {items.length > 0 && visible.length === 0 && <div className="ui-list__empty">Topilmadi</div>}
            {visible.map((item, index) => {
              const isSelected = String(item.id) === String(value)
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  className={`ui-dropdown__option${isSelected ? ' is-selected' : ''}${index === cursor ? ' is-cursor' : ''}`}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => choose(item)}
                >
                  <span className="ui-dropdown__check" aria-hidden="true">
                    {isSelected ? '✓' : ''}
                  </span>
                  <span className="ui-list__text">{item.name}</span>
                  {item.meta && <span className="ui-list__meta">{item.meta}</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default Dropdown
