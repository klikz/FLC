import { isInvalidCargoRow } from '../utils/labels'

/**
 * Zayavka yuk qatorlari jadvali (yaratish va tahrirlash uchun umumiy).
 * Oxirgi qatorda Enter — yangi qator qo'shadi.
 */
function CargoItemsEditor({ rows, units, unitsLoading = false, showErrors = false, onChange, onAdd, onRemove }) {
  const handleKeyDown = (event, index) => {
    if (event.key !== 'Enter' || event.target.tagName === 'SELECT') return
    event.preventDefault()
    if (index === rows.length - 1) onAdd()
  }

  return (
    <div className="zv-cargo">
      <div className="zv-cargo__scroll">
        <table className="zv-cargo-table">
          <thead>
            <tr>
              <th className="zv-cargo-table__idx">#</th>
              <th>
                Nomi<em className="zv-required">*</em>
              </th>
              <th>Model</th>
              <th className="zv-cargo-table__num">
                Soni<em className="zv-required">*</em>
              </th>
              <th className="zv-cargo-table__num">
                Og&apos;irlik<em className="zv-required">*</em>
              </th>
              <th className="zv-cargo-table__num">
                Hajm<em className="zv-required">*</em>
              </th>
              <th>
                Birlik<em className="zv-required">*</em>
              </th>
              <th>Batch</th>
              <th aria-label="Amallar" />
            </tr>
          </thead>
          <tbody>
            {rows.map((item, index) => {
              const invalid = showErrors && isInvalidCargoRow(item)
              return (
                <tr
                  key={item.id || item.key || `cargo-${index}`}
                  className={invalid ? 'is-invalid' : undefined}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                >
                  <td className="zv-cargo-table__idx">{index + 1}</td>
                  <td>
                    <input
                      value={item.name}
                      placeholder="Yuk nomi"
                      onChange={(e) => onChange(index, 'name', e.target.value)}
                      aria-label={`${index + 1}-qator nomi`}
                    />
                  </td>
                  <td>
                    <input
                      value={item.model}
                      placeholder="—"
                      onChange={(e) => onChange(index, 'model', e.target.value)}
                      aria-label={`${index + 1}-qator modeli`}
                    />
                  </td>
                  <td className="zv-cargo-table__num">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.quantity}
                      placeholder="0"
                      onChange={(e) => onChange(index, 'quantity', e.target.value)}
                      aria-label={`${index + 1}-qator soni`}
                    />
                  </td>
                  <td className="zv-cargo-table__num">
                    <div className="zv-suffix">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.weight}
                        placeholder="0"
                        onChange={(e) => onChange(index, 'weight', e.target.value)}
                        aria-label={`${index + 1}-qator og'irligi`}
                      />
                      <span>kg</span>
                    </div>
                  </td>
                  <td className="zv-cargo-table__num">
                    <div className="zv-suffix">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.volume_m3}
                        placeholder="0"
                        onChange={(e) => onChange(index, 'volume_m3', e.target.value)}
                        aria-label={`${index + 1}-qator hajmi`}
                      />
                      <span>m³</span>
                    </div>
                  </td>
                  <td>
                    <select
                      value={item.measurement_unit_id}
                      onChange={(e) => onChange(index, 'measurement_unit_id', e.target.value)}
                      disabled={unitsLoading}
                      aria-label={`${index + 1}-qator o'lchov birligi`}
                    >
                      <option value="">Tanlang</option>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.short_name || unit.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      value={item.batch}
                      placeholder="—"
                      onChange={(e) => onChange(index, 'batch', e.target.value)}
                      aria-label={`${index + 1}-qator batch`}
                    />
                  </td>
                  <td className="zv-cargo-table__actions">
                    <button
                      type="button"
                      className="zv-icon-button"
                      onClick={() => onRemove(index)}
                      title="Qatorni o'chirish"
                      aria-label={`${index + 1}-qatorni o'chirish`}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <button type="button" className="zv-add-row" onClick={onAdd}>
        ＋ Qator qo&apos;shish
      </button>
    </div>
  )
}

export default CargoItemsEditor
