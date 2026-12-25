import { useEffect, useId, useMemo, useRef, useState } from 'react'

/**
 * Zayavkalarni ko'p tanlash dropdowni: qidiruv + belgilash (checkbox).
 * Har bir variantda zayavka nomi, yuk jo'natuvchi va og'irligi ko'rinadi.
 */
function ZayavkaMultiPicker({ zayavkas, selectedIds, onChange, disabled, invalid }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const searchRef = useRef(null)
  const listId = useId()
  const selected = useMemo(() => new Set(selectedIds.map(Number)), [selectedIds])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    searchRef.current?.focus()
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? zayavkas.filter((item) =>
          [`#${item.id}`, item.general_name, item.region_name, item.receiver_name, item.supplier_name]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(q)),
        )
      : zayavkas
    return [...list].sort((a, b) => Number(selected.has(Number(b.id))) - Number(selected.has(Number(a.id))))
  }, [zayavkas, query, selected])

  const toggle = (id) => {
    onChange(
      selected.has(Number(id))
        ? selectedIds.filter((item) => Number(item) !== Number(id))
        : [...selectedIds, Number(id)],
    )
  }

  const chosen = zayavkas.filter((item) => selected.has(Number(item.id)))
  const label =
    chosen.length === 0
      ? null
      : chosen.length === 1
        ? `#${chosen[0].id} ${chosen[0].general_name || 'Nomsiz'}`
        : `${chosen.length} ta buyurtma tanlandi`

  return (
    <div
      ref={rootRef}
      className={`ui-dropdown${open ? ' is-open' : ''}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          setOpen(false)
        }
      }}
    >
      <button
        type="button"
        className={`ui-select ui-dropdown__trigger${invalid ? ' is-invalid' : ''}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label="Mavjud buyurtmalar"
        title={chosen.map((item) => `#${item.id} ${item.general_name || 'Nomsiz'}`).join('\n') || undefined}
        onClick={() => {
          setQuery('')
          setOpen((current) => !current)
        }}
      >
        <span className={label ? 'ui-dropdown__value' : 'ui-dropdown__placeholder'}>
          {label || 'Buyurtmani tanlang'}
        </span>
        <span className="ui-dropdown__caret" aria-hidden="true" />
      </button>
      {open && (
        <div className="ui-dropdown__panel ui-dropdown__panel--wide">
          <div className="ui-search">
            <input
              ref={searchRef}
              type="search"
              className="ui-input ui-input--sm"
              placeholder="ID, nom, jo‘natuvchi, region..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Buyurtma qidirish"
              data-no-expand
            />
          </div>
          <div id={listId} className="ui-dropdown__list" role="listbox" aria-multiselectable="true" style={{ maxHeight: 300 }}>
            {zayavkas.length === 0 && <div className="ui-list__empty">Ortish uchun faol buyurtma yo‘q</div>}
            {zayavkas.length > 0 && visible.length === 0 && <div className="ui-list__empty">Topilmadi</div>}
            {visible.map((item) => {
              const isSelected = selected.has(Number(item.id))
              const meta = [item.region_name, item.receiver_name].filter(Boolean).join(' → ')
              const weight = Number(item.weight) > 0 ? `${Number(item.weight).toLocaleString('uz-UZ')} kg` : ''
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`ui-dropdown__option ui-dropdown__option--two${isSelected ? ' is-selected' : ''}`}
                  title={[`#${item.id} ${item.general_name || 'Nomsiz'}`, `Jo‘natuvchi: ${item.supplier_name || '—'}`, meta, weight]
                    .filter(Boolean)
                    .join('\n')}
                  onClick={() => toggle(item.id)}
                >
                  <span className="ui-list__mark ui-list__mark--box" aria-hidden="true">
                    {isSelected ? '✓' : ''}
                  </span>
                  <span className="ui-pick__body">
                    <span className="ui-list__text">
                      #{item.id} {item.general_name || 'Nomsiz'}
                    </span>
                    <small className="ui-pick__sender">Jo‘natuvchi: {item.supplier_name || '—'}</small>
                  </span>
                  {weight && <span className="ui-list__meta">{weight}</span>}
                </button>
              )
            })}
          </div>
          {selectedIds.length > 0 && (
            <button type="button" className="ui-dropdown__option" onClick={() => onChange([])}>
              ✕ Tanlovni tozalash ({selectedIds.length})
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default ZayavkaMultiPicker
