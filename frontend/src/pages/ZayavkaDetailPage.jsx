import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  deleteZayavkaDocument,
  fetchMeasurementUnits,
  fetchReceivers,
  fetchRegions,
  fetchSuppliers,
  fetchYurTypes,
  fetchZayavka,
  updateZayavka,
  updateZayavkaCargoNames,
  uploadZayavkaDocuments,
} from '../services/api'
import CargoItemsEditor from '../components/CargoItemsEditor'
import ConfirmDialog from '../components/ConfirmDialog'
import UploadedFilesCard from '../components/UploadedFilesCard'
import useSignedUploadUrls from '../hooks/useSignedUploadUrls'
import Money2 from '../components/Money2'
import { useAuth } from '../contexts/AuthContext'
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
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  Card,
  DescList,
  Dropdown,
  EmptyState,
  Field,
  Fields,
  Page,
  PageHeader,
  Plate,
  Progress,
  SearchInput,
  Skeleton,
  StatusPill,
} from '../ui'

function ZayavkaDetailPage() {
  const { id } = useParams()
  const { showSuccess } = useToast()
  const { canEditZayavkaNamesAfterLoading } = useAuth()
  const [search, setSearch] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)
  const [editing, setEditing] = useState(false)
  const [renameMode, setRenameMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')
  const [units, setUnits] = useState([])
  const [yurTypes, setYurTypes] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [receivers, setReceivers] = useState([])
  const [regions, setRegions] = useState([])
  const [form, setForm] = useState(null)
  const [cargoRows, setCargoRows] = useState([])
  const [uploadingDocs, setUploadingDocs] = useState(false)
  const [deletingDoc, setDeletingDoc] = useState('')
  const [docDeleteTarget, setDocDeleteTarget] = useState(null)

  const zayavka = data?.zayavka
  const cargoItems = useMemo(() => data?.cargo_items || [], [data?.cargo_items])
  const canEdit = Number(zayavka?.shipped_cargo_quantity || 0) === 0

  const tenderDocs = useMemo(() => data?.files?.tender_docs || [], [data?.files])
  const signedUrls = useSignedUploadUrls(tenderDocs)

  async function handleTenderUpload(selected) {
    setUploadingDocs(true)
    try {
      await uploadZayavkaDocuments(id, 'tender_docs', selected)
      await reload()
    } catch {
      // toast interceptor xatoni ko'rsatadi
    } finally {
      setUploadingDocs(false)
    }
  }

  async function handleTenderDelete() {
    if (!docDeleteTarget?.path) return
    setDeletingDoc(docDeleteTarget.path)
    try {
      await deleteZayavkaDocument(id, docDeleteTarget.path)
      await reload()
      setDocDeleteTarget(null)
    } catch {
      // toast
    } finally {
      setDeletingDoc('')
    }
  }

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
      setRenameMode(false)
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
        tender_amount_usd: zayavka.tender_amount_usd ? String(zayavka.tender_amount_usd) : '',
        tender_amount_cny: zayavka.tender_amount_cny ? String(zayavka.tender_amount_cny) : '',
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

  // Yuk ortilgandan keyin: faqat nom/model/izoh tahrirlash (alohida ruxsat bilan).
  async function startRenameEdit() {
    setEditError('')
    try {
      const unitsData = await fetchMeasurementUnits()
      setUnits(unitsData)
      const defaultUnit = defaultMeasurementUnitId(unitsData)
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
      setRenameMode(true)
      setEditing(true)
    } catch (err) {
      setEditError(err.message || 'Tahrirlash uchun maʼlumot yuklanmadi')
    }
  }

  async function handleSaveRename(event) {
    event.preventDefault()
    setSaving(true)
    setEditError('')
    try {
      const hasEmptyName = cargoRows.some((row) => !row.name.trim())
      if (hasEmptyName) {
        setEditError('Barcha qatorlarda yuk nomi to\'ldirilgan bo\'lishi kerak')
        return
      }
      const newRows = cargoRows.filter((row) => !row.id && isFilledCargoRow(row))
      const cargo_items = [
        ...cargoRows
          .filter((row) => row.id)
          .map((row) => ({
            id: Number(row.id),
            name: row.name.trim(),
            model: row.model.trim(),
            quantity: Number(row.quantity) || 0,
            weight: Number(row.weight || 0),
            volume_m3: Number(row.volume_m3 || 0),
            measurement_unit_id: Number(row.measurement_unit_id) || 0,
            batch: row.batch.trim(),
          })),
        ...newRows.map((row) => ({
          name: row.name.trim(),
          model: row.model.trim(),
          quantity: Number(row.quantity),
          weight: Number(row.weight || 0),
          volume_m3: Number(row.volume_m3 || 0),
          measurement_unit_id: Number(row.measurement_unit_id),
          batch: row.batch.trim(),
        })),
      ]
      if (cargo_items.length === 0) {
        setEditError('Kamida bitta yuk qatori kerak')
        return
      }
      await updateZayavkaCargoNames(id, { cargo_items })
      await reload()
      setEditing(false)
      setRenameMode(false)
      showSuccess('Yuk nomlari saqlandi')
    } catch (err) {
      setEditError(err.response?.data?.error || err.message || 'Saqlashda xatolik')
    } finally {
      setSaving(false)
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
        tender_amount_usd: Number(form.tender_amount_usd) || 0,
        tender_amount_cny: Number(form.tender_amount_cny) || 0,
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

  const back = { to: '/zayavka/royhat', label: "Zayavkalar ro'yxati" }

  if (loading) {
    return (
      <Page>
        <PageHeader title="Zayavka" back={back} />
        <Skeleton rows={5} />
      </Page>
    )
  }

  if (!zayavka) {
    return (
      <Page>
        <PageHeader title="Zayavka" back={back} />
        {loadState === 'error' ? (
          <Banner tone="danger" role="alert">
            Zayavka ma&apos;lumotlarini yuklab bo&apos;lmadi
          </Banner>
        ) : (
          <EmptyState>Zayavka topilmadi</EmptyState>
        )}
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        back={back}
        title={
          <>
            {zayavka.general_name || 'Zayavka'} <span className="ui-muted">#{zayavka.id}</span>
          </>
        }
        badges={
          <>
            <StatusPill color={zayavka.status_color}>
              {zayavka.status_name || zayavka.status || '—'}
              {statusProgress ? ` ${statusProgress}` : ''}
            </StatusPill>
            {zayavka.type && <span className="ui-chip">{zayavka.type}</span>}
          </>
        }
        subtitle={`Yaratilgan: ${formatDateTime(zayavka.created_at)}`}
        actions={
          !editing && (
            <>
              <ButtonLink to={`/gps/test?zayavka=${zayavka.id}`} title="Zayavkadagi GPS qurilma yo'li xaritada">
                📍 GPS
              </ButtonLink>
              {canEdit && (
                <Button variant="primary" onClick={startEdit}>
                  ✎ Tahrirlash
                </Button>
              )}
              {!canEdit && canEditZayavkaNamesAfterLoading && (
                <Button variant="primary" onClick={startRenameEdit}>
                  ✎ Nomlarni tahrirlash
                </Button>
              )}
            </>
          )
        }
      />

      {!canEdit && !editing && (
        <Banner tone="info">
          {canEditZayavkaNamesAfterLoading
            ? "Yuk mashinaga ortilgan — faqat yuk nomi, modeli va izohini tahrirlash mumkin."
            : "Yuk mashinaga ortilgan — zayavkani endi tahrirlab bo'lmaydi."}
        </Banner>
      )}
      {editError && <Banner tone="danger">{editError}</Banner>}

      {editing && (renameMode || form) && (
        <form className="ui-stack" onSubmit={renameMode ? handleSaveRename : handleSave}>
          {renameMode && (
            <Banner tone="info">
              Yuk ortilgan — faqat <strong>nomi</strong>, <strong>modeli</strong> va <strong>izohi</strong> o&apos;zgartiriladi.
              Soni, og&apos;irlik, hajm va birlik qulflangan. Yangi qator qo&apos;shish mumkin, o&apos;zgarishlar
              ortilgan miqdorga ta&apos;sir qilmaydi.
            </Banner>
          )}
          {!renameMode && (
          <Card title="Asosiy ma'lumotlar" icon="📝">
            <Fields>
              <Field label="Tender ID, yuk nomi" required>
                <input
                  className="ui-input"
                  value={form.general_name}
                  onChange={(e) => setForm((c) => ({ ...c, general_name: e.target.value }))}
                  required
                />
              </Field>
              <Field label="Yuk turi" required group>
                <Dropdown
                  ariaLabel="Turi"
                  items={yurTypes.map((item) => ({ id: item.name, name: item.name }))}
                  value={form.type}
                  onChange={(value) => setForm((c) => ({ ...c, type: value }))}
                />
              </Field>
              <Field label="Yuk jo'natuvchi" required>
                <input
                  className="ui-input"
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
              </Field>
              <Field label="Buyurtmachi mijoz" required>
                <input
                  className="ui-input"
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
              </Field>
              <Field label="Yuk yuklanish manzili" required group>
                <Dropdown
                  ariaLabel="Yuk yuklanish manzili"
                  items={regions}
                  value={form.region_id}
                  onChange={(value) => setForm((c) => ({ ...c, region_id: value }))}
                />
              </Field>
              <Field label="Yuk tayyor sana" required>
                <input
                  type="date"
                  className="ui-input"
                  value={form.cargo_ready_at}
                  onChange={(e) => setForm((c) => ({ ...c, cargo_ready_at: e.target.value }))}
                  required
                />
              </Field>
              <Field label="Tender summa (USD)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="ui-input"
                  value={form.tender_amount_usd}
                  onChange={(e) => setForm((c) => ({ ...c, tender_amount_usd: e.target.value }))}
                  placeholder="0"
                />
              </Field>
              <Field label="Tender summa (CNY)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="ui-input"
                  value={form.tender_amount_cny}
                  onChange={(e) => setForm((c) => ({ ...c, tender_amount_cny: e.target.value }))}
                  placeholder="0"
                />
              </Field>
            </Fields>
          </Card>
          )}

          <Card title={renameMode ? "Yuklar (nom tahrirlash)" : "Yuklar"} icon="📦" count={cargoRows.length}>
            <CargoItemsEditor
              rows={cargoRows}
              units={units}
              showErrors
              lockExisting={renameMode}
              onChange={(index, field, value) => updateCargoRow(index, { [field]: value })}
              onAdd={() => setCargoRows((prev) => [...prev, emptyCargoItem(defaultMeasurementUnitId(units))])}
              onRemove={(index) =>
                setCargoRows((prev) =>
                  prev.length === 1 ? [emptyCargoItem(defaultMeasurementUnitId(units))] : prev.filter((_, i) => i !== index),
                )
              }
            />
          </Card>

          <div className="ui-actionbar">
            <span className="ui-muted">O&apos;zgarishlar hali saqlanmagan</span>
            <div className="ui-row">
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(false)
                  setRenameMode(false)
                  setEditError('')
                }}
                disabled={saving}
              >
                Bekor qilish
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </Button>
            </div>
          </div>
        </form>
      )}

      {!editing && (
        <>
          <div className="ui-cols-3">
            <Card>
              <span className="ui-section-label">Tomonlar</span>
              <DescList
                items={[
                  { label: "Yuk jo'natuvchi", value: zayavka.supplier_name || '—' },
                  { label: 'Buyurtmachi mijoz', value: zayavka.receiver_name || '—' },
                  { label: 'Yuk yuklanish manzili', value: zayavka.region_name || '—' },
                  {
                    label: 'Tender summa',
                    value: <Money2 usd={zayavka.tender_amount_usd} cny={zayavka.tender_amount_cny} />,
                  },
                ]}
              />
            </Card>
            <Card>
              <span className="ui-section-label">Hajm va sanalar</span>
              <DescList
                items={[
                  {
                    label: 'Soni · og‘irlik · hajm',
                    value: `${zayavka.quantity ?? 0} · ${Number(zayavka.weight || 0).toLocaleString('uz-UZ')} kg · ${Number(zayavka.volume_m3 || 0).toFixed(2)} m³`,
                  },
                  { label: 'Yuk tayyor', value: zayavka.cargo_ready_at ? formatDate(zayavka.cargo_ready_at) : '—' },
                  {
                    label: 'Ortish',
                    value: `${zayavka.loading_started_at || '—'} → ${zayavka.loading_completed_at || '—'}`,
                  },
                ]}
              />
            </Card>
            <Card>
              <span className="ui-section-label">
                Yuklar holati · {cargoItems.length} ta
              </span>
              {cargoItems.length === 0 ? (
                <p className="ui-muted">Yuk yo&apos;q</p>
              ) : (
                <>
                  <div className="ui-segbar" role="img" aria-label="Yuklar holati">
                    {locationStats.segments.map((segment) => (
                      <span
                        key={segment.key}
                        style={{ width: `${segment.pct}%`, background: LOCATION_COLORS[segment.key] }}
                        title={`${getCargoLocationLabel(segment.key)}: ${segment.count}`}
                      />
                    ))}
                  </div>
                  <div className="ui-row">
                    {locationStats.segments.map((segment) => (
                      <span key={segment.key} className="ui-legend">
                        <i style={{ background: LOCATION_COLORS[segment.key] }} />
                        {getCargoLocationLabel(segment.key)} <strong>{segment.count}</strong>
                      </span>
                    ))}
                    {locationStats.issues > 0 && <Badge tone="danger">Muammoli {locationStats.issues}</Badge>}
                  </div>
                </>
              )}
            </Card>
          </div>

          <Card
            title="Ortiladigan yuklar"
            icon="📦"
            count={cargoItems.length}
            actions={
              cargoItems.length > 0 && (
                <SearchInput
                  placeholder="Nomi, model, batch, mashina..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  data-no-expand
                />
              )
            }
          >
            {cargoItems.length === 0 && <EmptyState>Yuk ma&apos;lumotlari yo&apos;q</EmptyState>}
            {cargoItems.length > 0 && filteredCargo.length === 0 && <EmptyState>Qidiruv bo&apos;yicha topilmadi</EmptyState>}
            {filteredCargo.length > 0 && (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Yuk</th>
                      <th className="ui-num">Soni</th>
                      <th className="ui-num">Og&apos;irlik · hajm</th>
                      <th>Izoh</th>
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
                          <div className="ui-cell">
                            <Link to={`/zayavka/${id}/cargo/${item.id}`} className="ui-link ui-link--plain">
                              {item.name}
                            </Link>
                            {item.model && <small>{item.model}</small>}
                            {item.has_open_exception && (
                              <Badge tone="danger">{formatExceptionCodes(item.open_exception_codes) || 'Muammo'}</Badge>
                            )}
                          </div>
                        </td>
                        <td className="ui-num">
                          {item.quantity}/{Number(item.shipped_quantity) || 0}{' '}
                          <span className="ui-muted">{item.measurement_unit || ''}</span>
                        </td>
                        <td className="ui-num">
                          <div className="ui-cell ui-cell--end">
                            <span>{item.weight ?? 0} kg</span>
                            <small>{item.volume_m3 ?? 0} m³</small>
                          </div>
                        </td>
                        <td>{item.batch || '—'}</td>
                        <td>
                          <span className="ui-badge" style={{ '--tone': LOCATION_COLORS[item.location_status || 'pending'] }}>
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
                            <div className="ui-cell">
                              <Plate to={`/tracking/${item.loaded_tracking_id}`}>
                                {item.car_number || `#${item.loaded_tracking_id}`}
                              </Plate>
                              {item.loading_date && <small>{item.loading_date}</small>}
                            </div>
                          ) : (
                            <span className="ui-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <UploadedFilesCard
        title="Tender hujjatlari"
        icon="📄"
        accept=""
        paths={tenderDocs}
        signedUrls={signedUrls}
        uploading={uploadingDocs}
        deletingPath={deletingDoc}
        emptyText="Tender hujjati yuklanmagan"
        onUpload={(selected) => void handleTenderUpload(selected)}
        onDelete={(path) => setDocDeleteTarget({ path, name: path.split('/').pop() })}
      />

      <ConfirmDialog
        open={Boolean(docDeleteTarget)}
        title="Faylni o'chirish"
        description={docDeleteTarget ? `"${docDeleteTarget.name}" faylini o'chirishni tasdiqlaysizmi?` : ''}
        confirmLabel="O'chirish"
        danger
        loading={Boolean(deletingDoc)}
        onConfirm={() => void handleTenderDelete()}
        onCancel={() => {
          if (!deletingDoc) setDocDeleteTarget(null)
        }}
      />
    </Page>
  )
}

const LOCATION_ORDER = ['pending', 'ortilgan', 'tashqi_omborda', 'yolda_ichki', 'ichki_omborda']

const LOCATION_COLORS = {
  pending: '#7a7a7a',
  ortilgan: '#5a96e6',
  tashqi_omborda: '#f0b429',
  yolda_ichki: '#a77bf0',
  ichki_omborda: '#2fb35a',
}

function WarehouseQty({ name, required, actual }) {
  const req = Number(required) || 0
  const act = Number(actual) || 0
  if (!name && req === 0 && act === 0) return <span className="ui-muted">—</span>
  const pct = req > 0 ? Math.min((act / req) * 100, 100) : 0
  return (
    <div className="ui-stack ui-stack--tight ui-col-trip">
      <span className="ui-text-sm">{name || '—'}</span>
      <Progress value={pct} tone={pct >= 100 ? 'success' : 'warn'} />
      <small className="ui-muted">
        {act} / {req}
      </small>
    </div>
  )
}

export default ZayavkaDetailPage
