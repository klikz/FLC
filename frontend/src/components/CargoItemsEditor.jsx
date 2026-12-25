import { isInvalidCargoRow } from '../utils/labels'

// lockExisting rejimida (yuk ortilgandan keyin) mavjud qatorlarda bu mayllar qulflanadi.
const LOCKED_EXISTING_FIELDS = ['quantity', 'weight', 'volume_m3', 'measurement_unit_id']

/**
 * Zayavka yuk qatorlari jadvali (yaratish va tahrirlash uchun umumiy).
 * Oxirgi qatorda Enter — yangi qator qo'shadi.
 * lockExisting: mavjud qatorlarda faqat nom/model/izoh tahrirlanadi, qolganlari qulflangan
 * va o'chirish tugmasi yashiriladi; yangi (IDsiz) qatorlar to'liq tahrirlanadi.
 */
function CargoItemsEditor({
  rows,
  units,
  unitsLoading = false,
  showErrors = false,
  lockExisting = false,
  onChange,
  onAdd,
  onRemove,
}) {
  const handleKeyDown = (event, index) => {
    if (event.key !== 'Enter' || event.target.tagName === 'SELECT') return
    event.preventDefault()
    if (index === rows.length - 1) onAdd()
  }

  const isFieldLocked = (item, field) =>
    lockExisting && Boolean(item.id) && LOCKED_EXISTING_FIELDS.includes(field)

  const input = (item, index, field, props = {}) => (
    <input
      className={`ui-input ui-input--sm${props.type === 'number' ? ' ui-input--num' : ''}`}
      value={item[field]}
      onChange={(event) => onChange(index, field, event.target.value)}
      disabled={isFieldLocked(item, field)}
      title={isFieldLocked(item, field) ? "Yuk ortilgandan keyin bu mayloni o'zgartirib bo'lmaydi" : undefined}
      aria-label={`${index + 1}-qator ${props.label}`}
      {...(props.type === 'number' ? { type: 'number', min: '0', step: 'any' } : {})}
      placeholder={props.placeholder}
    />
  )

  return (
    <div className="ui-stack">
      <div className="ui-table-wrap">
        <table className="ui-table ui-table--edit">
          <thead>
            <tr>
              <th className="ui-col-check">#</th>
              <th>
                Nomi<em className="ui-req">*</em>
              </th>
              <th>Model</th>
              <th className="ui-num">
                Soni<em className="ui-req">*</em>
              </th>
              <th className="ui-num">
                Og&apos;irlik, kg<em className="ui-req">*</em>
              </th>
              <th className="ui-num">
                Hajm, m³<em className="ui-req">*</em>
              </th>
              <th>
                Birlik<em className="ui-req">*</em>
              </th>
              <th>Izoh</th>
              <th className="ui-col-actions" aria-label="Amallar" />
            </tr>
          </thead>
          <tbody>
            {rows.map((item, index) => (
              <tr
                key={item.id || item.key || `cargo-${index}`}
                className={showErrors && isInvalidCargoRow(item) ? 'is-issue' : undefined}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <td className="ui-col-check ui-muted">{index + 1}</td>
                <td>{input(item, index, 'name', { label: 'nomi', placeholder: 'Yuk nomi' })}</td>
                <td>{input(item, index, 'model', { label: 'modeli', placeholder: '—' })}</td>
                <td>{input(item, index, 'quantity', { label: 'soni', type: 'number', placeholder: '0' })}</td>
                <td>{input(item, index, 'weight', { label: "og'irligi", type: 'number', placeholder: '0' })}</td>
                <td>{input(item, index, 'volume_m3', { label: 'hajmi', type: 'number', placeholder: '0' })}</td>
                <td>
                  <select
                    className="ui-select ui-input--sm"
                    value={item.measurement_unit_id}
                    onChange={(event) => onChange(index, 'measurement_unit_id', event.target.value)}
                    disabled={unitsLoading || isFieldLocked(item, 'measurement_unit_id')}
                    title={isFieldLocked(item, 'measurement_unit_id') ? "Yuk ortilgandan keyin bu mayloni o'zgartirib bo'lmaydi" : undefined}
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
                <td>{input(item, index, 'batch', { label: 'izoh', placeholder: '—' })}</td>
                <td className="ui-col-actions">
                  {(!lockExisting || !item.id) && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--ghost ui-btn--icon"
                      onClick={() => onRemove(index)}
                      title="Qatorni o'chirish"
                      aria-label={`${index + 1}-qatorni o'chirish`}
                    >
                      ✕
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="ui-btn ui-btn--ghost ui-btn--block ui-add-row" onClick={onAdd}>
        ＋ Qator qo&apos;shish <span className="ui-muted ui-text-sm">(yoki oxirgi qatorda Enter)</span>
      </button>
    </div>
  )
}

export default CargoItemsEditor
