function ZayavkaMultiPicker({ zayavkas, selectedIds, onChange, disabled }) {
  const selected = new Set(selectedIds.map(String))
  const available = zayavkas.filter((item) => !selected.has(String(item.id)))

  const addZayavka = (event) => {
    const value = event.target.value
    event.target.value = ''
    if (!value) return
    onChange([...selectedIds, Number(value)])
  }

  const removeZayavka = (id) => {
    onChange(selectedIds.filter((item) => Number(item) !== Number(id)))
  }

  return (
    <div className="zayavka-multi-picker">
      <label>
        Zayavka qo&apos;shish
        <select onChange={addZayavka} disabled={disabled || available.length === 0} defaultValue="">
          <option value="" disabled>
            {available.length === 0 ? 'Barcha zayavkalar tanlangan' : 'Tanlang'}
          </option>
          {available.map((item) => (
            <option key={item.id} value={item.id}>
              #{item.id} — {item.general_name || 'Nomsiz'}
            </option>
          ))}
        </select>
      </label>
      <div className="zayavka-chips">
        {selectedIds.length === 0 && (
          <span className="zayavka-chips__empty">Hali zayavka tanlanmagan</span>
        )}
        {selectedIds.map((id) => {
          const item = zayavkas.find((row) => Number(row.id) === Number(id))
          return (
            <button
              key={id}
              type="button"
              className="zayavka-chip"
              onClick={() => removeZayavka(id)}
              disabled={disabled}
            >
              #{id} {item?.general_name || ''}
              <span aria-hidden>×</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default ZayavkaMultiPicker
