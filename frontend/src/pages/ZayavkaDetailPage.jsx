import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  fetchMeasurementUnits,
  fetchReceivers,
  fetchRegions,
  fetchSuppliers,
  fetchYurTypes,
  fetchZayavka,
  updateZayavka,
} from '../services/api'
import { emptyCargoItem, defaultMeasurementUnitId } from '../utils/labels'
import {
  formatDate,
  formatDateTime,
  getCargoLocationLabel,
  getRequestErrorState,
} from '../utils/formatters'
import { formatExceptionCodes } from '../utils/warehouseExceptions'
import { formatStatusProgress } from '../utils/zayavkaStatus'

function ZayavkaDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')
  const [units, setUnits] = useState([])
  const [yurTypes, setYurTypes] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [receivers, setReceivers] = useState([])
  const [regions, setRegions] = useState([])
  const [form, setForm] = useState(null)
  const [cargoRows, setCargoRows] = useState([])

  const zayavka = data?.zayavka
  const cargoItems = data?.cargo_items || []
  const canEdit = Number(zayavka?.shipped_cargo_quantity || 0) === 0

  const totalDocuments = useMemo(
    () =>
      Object.values(data?.files || {}).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0,
      ),
    [data?.files],
  )

  async function reload() {
    const response = await fetchZayavka(id)
    setData(response)
    return response
  }

  useEffect(() => {
    let active = true
    async function load() {
      setData(null)
      setLoadState(null)
      setLoading(true)
      setEditing(false)
      try {
        const response = await fetchZayavka(id)
        if (active) setData(response)
      } catch (error) {
        if (active) setLoadState(getRequestErrorState(error))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  async function startEdit() {
    setEditError('')
    try {
      const [unitsData, yurTypesData, suppliersData, receiversData, regionsData] =
        await Promise.all([
          fetchMeasurementUnits(),
          fetchYurTypes(),
          fetchSuppliers(),
          fetchReceivers(),
          fetchRegions(),
        ])
      setUnits(unitsData)
      setYurTypes(yurTypesData)
      setSuppliers(suppliersData)
      setReceivers(receiversData)
      setRegions(regionsData)
      const defaultUnit = defaultMeasurementUnitId(unitsData)
      setForm({
        general_name: zayavka.general_name || '',
        type: zayavka.type || '',
        supplier_name: zayavka.supplier_name || '',
        receiver_name: zayavka.receiver_name || '',
        region_id: zayavka.region_id ? String(zayavka.region_id) : '',
        cargo_ready_at: zayavka.cargo_ready_at
          ? String(zayavka.cargo_ready_at).slice(0, 10)
          : '',
      })
      setCargoRows(
        cargoItems.length
          ? cargoItems.map((item) => ({
              id: item.id,
              name: item.name || '',
              model: item.model || '',
              quantity: String(item.quantity ?? ''),
              weight: String(item.weight ?? ''),
              volume_m3: String(item.volume_m3 ?? ''),
              measurement_unit_id: item.measurement_unit_id
                ? String(item.measurement_unit_id)
                : defaultUnit || '',
              batch: item.batch || '',
            }))
          : [emptyCargoItem(defaultUnit)],
      )
      setEditing(true)
    } catch (err) {
      setEditError(err.message || 'Tahrirlash uchun maʼlumot yuklanmadi')
    }
  }

  async function handleSave(event) {
    event.preventDefault()
    if (!form) return
    setSaving(true)
    setEditError('')
    try {
      const filled = cargoRows.filter(
        (row) =>
          row.name.trim() ||
          row.model.trim() ||
          row.quantity !== '' ||
          row.weight !== '' ||
          row.volume_m3 !== '' ||
          row.batch.trim(),
      )
      if (filled.length === 0) {
        setEditError('Kamida bitta yuk qatori kerak')
        return
      }
      const cargo_items = filled.map((row) => ({
        ...(row.id ? { id: Number(row.id) } : {}),
        name: row.name.trim(),
        model: row.model.trim(),
        quantity: Number(row.quantity),
        weight: Number(row.weight || 0),
        volume_m3: Number(row.volume_m3 || 0),
        measurement_unit_id: Number(row.measurement_unit_id),
        batch: row.batch.trim(),
      }))
      const quantity = cargo_items.reduce((sum, item) => sum + item.quantity, 0)
      const weight = cargo_items.reduce((sum, item) => sum + item.weight, 0)
      const volume_m3 = cargo_items.reduce((sum, item) => sum + item.volume_m3, 0)
      await updateZayavka(id, {
        general_name: form.general_name.trim(),
        type: form.type.trim(),
        supplier_name: form.supplier_name.trim(),
        receiver_name: form.receiver_name.trim(),
        region_id: Number(form.region_id),
        cargo_ready_at: form.cargo_ready_at,
        quantity: Math.round(quantity) || 1,
        weight,
        volume_m3,
        volume_length: 0,
        volume_width: 0,
        volume_height: 0,
        cargo_items,
      })
      await reload()
      setEditing(false)
    } catch (err) {
      setEditError(err.response?.data?.error || err.message || 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  function updateCargoRow(index, patch) {
    setCargoRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  return (
    <section className="content-card content-card--fill zayavka-detail-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <Link to="/zayavka/royhat" className="back-link">
            ← Zayavkalar ro&apos;yxatiga qaytish
          </Link>
          <h1>Zayavka ma&apos;lumotlari</h1>
          {zayavka && <p>ID: {zayavka.id}</p>}
        </div>
        {canEdit && !editing && zayavka && (
          <button type="button" className="secondary-button" onClick={startEdit}>
            Tahrirlash
          </button>
        )}
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && (loadState === 'not-found' || (!loadState && !zayavka)) && (
        <p className="content-message">Zayavka topilmadi</p>
      )}
      {!loading && loadState === 'error' && (
        <p className="content-error" role="alert">
          Zayavka ma&apos;lumotlarini yuklab bo&apos;lmadi
        </p>
      )}
      {zayavka && !canEdit && (
        <p className="content-message">
          Yuk mashinaga ortilganidan keyin zayavkani tahrirlash mumkin emas.
        </p>
      )}
      {editError && <p className="form-error">{editError}</p>}

      {zayavka && editing && form && (
        <form className="zayavka-form" onSubmit={handleSave}>
          <div className="zayavka-form__section">
            <h2>Asosiy ma&apos;lumotlar</h2>
            <div className="zayavka-form__main-grid">
              <label>
                Umumiy nomi
                <input
                  value={form.general_name}
                  onChange={(e) => setForm((c) => ({ ...c, general_name: e.target.value }))}
                  required
                />
              </label>
              <label>
                Turi
                <select
                  value={form.type}
                  onChange={(e) => setForm((c) => ({ ...c, type: e.target.value }))}
                  required
                >
                  <option value="">Tanlang</option>
                  {yurTypes.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Yetkazib beruvchi
                <input
                  list="zayavka-edit-suppliers"
                  value={form.supplier_name}
                  onChange={(e) => setForm((c) => ({ ...c, supplier_name: e.target.value }))}
                  required
                />
                <datalist id="zayavka-edit-suppliers">
                  {suppliers.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                Qabul qiluvchi
                <input
                  list="zayavka-edit-receivers"
                  value={form.receiver_name}
                  onChange={(e) => setForm((c) => ({ ...c, receiver_name: e.target.value }))}
                  required
                />
                <datalist id="zayavka-edit-receivers">
                  {receivers.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                Ortilish regioni
                <select
                  value={form.region_id}
                  onChange={(e) => setForm((c) => ({ ...c, region_id: e.target.value }))}
                  required
                >
                  <option value="">Tanlang</option>
                  {regions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Yuk tayyor sana
                <input
                  type="date"
                  value={form.cargo_ready_at}
                  onChange={(e) => setForm((c) => ({ ...c, cargo_ready_at: e.target.value }))}
                  required
                />
              </label>
            </div>
          </div>

          <div className="zayavka-form__section">
            <h2>Yuklar</h2>
            {cargoRows.map((row, index) => (
              <div key={row.id || `new-${index}`} className="zayavka-form__main-grid" style={{ marginBottom: 12 }}>
                <label>
                  Nomi
                  <input
                    value={row.name}
                    onChange={(e) => updateCargoRow(index, { name: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Model
                  <input
                    value={row.model}
                    onChange={(e) => updateCargoRow(index, { model: e.target.value })}
                  />
                </label>
                <label>
                  Soni
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={row.quantity}
                    onChange={(e) => updateCargoRow(index, { quantity: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Og&apos;irlik
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={row.weight}
                    onChange={(e) => updateCargoRow(index, { weight: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Hajm (m³)
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={row.volume_m3}
                    onChange={(e) => updateCargoRow(index, { volume_m3: e.target.value })}
                    required
                  />
                </label>
                <label>
                  O&apos;lchov
                  <select
                    value={row.measurement_unit_id}
                    onChange={(e) =>
                      updateCargoRow(index, { measurement_unit_id: e.target.value })
                    }
                    required
                  >
                    <option value="">Tanlang</option>
                    {units.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.short_name ? ` (${item.short_name})` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Batch
                  <input
                    value={row.batch}
                    onChange={(e) => updateCargoRow(index, { batch: e.target.value })}
                  />
                </label>
                {cargoRows.length > 1 && (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => setCargoRows((prev) => prev.filter((_, i) => i !== index))}
                  >
                    O&apos;chirish
                  </button>
                )}
              </div>
            ))}
            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setCargoRows((prev) => [...prev, emptyCargoItem(defaultMeasurementUnitId(units))])
                }
              >
                Yuk qo&apos;shish
              </button>
              <button type="button" className="secondary-button" onClick={() => setEditing(false)}>
                Bekor
              </button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </form>
      )}

      {!loading && zayavka && !editing && (
        <div className="zayavka-detail">
          <div className="info-grid">
            <article className="info-item">
              <span className="info-item__label">Umumiy nomi</span>
              <span className="info-item__value">{zayavka.general_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Turi</span>
              <span className="info-item__value">{zayavka.type}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yetkazib beruvchi</span>
              <span className="info-item__value">{zayavka.supplier_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Qabul qiluvchi</span>
              <span className="info-item__value">{zayavka.receiver_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Ortilish regioni</span>
              <span className="info-item__value">{zayavka.region_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Soni</span>
              <span className="info-item__value">{zayavka.quantity}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Og&apos;irligi</span>
              <span className="info-item__value">{zayavka.weight}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Hajm (m³)</span>
              <span className="info-item__value">
                {zayavka.volume_m3?.toFixed?.(4) ?? zayavka.volume_m3}
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yuk tayyor bo&apos;lish sanasi</span>
              <span className="info-item__value">
                {zayavka.cargo_ready_at ? formatDate(zayavka.cargo_ready_at) : '-'}
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Status</span>
              <span className="info-item__value">
                <span
                  className="status-badge"
                  style={{ backgroundColor: zayavka.status_color || '#9a9a9a' }}
                >
                  {zayavka.status_name || zayavka.status || '-'}
                  {(() => {
                    const progress = formatStatusProgress(zayavka)
                    return progress ? ` ${progress}` : ''
                  })()}
                </span>
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yuk ortilish sanasi</span>
              <span className="info-item__value info-item__value--stack">
                <span>Boshlangan: {zayavka.loading_started_at || '-'}</span>
                <span>To&apos;liq ortilgan: {zayavka.loading_completed_at || '-'}</span>
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yaratilgan</span>
              <span className="info-item__value">{formatDateTime(zayavka.created_at)}</span>
            </article>
          </div>

          <div className="zayavka-detail__section">
            <h2>Hujjatlar to&apos;plami</h2>
            <p className="content-message">Yuklangan hujjatlar soni: {totalDocuments}</p>
            <Link to={`/zayavka/${id}/hujjatlar`} className="primary-button">
              Hujjatlar sahifasiga o&apos;tish
            </Link>
          </div>

          <div className="zayavka-detail__section">
            <h2>Ortiladigan yuk ma&apos;lumotlari</h2>
            <p className="content-message">Yuk nomini bosing — to&apos;liq ma&apos;lumot ochiladi</p>
            {cargoItems.length === 0 && <p className="content-message">Yuk ma&apos;lumotlari yo&apos;q</p>}
            {cargoItems.length > 0 && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nomi</th>
                      <th>Model</th>
                      <th>Soni</th>
                      <th>Og&apos;irligi (kg)</th>
                      <th>Hajmi (m³)</th>
                      <th>O&apos;lchov birligi</th>
                      <th>Batch</th>
                      <th>Holat</th>
                      <th>Tashqi ombor</th>
                      <th>Ichki ombor</th>
                      <th>Mashina</th>
                      <th>Ortilish sanasi</th>
                      <th>Muammo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargoItems.map((item) => (
                      <tr
                        key={item.id}
                        className={[
                          item.has_open_exception
                            ? 'data-table__row--exception'
                            : item.location_status === 'ichki_omborda' ||
                                item.location_status === 'tashqi_omborda' ||
                                item.loaded_tracking_id
                              ? 'data-table__row--loaded'
                              : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <td>
                          <Link to={`/zayavka/${id}/cargo/${item.id}`}>{item.name}</Link>
                        </td>
                        <td>{item.model}</td>
                        <td>{item.quantity}</td>
                        <td>{item.weight ?? 0}</td>
                        <td>{item.volume_m3 ?? 0}</td>
                        <td>{item.measurement_unit || '-'}</td>
                        <td>{item.batch}</td>
                        <td>
                          <span className="status-badge status-badge--muted">
                            {getCargoLocationLabel(item.location_status)}
                          </span>
                        </td>
                        <td>
                          <div>{item.tashqi_warehouse_name || '-'}</div>
                          <div className="cargo-qty-ratio">
                            {item.tashqi_required_quantity ?? item.quantity}/
                            {item.tashqi_actual_quantity ?? 0}
                          </div>
                        </td>
                        <td>
                          <div>{item.ichki_warehouse_name || '-'}</div>
                          <div className="cargo-qty-ratio">
                            {item.ichki_required_quantity ?? 0}/{item.ichki_actual_quantity ?? 0}
                          </div>
                        </td>
                        <td>
                          {item.loaded_tracking_id ? (
                            <Link
                              to={`/tracking/${item.loaded_tracking_id}`}
                              onClick={(event) => event.stopPropagation()}
                            >
                              {item.car_number || `#${item.loaded_tracking_id}`}
                            </Link>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>{item.loading_date || '-'}</td>
                        <td>
                          {item.has_open_exception ? (
                            <span className="zayavka-issue-label">
                              {formatExceptionCodes(item.open_exception_codes) || 'Muammo'}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default ZayavkaDetailPage
