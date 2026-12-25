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
import CargoItemsEditor from '../components/CargoItemsEditor'
import { useToast } from '../contexts/ToastContext'
import { emptyCargoItem, defaultMeasurementUnitId, isFilledCargoRow } from '../utils/labels'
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
  const { showSuccess } = useToast()
  const [search, setSearch] = useState('')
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
  const cargoItems = useMemo(() => data?.cargo_items || [], [data?.cargo_items])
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
      const filled = cargoRows.filter(isFilledCargoRow)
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
      showSuccess('Zayavka saqlandi')
    } catch (err) {
      setEditError(err.response?.data?.error || err.message || 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  function updateCargoRow(index, patch) {
    setCargoRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  const locationStats = useMemo(() => {
    const counts = {}
    let issues = 0
    cargoItems.forEach((item) => {
      const key = item.location_status || 'pending'
      counts[key] = (counts[key] || 0) + 1
      if (item.has_open_exception) issues += 1
    })
    return {
      issues,
      segments: LOCATION_ORDER.filter((key) => counts[key]).map((key) => ({
        key,
        count: counts[key],
        pct: (counts[key] / cargoItems.length) * 100,
      })),
    }
  }, [cargoItems])

  const filteredCargo = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return cargoItems
    return cargoItems.filter((item) =>
      [item.name, item.model, item.batch, item.car_number]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [cargoItems, search])

  const statusProgress = zayavka ? formatStatusProgress(zayavka) : ''

  return (
    <section className="content-card content-card--fill zayavka-detail-page zv-page">
      <Link to="/zayavka/royhat" className="back-link">
        ← Zayavkalar ro&apos;yxati
      </Link>

      {loading && (
        <div className="zv-skeleton" aria-label="Yuklanmoqda">
          <div className="zv-skeleton__bar zv-skeleton__bar--title" />
          <div className="zv-skeleton__row">
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
          </div>
          <div className="zv-skeleton__bar zv-skeleton__bar--block" />
        </div>
      )}
      {!loading && (loadState === 'not-found' || (!loadState && !zayavka)) && (
        <div className="zv-empty">Zayavka topilmadi</div>
      )}
      {!loading && loadState === 'error' && (
        <p className="zv-banner zv-banner--error" role="alert">
          Zayavka ma&apos;lumotlarini yuklab bo&apos;lmadi
        </p>
      )}

      {zayavka && (
        <div className="zv-hero">
          <div className="zv-hero__title">
            <span className="zv-hero__id">#{zayavka.id}</span>
            <h1>{zayavka.general_name || 'Zayavka'}</h1>
            <div className="zv-hero__badges">
              <span
                className="status-badge zv-status"
                style={{ backgroundColor: zayavka.status_color || '#9a9a9a' }}
              >
                {zayavka.status_name || zayavka.status || '-'}
                {statusProgress ? ` ${statusProgress}` : ''}
              </span>
              {zayavka.type && <span className="zv-chip">{zayavka.type}</span>}
              <span className="zv-muted">Yaratilgan: {formatDateTime(zayavka.created_at)}</span>
            </div>
          </div>
          {!editing && (
            <div className="zv-hero__actions">
              <Link to={`/zayavka/${id}/hujjatlar`} className="secondary-button">
                📎 Hujjatlar <span className="zv-count">{totalDocuments}</span>
              </Link>
              {canEdit && (
                <button type="button" className="primary-button" onClick={startEdit}>
                  ✎ Tahrirlash
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {zayavka && !canEdit && !editing && (
        <p className="zv-banner zv-banner--info">
          Yuk mashinaga ortilgan — zayavkani endi tahrirlab bo&apos;lmaydi.
        </p>
      )}
      {editError && <p className="zv-banner zv-banner--error">{editError}</p>}

      {zayavka && editing && form && (
        <form className="zayavka-form zv-edit" onSubmit={handleSave}>
          <div className="zv-card">
            <div className="zv-card__head">
              <h2>Asosiy ma&apos;lumotlar</h2>
            </div>
            <div className="zv-grid-3">
              <label>
                <span>
                  Umumiy nomi<em className="zv-required">*</em>
                </span>
                <input
                  value={form.general_name}
                  onChange={(e) => setForm((c) => ({ ...c, general_name: e.target.value }))}
                  required
                />
              </label>
              <label>
                <span>
                  Turi<em className="zv-required">*</em>
                </span>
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
                <span>
                  Yuk tayyor sana<em className="zv-required">*</em>
                </span>
                <input
                  type="date"
                  value={form.cargo_ready_at}
                  onChange={(e) => setForm((c) => ({ ...c, cargo_ready_at: e.target.value }))}
                  required
                />
              </label>
              <label>
                <span>
                  Yetkazib beruvchi<em className="zv-required">*</em>
                </span>
                <input
                  list="zayavka-edit-suppliers"
                  value={form.supplier_name}
                  onChange={(e) => setForm((c) => ({ ...c, supplier_name: e.target.value }))}
                  autoComplete="off"
                  required
                />
                <datalist id="zayavka-edit-suppliers">
                  {suppliers.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                <span>
                  Qabul qiluvchi<em className="zv-required">*</em>
                </span>
                <input
                  list="zayavka-edit-receivers"
                  value={form.receiver_name}
                  onChange={(e) => setForm((c) => ({ ...c, receiver_name: e.target.value }))}
                  autoComplete="off"
                  required
                />
                <datalist id="zayavka-edit-receivers">
                  {receivers.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                <span>
                  Ortilish regioni<em className="zv-required">*</em>
                </span>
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
            </div>
          </div>

          <div className="zv-card">
            <div className="zv-card__head">
              <h2>
                Yuklar <span className="zv-count">{cargoRows.length}</span>
              </h2>
            </div>
            <CargoItemsEditor
              rows={cargoRows}
              units={units}
              showErrors
              onChange={(index, field, value) => updateCargoRow(index, { [field]: value })}
              onAdd={() =>
                setCargoRows((prev) => [...prev, emptyCargoItem(defaultMeasurementUnitId(units))])
              }
              onRemove={(index) =>
                setCargoRows((prev) =>
                  prev.length === 1
                    ? [emptyCargoItem(defaultMeasurementUnitId(units))]
                    : prev.filter((_, i) => i !== index),
                )
              }
            />
          </div>

          <div className="zv-actionbar">
            <span className="zv-muted">O&apos;zgarishlar saqlanmagan</span>
            <div className="zv-actionbar__buttons">
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setEditing(false)
                  setEditError('')
                }}
                disabled={saving}
              >
                Bekor qilish
              </button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </form>
      )}

      {!loading && zayavka && !editing && (
        <div className="zv-detail">
          <div className="zv-kpis">
            <div className="zv-kpi">
              <span>Soni</span>
              <strong>{zayavka.quantity ?? 0}</strong>
            </div>
            <div className="zv-kpi">
              <span>Og&apos;irlik</span>
              <strong>
                {Number(zayavka.weight || 0).toLocaleString('uz-UZ')} <small>kg</small>
              </strong>
            </div>
            <div className="zv-kpi">
              <span>Hajm</span>
              <strong>
                {Number(zayavka.volume_m3 || 0).toFixed(2)} <small>m³</small>
              </strong>
            </div>
            <div className="zv-kpi">
              <span>Yuk pozitsiyalari</span>
              <strong>{cargoItems.length}</strong>
            </div>
          </div>

          <div className="zv-info-cards">
            <div className="zv-card">
              <span className="zv-field-group__label">Tomonlar</span>
              <div className="zv-route">
                <div>
                  <small>Yetkazib beruvchi</small>
                  <strong>{zayavka.supplier_name || '-'}</strong>
                </div>
                <span className="zv-route__arrow" aria-hidden="true">
                  →
                </span>
                <div>
                  <small>Qabul qiluvchi</small>
                  <strong>{zayavka.receiver_name || '-'}</strong>
                </div>
              </div>
              <dl className="zv-summary">
                <div>
                  <dt>Ortilish regioni</dt>
                  <dd>{zayavka.region_name || '-'}</dd>
                </div>
              </dl>
            </div>
            <div className="zv-card">
              <span className="zv-field-group__label">Sanalar</span>
              <dl className="zv-summary">
                <div>
                  <dt>Yuk tayyor bo&apos;lish</dt>
                  <dd>{zayavka.cargo_ready_at ? formatDate(zayavka.cargo_ready_at) : '-'}</dd>
                </div>
                <div>
                  <dt>Ortish boshlangan</dt>
                  <dd>{zayavka.loading_started_at || '-'}</dd>
                </div>
                <div>
                  <dt>To&apos;liq ortilgan</dt>
                  <dd>{zayavka.loading_completed_at || '-'}</dd>
                </div>
              </dl>
            </div>
            <div className="zv-card">
              <span className="zv-field-group__label">Yuklar holati</span>
              {cargoItems.length === 0 ? (
                <p className="zv-muted">Yuk yo&apos;q</p>
              ) : (
                <>
                  <div className="zv-progress" role="img" aria-label="Yuklar holati">
                    {locationStats.segments.map((segment) => (
                      <span
                        key={segment.key}
                        className={`zv-progress__seg zv-loc--${segment.key}`}
                        style={{ width: `${segment.pct}%` }}
                        title={`${getCargoLocationLabel(segment.key)}: ${segment.count}`}
                      />
                    ))}
                  </div>
                  <ul className="zv-legend">
                    {locationStats.segments.map((segment) => (
                      <li key={segment.key}>
                        <span className={`zv-legend__dot zv-loc--${segment.key}`} />
                        {getCargoLocationLabel(segment.key)}
                        <strong>{segment.count}</strong>
                      </li>
                    ))}
                    {locationStats.issues > 0 && (
                      <li className="zv-legend__issue">
                        <span className="zv-legend__dot zv-loc--issue" />
                        Muammoli
                        <strong>{locationStats.issues}</strong>
                      </li>
                    )}
                  </ul>
                </>
              )}
            </div>
          </div>

          <div className="zv-card">
            <div className="zv-card__head">
              <h2>
                Ortiladigan yuklar <span className="zv-count">{cargoItems.length}</span>
              </h2>
              {cargoItems.length > 0 && (
                <input
                  type="search"
                  className="zv-search"
                  placeholder="Qidirish: nomi, model, batch, mashina..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              )}
            </div>
            {cargoItems.length === 0 && <div className="zv-empty">Yuk ma&apos;lumotlari yo&apos;q</div>}
            {cargoItems.length > 0 && filteredCargo.length === 0 && (
              <div className="zv-empty">Qidiruv bo&apos;yicha yuk topilmadi</div>
            )}
            {filteredCargo.length > 0 && (
              <div className="table-wrap">
                <table className="data-table zv-view-table">
                  <thead>
                    <tr>
                      <th>Yuk</th>
                      <th className="zv-cargo-table__num">Soni</th>
                      <th className="zv-cargo-table__num">Og&apos;irlik · Hajm</th>
                      <th>Batch</th>
                      <th>Holat</th>
                      <th>Tashqi ombor</th>
                      <th>Ichki ombor</th>
                      <th>Mashina</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCargo.map((item) => (
                      <tr key={item.id} className={item.has_open_exception ? 'is-issue' : undefined}>
                        <td>
                          <div className="zv-cell-stack">
                            <Link to={`/zayavka/${id}/cargo/${item.id}`} className="zv-link">
                              {item.name}
                            </Link>
                            {item.model && <small>{item.model}</small>}
                            {item.has_open_exception && (
                              <span className="zayavka-issue-label">
                                {formatExceptionCodes(item.open_exception_codes) || 'Muammo'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="zv-cargo-table__num">
                          {item.quantity} <small className="zv-muted">{item.measurement_unit || ''}</small>
                        </td>
                        <td className="zv-cargo-table__num">
                          <div className="zv-cell-stack zv-cell-stack--end">
                            <span>{item.weight ?? 0} kg</span>
                            <small>{item.volume_m3 ?? 0} m³</small>
                          </div>
                        </td>
                        <td>{item.batch || '-'}</td>
                        <td>
                          <span className={`zv-loc-badge zv-loc--${item.location_status || 'pending'}`}>
                            {getCargoLocationLabel(item.location_status)}
                          </span>
                        </td>
                        <td>
                          <WarehouseQty
                            name={item.tashqi_warehouse_name}
                            required={item.tashqi_required_quantity ?? item.quantity}
                            actual={item.tashqi_actual_quantity ?? 0}
                          />
                        </td>
                        <td>
                          <WarehouseQty
                            name={item.ichki_warehouse_name}
                            required={item.ichki_required_quantity ?? 0}
                            actual={item.ichki_actual_quantity ?? 0}
                          />
                        </td>
                        <td>
                          {item.loaded_tracking_id ? (
                            <div className="zv-cell-stack">
                              <Link to={`/tracking/${item.loaded_tracking_id}`} className="chiqim-plate">
                                {item.car_number || `#${item.loaded_tracking_id}`}
                              </Link>
                              {item.loading_date && <small>{item.loading_date}</small>}
                            </div>
                          ) : (
                            <span className="zv-muted">—</span>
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

const LOCATION_ORDER = ['pending', 'ortilgan', 'tashqi_omborda', 'yolda_ichki', 'ichki_omborda']

function WarehouseQty({ name, required, actual }) {
  const req = Number(required) || 0
  const act = Number(actual) || 0
  if (!name && req === 0 && act === 0) return <span className="zv-muted">—</span>
  const pct = req > 0 ? Math.min((act / req) * 100, 100) : 0
  return (
    <div className="zv-wh">
      <span>{name || '-'}</span>
      <div className="zv-wh__bar">
        <span style={{ width: `${pct}%` }} className={pct >= 100 ? 'is-full' : undefined} />
      </div>
      <small>
        {act} / {req}
      </small>
    </div>
  )
}

export default ZayavkaDetailPage
