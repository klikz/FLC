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
import { emptyCargoItem, defaultMeasurementUnitId } from '../utils/labels'
import { downloadCargoTemplate, parseCargoExcel } from '../utils/zayavkaExcel'
import ConfirmDialog from '../components/ConfirmDialog'
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import LoadSummaryStrip from '../components/LoadSummaryStrip'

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

function isFilledCargoRow(item) {
  return Boolean(
    item.name.trim() ||
      item.model.trim() ||
      item.quantity !== '' ||
      item.weight !== '' ||
      item.volume_m3 !== '' ||
      item.batch.trim(),
  )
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

  const handleExcelUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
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
  }

  const handleCreate = async (event) => {
    event.preventDefault()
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

    const invalidCargoIndex = filledCargoRows.findIndex(
      (item) =>
        !item.name.trim() ||
        item.quantity === '' ||
        Number(item.quantity) <= 0 ||
        item.weight === '' ||
        Number(item.weight) < 0 ||
        item.volume_m3 === '' ||
        Number(item.volume_m3) < 0 ||
        item.measurement_unit_id === '' ||
        Number(item.measurement_unit_id) <= 0,
    )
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

  return (
    <section className="content-card content-card--fill zayavka-create-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Zayavka yaratish</h1>
          <p>Yangi yuk tashish zayavkasini to&apos;ldiring</p>
        </div>
        <button
          type="submit"
          form="zayavka-create-form"
          className="primary-button zayavka-submit-button"
          disabled={creating}
        >
          {creating ? 'Yaratilmoqda...' : 'Zayavkani yaratish'}
        </button>
      </div>

      <form id="zayavka-create-form" className="zayavka-form zayavka-form--compact" onSubmit={handleCreate}>
        <div className="create-layout">
          <div className="zayavka-form__section">
            <h2>Asosiy ma&apos;lumotlar</h2>
            <div className="zayavka-form__main-grid">
              <label>
                Umumiy nomi
                <input name="general_name" value={form.general_name} onChange={handleFormChange} required />
              </label>
              <label>
                Yetkazib beruvchi
                <input
                  name="supplier_name"
                  list="suppliers-list"
                  value={form.supplier_name}
                  onChange={handleFormChange}
                  onKeyDown={(event) => void handleSupplierEnter(event)}
                  required
                />
                <datalist id="suppliers-list">
                  {suppliers.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                Qabul qiluvchi
                <input
                  name="receiver_name"
                  list="receivers-list"
                  value={form.receiver_name}
                  onChange={handleFormChange}
                  onKeyDown={(event) => void handleReceiverEnter(event)}
                  required
                />
                <datalist id="receivers-list">
                  {receivers.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                Ortilish regioni
                <input
                  name="region_name"
                  list="regions-list"
                  value={form.region_name}
                  onChange={handleFormChange}
                  onKeyDown={(event) => void handleRegionEnter(event)}
                  required
                />
                <datalist id="regions-list">
                  {regions.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label>
                Turi
                <select name="type" value={form.type} onChange={handleFormChange} required>
                  <option value="" disabled>
                    Tanlang
                  </option>
                  {yurTypes.map((option) => (
                    <option key={option.id} value={option.name}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Yuk tayyor bo&apos;lish sanasi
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

          <aside className="zayavka-form__section create-summary-panel">
            <h2>Umumiy ko&apos;rsatkichlar</h2>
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
          </aside>
        </div>

        <div className="zayavka-form__section">
          <div className="zayavka-form__section-header">
            <h2>Ortiladigan yuk haqida ma&apos;lumotlar</h2>
            <div className="excel-import-panel__actions">
              <button type="button" className="secondary-button" onClick={() => excelInputRef.current?.click()}>
                Import XLSX
              </button>
              <button type="button" className="secondary-button" onClick={() => void downloadCargoTemplate(units)}>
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
          {excelError && <p className="content-error">{excelError}</p>}
          <div className="cargo-items-table-wrap">
            <table className="data-table cargo-items-table cargo-items-table--compact">
              <thead>
                <tr>
                  <th>Nomi</th>
                  <th>Model</th>
                  <th>Soni</th>
                  <th>Og&apos;irligi (kg)</th>
                  <th>Hajmi (m³)</th>
                  <th>O&apos;lchov birligi</th>
                  <th>Batch</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {cargoItems.map((item, index) => (
                  <tr key={`cargo-${index}`}>
                    <td>
                      <input value={item.name} onChange={(e) => handleCargoChange(index, 'name', e.target.value)} />
                    </td>
                    <td>
                      <input value={item.model} onChange={(e) => handleCargoChange(index, 'model', e.target.value)} />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) => handleCargoChange(index, 'quantity', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.weight}
                        onChange={(e) => handleCargoChange(index, 'weight', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.0001"
                        value={item.volume_m3}
                        onChange={(e) => handleCargoChange(index, 'volume_m3', e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        value={item.measurement_unit_id}
                        onChange={(e) => handleCargoChange(index, 'measurement_unit_id', e.target.value)}
                        disabled={unitsLoading}
                      >
                        <option value="">Tanlang</option>
                        {units.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {unit.name} ({unit.short_name})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input value={item.batch} onChange={(e) => handleCargoChange(index, 'batch', e.target.value)} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="danger-button danger-button--compact"
                        onClick={() => removeCargoRow(index)}
                      >
                        O&apos;chirish
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="secondary-button cargo-add-row-button" onClick={addCargoRow}>
              Qator qo&apos;shish
            </button>
          </div>
        </div>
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
