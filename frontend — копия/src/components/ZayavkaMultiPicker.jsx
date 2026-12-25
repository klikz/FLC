import { useMemo, useState } from 'react'

/** Qidiruvli zayavka tanlash ro'yxati: bosish — tanlash / bekor qilish. */
function ZayavkaMultiPicker({ zayavkas, selectedIds, onChange, disabled }) {
  const [search, setSearch] = useState('')
  const selected = useMemo(() => new Set(selectedIds.map(Number)), [selectedIds])

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    const list = query
      ? zayavkas.filter((item) =>
          [`#${item.id}`, item.general_name, item.region_name, item.receiver_name, item.supplier_name]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query)),
        )
      : zayavkas
    // Tanlanganlar tepada
    return [...list].sort((a, b) => Number(selected.has(b.id)) - Number(selected.has(a.id)))
  }, [zayavkas, search, selected])

  const toggle = (id) => {
    if (disabled) return
    onChange(
      selected.has(Number(id))
        ? selectedIds.filter((item) => Number(item) !== Number(id))
        : [...selectedIds, Number(id)],
    )
  }

  return (
    <div className="zv-picker">
      <div className="zv-picker__bar">
        <input
          type="search"
          className="zv-search"
          placeholder="Zayavka qidirish: ID, nomi, region, qabul qiluvchi..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          disabled={disabled}
        />
        <span className="zv-muted">
          {selectedIds.length} / {zayavkas.length} tanlandi
        </span>
        {selectedIds.length > 0 && (
          <button type="button" className="ghost-button" onClick={() => onChange([])} disabled={disabled}>
            Tozalash
          </button>
        )}
      </div>
      {zayavkas.length === 0 && <div className="zv-empty">Ortish uchun faol zayavka yo&apos;q</div>}
      {zayavkas.length > 0 && visible.length === 0 && (
        <div className="zv-empty">Qidiruv bo&apos;yicha zayavka topilmadi</div>
      )}
      {visible.length > 0 && (
        <div className="zv-picker__list" role="listbox" aria-multiselectable="true">
          {visible.map((item) => {
            const isSelected = selected.has(Number(item.id))
            const meta = [item.region_name, item.receiver_name].filter(Boolean).join(' → ')
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`zv-picker__item${isSelected ? ' is-selected' : ''}`}
                onClick={() => toggle(item.id)}
                disabled={disabled}
              >
                <span className="zv-picker__check" aria-hidden="true">
                  {isSelected ? '✓' : ''}
                </span>
                <span className="zv-picker__body">
                  <strong>
                    #{item.id} {item.general_name || 'Nomsiz'}
                  </strong>
                  {meta && <small>{meta}</small>}
                </span>
                {Number(item.weight) > 0 && (
                  <span className="zv-picker__weight">{Number(item.weight).toLocaleString('uz-UZ')} kg</span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ZayavkaMultiPicker
