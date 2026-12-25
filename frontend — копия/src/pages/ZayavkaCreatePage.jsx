import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createReceiver,
  createRegion,
  createSupplier,
  createZayavka,
  fetchChinaTruckSettings,
  fetchMeasurementUnits,
  fetchReceivers,
  fetchRegions,
  fetchSuppliers,
  fetchYurTypes,
} from '../services/api'
import {
  defaultMeasurementUnitId,
  emptyCargoItem,
  isFilledCargoRow,
  isInvalidCargoRow,
} from '../utils/labels'
import { downloadCargoTemplate, parseCargoExcel } from '../utils/zayavkaExcel'
import ConfirmDialog from '../components/ConfirmDialog'
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import LoadSummaryStrip from '../components/LoadSummaryStrip'
import CargoItemsEditor from '../components/CargoItemsEditor'

const initialForm = {
  general_name: '',
  type: '',
  supplier_name: '',
  receiver_name: '',
  region_name: '',
  cargo_ready_at: '',
  quantity: '',
  weight: '',
  volume_m3: '',
}

function ZayavkaCreatePage() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [units, setUnits] = useState([])
  const [yurTypes, setYurTypes] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [receivers, setReceivers] = useState([])
  const [regions, setRegions] = useState([])
  const [truckSettings, setTruckSettings] = useState({ max_weight_kg: 25000, max_volume_m3: 120 })
  const [unitsLoading, setUnitsLoading] = useState(true)
  const [excelError, setExcelError] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [cargoItems, setCargoItems] = useState([emptyCargoItem()])
  const [validationDialog, setValidationDialog] = useState({
    open: false,
    title: '',
    description: '',
  })
  const excelInputRef = useRef(null)

  const showValidationDialog = (description) => {
    setValidationDialog({
      open: true,
      title: 'Maʼlumotlarni tekshiring',
      description,
    })
  }

  useEffect(() => {
    let active = true
    async function loadLookups() {
      try {
        const [unitsData, yurTypesData, suppliersData, receiversData, regionsData, truckData] =
          await Promise.all([
            fetchMeasurementUnits(),
            fetchYurTypes(),
            fetchSuppliers(),
            fetchReceivers(),
            fetchRegions(),
            fetchChinaTruckSettings(),
          ])
        if (active) {
          setUnits(unitsData)
          setYurTypes(yurTypesData)
          setSuppliers(suppliersData)
          setReceivers(receiversData)
          setRegions(regionsData)
          setTruckSettings(truckData)
          const donaUnitId = defaultMeasurementUnitId(unitsData)
          setForm((current) => ({
            ...current,
            type: current.type || yurTypesData[0]?.name || '',
          }))
          if (donaUnitId) {
            setCargoItems((current) =>
              current.map((item) =>
                item.measurement_unit_id === ''
                  ? { ...item, measurement_unit_id: donaUnitId }
                  : item,
              ),
            )
          }
        }
      } catch {
        if (active) {
          setUnits([])
          setYurTypes([])
          setSuppliers([])
          setReceivers([])
          setRegions([])
        }
      } finally {
        if (active) setUnitsLoading(false)
      }
    }
    loadLookups()
    return () => {
      active = false
    }
  }, [])

  const cargoTotals = useMemo(() => {
    return cargoItems.reduce(
      (acc, item) => {
        if (!item.name.trim()) return acc
        const quantity = Number(item.quantity)
        const weight = Number(item.weight)
        const volume = Number(item.volume_m3)
        if (Number.isFinite(quantity) && quantity > 0) acc.quantity += quantity
        if (Number.isFinite(weight) && weight >= 0) acc.weight += weight
        if (Number.isFinite(volume) && volume >= 0) acc.volume += volume
        return acc
      },
      { quantity: 0, weight: 0, volume: 0 },
    )
  }, [cargoItems])

  useEffect(() => {
    setForm((current) => ({
      ...current,
      quantity: cargoTotals.quantity > 0 ? String(cargoTotals.quantity) : '',
      weight: cargoTotals.quantity > 0 ? String(cargoTotals.weight) : '',
      volume_m3: cargoTotals.quantity > 0 ? String(cargoTotals.volume) : '',
    }))
  }, [cargoTotals])

  const defaultUnitId = useMemo(() => defaultMeasurementUnitId(units), [units])

  const weightOver = cargoTotals.weight > truckSettings.max_weight_kg + 1e-6
  const volumeOver = cargoTotals.volume > truckSettings.max_volume_m3 + 1e-6

  const basicsFilled = Boolean(
    form.type.trim() &&
      form.general_name.trim() &&
      form.supplier_name.trim() &&
      form.receiver_name.trim() &&
      form.region_name.trim() &&
      form.cargo_ready_at,
  )
  const filledRowCount = cargoItems.filter(isFilledCargoRow).length
  const cargoFilled = filledRowCount > 0 && !cargoItems.some(isInvalidCargoRow)
  const isNewName = (list, value) => {
    const trimmed = value.trim().toLowerCase()
    return Boolean(trimmed) && !list.some((item) => item.name.trim().toLowerCase() === trimmed)
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    if (name === 'quantity' || name === 'weight' || name === 'volume_m3') return
    setForm((current) => ({ ...current, [name]: value }))
  }

  const ensureSupplierExists = async (name) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const existing = suppliers.find(
      (item) => item.name.trim().toLowerCase() === trimmed.toLowerCase(),
    )
    if (existing) return
    const created = await createSupplier({ name: trimmed })
    setSuppliers((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)))
  }

  const ensureReceiverExists = async (name) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const existing = receivers.find(
      (item) => item.name.trim().toLowerCase() === trimmed.toLowerCase(),
    )
    if (existing) return
    const created = await createReceiver({ name: trimmed })
    setReceivers((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)))
  }

  const ensureRegionExists = async (name) => {
    const trimmed = name.trim()
    if (!trimmed) return null
    const existing = regions.find(
      (item) => item.name.trim().toLowerCase() === trimmed.toLowerCase(),
    )
    if (existing) return existing
    const created = await createRegion({ name: trimmed })
    setRegions((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)))
    return created
  }

  const handleSupplierEnter = async (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    try {
      await ensureSupplierExists(form.supplier_name)
    } catch {
      // toast
    }
  }

  const handleReceiverEnter = async (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    try {
      await ensureReceiverExists(form.receiver_name)
    } catch {
      // toast
    }
  }

  const handleRegionEnter = async (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    try {
      await ensureRegionExists(form.region_name)
    } catch {
      // toast
    }
  }

  const handleCargoChange = (index, field, value) => {
    setCargoItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    )
  }

  const addCargoRow = () =>
    setCargoItems((current) => [...current, emptyCargoItem(defaultUnitId)])

  const removeCargoRow = (index) => {
    setCargoItems((current) => {
      if (current.length === 1) return [emptyCargoItem(defaultUnitId)]
      return current.filter((_, itemIndex) => itemIndex !== index)
    })
  }

  const handleExcelUpload = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    void importExcelFile(file)
  }

  const handleExcelDrop = (event) => {
    event.preventDefault()
    setDragOver(false)
    void importExcelFile(event.dataTransfer.files?.[0])
  }

  const importExcelFile = async (file) => {
    if (!file) return
    if (!/\.xlsx?$/i.test(file.name)) {
      setExcelError('Faqat .xlsx yoki .xls fayl yuklang')
      return
    }
    setExcelError('')
    try {
      if (units.length === 0) {
        setExcelError("Avval O'lchov birliklarini kiriting")
        return
      }
      const items = await parseCargoExcel(file, units)
      setCargoItems((current) => {
        const hasTypedRows = current.some(isFilledCargoRow)
        return hasTypedRows ? [...current, ...items] : items
      })
    } catch (error) {
      setExcelError(error.message || "Excel faylni o'qib bo'lmadi")
    }
  }

  const resetForm = () => {
    setForm({ ...initialForm, type: yurTypes[0]?.name || '' })
    setCargoItems([emptyCargoItem(defaultUnitId)])
    setExcelError('')
    setShowErrors(false)
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    setShowErrors(true)
    if (!form.type.trim()) return showValidationDialog('Zayavka turi tanlanmagan.')
    if (!form.general_name.trim()) return showValidationDialog('Umumiy nomi kiritilmagan.')
    if (!form.supplier_name.trim()) return showValidationDialog('Yetkazib beruvchi kiritilmagan.')
    if (!form.receiver_name.trim()) return showValidationDialog('Qabul qiluvchi kiritilmagan.')
    if (!form.region_name.trim()) return showValidationDialog('Ortilish regioni kiritilmagan.')
    if (!form.cargo_ready_at) return showValidationDialog('Yuk tayyor bo‘lish sanasi kiritilmagan.')

    const filledCargoRows = cargoItems.filter(isFilledCargoRow)
    if (filledCargoRows.length === 0) {
      return showValidationDialog('Kamida bitta yuk qatori maʼlumotini kiriting.')
    }

    const invalidCargoIndex = filledCargoRows.findIndex(isInvalidCargoRow)
    if (invalidCargoIndex >= 0) {
      return showValidationDialog(
        `${invalidCargoIndex + 1}-qatorda majburiy maydonlar to‘liq emas.`,
      )
    }
    if (cargoTotals.quantity < 1) {
      return showValidationDialog('Yuk pozitsiyalari umumiy soni 1 yoki undan katta bo‘lishi kerak.')
    }

    setCreating(true)
    try {
      const supplierName = form.supplier_name.trim()
      const receiverName = form.receiver_name.trim()
      const regionName = form.region_name.trim()
      await ensureSupplierExists(supplierName)
      await ensureReceiverExists(receiverName)
      const region = await ensureRegionExists(regionName)
      if (!region?.id) {
        showValidationDialog('Ortilish regionini yaratib bo‘lmadi.')
        return
      }

      const zayavka = await createZayavka({
        general_name: form.general_name.trim(),
        type: form.type,
        supplier_name: supplierName,
        receiver_name: receiverName,
        region_id: Number(region.id),
        cargo_ready_at: form.cargo_ready_at,
        quantity: Math.round(cargoTotals.quantity) || Number(form.quantity),
        weight: cargoTotals.weight,
        volume_m3: cargoTotals.volume,
        volume_length: 0,
        volume_width: 0,
        volume_height: 0,
        vehicle_documents: [],
        cargo_items: cargoItems
          .filter((item) => item.name.trim())
          .map((item) => ({
            name: item.name.trim(),
            model: item.model.trim(),
            quantity: Number(item.quantity),
            weight: Number(item.weight),
            volume_m3: Number(item.volume_m3),
            measurement_unit_id: Number(item.measurement_unit_id),
            batch: item.batch.trim(),
          })),
      })
      resetForm()
      navigate(`/zayavka/${zayavka.id}/hujjatlar`)
    } catch {
      // toast
    } finally {
      setCreating(false)
    }
  }

  const steps = [
    { label: "Asosiy ma'lumotlar", done: basicsFilled },
    { label: 'Yuklar', done: cargoFilled },
    { label: 'Hujjatlar', done: false },
  ]

  return (
    <section className="content-card content-card--fill zayavka-create-page zv-page">
      <div className="zv-hero">
        <div>
          <h1>Zayavka yaratish</h1>
          <p>Yangi yuk tashish zayavkasini to&apos;ldiring — hujjatlar keyingi qadamda yuklanadi</p>
        </div>
        <ol className="zv-steps" aria-label="Qadamlar">
          {steps.map((step, index) => (
            <li key={step.label} className={step.done ? 'is-done' : undefined}>
              <span className="zv-steps__dot">{step.done ? '✓' : index + 1}</span>
              {step.label}
            </li>
          ))}
        </ol>
      </div>

      <form id="zayavka-create-form" className="zayavka-form zv-layout" onSubmit={handleCreate}>
        <div className="zv-main">
          <div className="zv-card">
            <div className="zv-card__head">
              <h2>Asosiy ma&apos;lumotlar</h2>
            </div>

            <div className="zv-field-group">
              <span className="zv-field-group__label">Yuk</span>
              <label>
                <span>
                  Umumiy nomi<em className="zv-required">*</em>
                </span>
                <input
                  name="general_name"
                  value={form.general_name}
                  onChange={handleFormChange}
                  placeholder="Masalan: Qurilish materiallari"
                  required
                />
              </label>
              <div className="zv-field">
                <span>
                  Turi<em className="zv-required">*</em>
                </span>
                <div className="zv-chips" role="radiogroup" aria-label="Zayavka turi">
                  {unitsLoading && yurTypes.length === 0 && (
                    <span className="zv-muted">Yuklanmoqda...</span>
                  )}
                  {yurTypes.map((option) => {
                    const active = form.type === option.name
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`warehouse-picker__btn${active ? ' is-active' : ''}`}
                        onClick={() => setForm((current) => ({ ...current, type: option.name }))}
                      >
                        {option.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="zv-field-group">
              <span className="zv-field-group__label">Tomonlar</span>
              <div className="zv-grid-2">
                <label>
                  <span>
                    Yetkazib beruvchi<em className="zv-required">*</em>
                  </span>
                  <input
                    name="supplier_name"
                    list="suppliers-list"
                    value={form.supplier_name}
                    onChange={handleFormChange}
                    onKeyDown={(event) => void handleSupplierEnter(event)}
                    placeholder="Tanlang yoki yozing"
                    autoComplete="off"
                    required
                  />
                  <datalist id="suppliers-list">
                    {suppliers.map((item) => (
                      <option key={item.id} value={item.name} />
                    ))}
                  </datalist>
                  {isNewName(suppliers, form.supplier_name) && (
                    <small className="zv-hint">＋ Yangi yetkazib beruvchi qo&apos;shiladi</small>
                  )}
                </label>
                <label>
                  <span>
                    Qabul qiluvchi<em className="zv-required">*</em>
                  </span>
                  <input
                    name="receiver_name"
                    list="receivers-list"
                    value={form.receiver_name}
                    onChange={handleFormChange}
                    onKeyDown={(event) => void handleReceiverEnter(event)}
                    placeholder="Tanlang yoki yozing"
                    autoComplete="off"
                    required
                  />
                  <datalist id="receivers-list">
                    {receivers.map((item) => (
                      <option key={item.id} value={item.name} />
                    ))}
                  </datalist>
                  {isNewName(receivers, form.receiver_name) && (
                    <small className="zv-hint">＋ Yangi qabul qiluvchi qo&apos;shiladi</small>
                  )}
                </label>
              </div>
            </div>

            <div className="zv-field-group">
              <span className="zv-field-group__label">Logistika</span>
              <div className="zv-grid-2">
                <label>
                  <span>
                    Ortilish regioni<em className="zv-required">*</em>
                  </span>
                  <input
                    name="region_name"
                    list="regions-list"
                    value={form.region_name}
                    onChange={handleFormChange}
                    onKeyDown={(event) => void handleRegionEnter(event)}
                    placeholder="Tanlang yoki yozing"
                    autoComplete="off"
                    required
                  />
                  <datalist id="regions-list">
                    {regions.map((item) => (
                      <option key={item.id} value={item.name} />
                    ))}
                  </datalist>
                  {isNewName(regions, form.region_name) && (
                    <small className="zv-hint">＋ Yangi region qo&apos;shiladi</small>
                  )}
                </label>
                <label>
                  <span>
                    Yuk tayyor bo&apos;lish sanasi<em className="zv-required">*</em>
                  </span>
                  <input
                    name="cargo_ready_at"
                    type="date"
                    value={form.cargo_ready_at}
                    onChange={handleFormChange}
                    required
                  />
                </label>
              </div>
            </div>
          </div>

          <div
            className={`zv-card${dragOver ? ' is-dragover' : ''}`}
            onDragOver={(event) => {
              event.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleExcelDrop}
          >
            <div className="zv-card__head">
              <h2>
                Yuklar <span className="zv-count">{filledRowCount}</span>
              </h2>
              <div className="zv-card__actions">
                <button type="button" className="secondary-button" onClick={() => excelInputRef.current?.click()}>
                  ⬆ Import XLSX
                </button>
                <button type="button" className="ghost-button" onClick={() => void downloadCargoTemplate(units)}>
                  Shablon
                </button>
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelUpload}
                  hidden
                />
              </div>
            </div>
            <p className="zv-muted zv-card__sub">
              Excel faylni shu yerga tashlashingiz mumkin. Oxirgi qatorda Enter — yangi qator.
            </p>
            {excelError && <p className="zv-banner zv-banner--error">{excelError}</p>}
            <CargoItemsEditor
              rows={cargoItems}
              units={units}
              unitsLoading={unitsLoading}
              showErrors={showErrors}
              onChange={handleCargoChange}
              onAdd={addCargoRow}
              onRemove={removeCargoRow}
            />
          </div>
        </div>

        <aside className="zv-side">
          <div className="zv-card zv-card--accent">
            <div className="zv-card__head">
              <h2>Xulosa</h2>
            </div>
            <LoadSummaryStrip
              quantity={cargoTotals.quantity}
              weightKg={cargoTotals.weight}
              volumeM3={cargoTotals.volume}
            />
            <TruckCapacityMeter
              maxWeightKg={truckSettings.max_weight_kg}
              maxVolumeM3={truckSettings.max_volume_m3}
              usedWeightKg={cargoTotals.weight}
              usedVolumeM3={cargoTotals.volume}
              weightOver={weightOver}
              volumeOver={volumeOver}
            />
            {(weightOver || volumeOver) && (
              <p className="zv-banner zv-banner--warn">
                Yuk bitta mashina sig&apos;imidan oshib ketdi — bir nechta reysda tashiladi.
              </p>
            )}
            <dl className="zv-summary">
              <div>
                <dt>Turi</dt>
                <dd>{form.type || '—'}</dd>
              </div>
              <div>
                <dt>Yo&apos;nalish</dt>
                <dd>
                  {form.supplier_name.trim() || '—'} <span className="zv-arrow">→</span>{' '}
                  {form.receiver_name.trim() || '—'}
                </dd>
              </div>
              <div>
                <dt>Region</dt>
                <dd>{form.region_name.trim() || '—'}</dd>
              </div>
              <div>
                <dt>Tayyor sana</dt>
                <dd>{form.cargo_ready_at || '—'}</dd>
              </div>
            </dl>
            <button
              type="submit"
              className="primary-button zayavka-submit-button zv-submit"
              disabled={creating}
            >
              {creating ? 'Yaratilmoqda...' : 'Zayavkani yaratish'}
            </button>
            <button type="button" className="ghost-button zv-submit-secondary" onClick={resetForm} disabled={creating}>
              Tozalash
            </button>
          </div>
        </aside>
      </form>

      <ConfirmDialog
        open={validationDialog.open}
        title={validationDialog.title}
        description={validationDialog.description}
        confirmLabel="Tushundim"
        cancelLabel="Yopish"
        onConfirm={() => setValidationDialog((current) => ({ ...current, open: false }))}
        onCancel={() => setValidationDialog((current) => ({ ...current, open: false }))}
      />
    </section>
  )
}

export default ZayavkaCreatePage
