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
import { formatCny, formatUsd } from '../utils/money'
import ConfirmDialog from '../components/ConfirmDialog'
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import LoadSummaryStrip from '../components/LoadSummaryStrip'
import CargoItemsEditor from '../components/CargoItemsEditor'
import { Banner, Button, Card, CreateSidePanel, Dropdown, Field, Fields, Page, PageHeader, Split, Steps } from '../ui'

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
  tender_amount_usd: '',
  tender_amount_cny: '',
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
    if (!form.type.trim()) return showValidationDialog('Yuk turi tanlanmagan.')
    if (!form.general_name.trim()) return showValidationDialog('Tender ID, yuk nomi kiritilmagan.')
    if (!form.supplier_name.trim()) return showValidationDialog("Yuk jo'natuvchi kiritilmagan.")
    if (!form.receiver_name.trim()) return showValidationDialog('Buyurtmachi mijoz kiritilmagan.')
    if (!form.region_name.trim()) return showValidationDialog('Yuk yuklanish manzili kiritilmagan.')
    if (!form.cargo_ready_at) return showValidationDialog('Yuk tayyor bo‘lish sanasi kiritilmagan.')
    if (Number(form.tender_amount_usd) < 0 || Number(form.tender_amount_cny) < 0) {
      return showValidationDialog('Tender summa manfiy bo‘lishi mumkin emas.')
    }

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
        showValidationDialog('Yuk yuklanish manzilini yaratib bo‘lmadi.')
        return
      }

      const zayavka = await createZayavka({
        general_name: form.general_name.trim(),
        type: form.type,
        supplier_name: supplierName,
        receiver_name: receiverName,
        region_id: Number(region.id),
        cargo_ready_at: form.cargo_ready_at,
        tender_amount_usd: Number(form.tender_amount_usd) || 0,
        tender_amount_cny: Number(form.tender_amount_cny) || 0,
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
      navigate(`/zayavka/${zayavka.id}`)
    } catch {
      // toast
    } finally {
      setCreating(false)
    }
  }

  const newHint = (list, value) =>
    isNewName(list, value) ? <span className="ui-field__hint--ok"> · yangi qo&apos;shiladi</span> : null

  const datalistField = ({ label, name, list, listId, onEnter }) => (
    <Field
      label={
        <>
          {label}
          {newHint(list, form[name])}
        </>
      }
      required
    >
      <input
        className="ui-input"
        name={name}
        list={listId}
        value={form[name]}
        onChange={handleFormChange}
        onKeyDown={(event) => void onEnter(event)}
        placeholder="Tanlang yoki yozing"
        autoComplete="off"
      />
      <datalist id={listId}>
        {list.map((item) => (
          <option key={item.id} value={item.name} />
        ))}
      </datalist>
    </Field>
  )

  return (
    <Page>
      <PageHeader
        title="Buyurtmani yaratish"
        subtitle="Yangi yuk tashish zayavkasi"
        actions={
          <Steps
            steps={[
              { label: 'Asosiy', done: basicsFilled },
              { label: 'Yuklar', done: cargoFilled },
            ]}
          />
        }
      />

      <form onSubmit={handleCreate}>
        <Split
          aside={
            <CreateSidePanel
              title="Xulosa"
              warnings={[
                {
                  show: weightOver || volumeOver,
                  text: "Yuk bitta mashina sig'imidan oshdi — bir nechta reysda tashiladi.",
                },
              ]}
              summary={[
                { label: 'Turi', value: form.type || '—' },
                {
                  label: "Yo'nalish",
                  value: (
                    <>
                      {form.supplier_name.trim() || '—'} <span className="ui-arrow">→</span>{' '}
                      {form.receiver_name.trim() || '—'}
                    </>
                  ),
                },
                { label: 'Region', value: form.region_name.trim() || '—' },
                { label: 'Tayyor sana', value: form.cargo_ready_at || '—' },
                {
                  label: 'Tender',
                  value:
                    Number(form.tender_amount_usd) > 0 || Number(form.tender_amount_cny) > 0
                      ? `${formatUsd(form.tender_amount_usd)} / ${formatCny(form.tender_amount_cny)}`
                      : '—',
                },
                { label: 'Yuk qatorlari', value: filledRowCount },
              ]}
              checklist={[
                { label: "Asosiy ma'lumotlar", done: basicsFilled },
                { label: "Yuklar to'liq", done: cargoFilled },
              ]}
              submitLabel="Buyurtmani yaratish"
              submittingLabel="Yaratilmoqda..."
              submitVariant="success"
              submitting={creating}
              footer={
                <Button variant="ghost" size="sm" block onClick={resetForm} disabled={creating}>
                  Formani tozalash
                </Button>
              }
            >
              <LoadSummaryStrip quantity={cargoTotals.quantity} weightKg={cargoTotals.weight} volumeM3={cargoTotals.volume} />
              <TruckCapacityMeter
                maxWeightKg={truckSettings.max_weight_kg}
                maxVolumeM3={truckSettings.max_volume_m3}
                usedWeightKg={cargoTotals.weight}
                usedVolumeM3={cargoTotals.volume}
                weightOver={weightOver}
                volumeOver={volumeOver}
              />
            </CreateSidePanel>
          }
        >
          <Card title="Asosiy ma'lumotlar" icon="📝">
            <Fields>
              <Field label="Tender ID, yuk nomi" required>
                <input
                  className="ui-input"
                  name="general_name"
                  value={form.general_name}
                  onChange={handleFormChange}
                  placeholder="Masalan: Qurilish materiallari"
                />
              </Field>
              <Field label="Yuk turi" required group>
                <Dropdown
                  ariaLabel="Yuk turi"
                  items={yurTypes.map((item) => ({ id: item.name, name: item.name }))}
                  value={form.type}
                  onChange={(value) => setForm((current) => ({ ...current, type: value }))}
                  placeholder={unitsLoading ? 'Yuklanmoqda...' : 'Turini tanlang'}
                />
              </Field>
              {datalistField({
                label: "Yuk jo'natuvchi",
                name: 'supplier_name',
                list: suppliers,
                listId: 'suppliers-list',
                onEnter: handleSupplierEnter,
              })}
              {datalistField({
                label: 'Buyurtmachi mijoz',
                name: 'receiver_name',
                list: receivers,
                listId: 'receivers-list',
                onEnter: handleReceiverEnter,
              })}
              {datalistField({
                label: 'Yuk yuklanish manzili',
                name: 'region_name',
                list: regions,
                listId: 'regions-list',
                onEnter: handleRegionEnter,
              })}
              <Field label="Yuk tayyor bo'lish sanasi" required>
                <input
                  className="ui-input"
                  name="cargo_ready_at"
                  type="date"
                  value={form.cargo_ready_at}
                  onChange={handleFormChange}
                />
              </Field>
              <Field label="Tender summa (USD)" hint="Ixtiyoriy">
                <input
                  className="ui-input"
                  name="tender_amount_usd"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.tender_amount_usd}
                  onChange={handleFormChange}
                  placeholder="0"
                />
              </Field>
              <Field label="Tender summa (CNY)" hint="Ixtiyoriy">
                <input
                  className="ui-input"
                  name="tender_amount_cny"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.tender_amount_cny}
                  onChange={handleFormChange}
                  placeholder="0"
                />
              </Field>
            </Fields>
          </Card>

          <Card
            title="Yuklar"
            icon="📦"
            count={filledRowCount}
            className={dragOver ? 'is-dragover' : undefined}
            onDragOver={(event) => {
              event.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleExcelDrop}
            actions={
              <>
                <span className="ui-muted ui-text-sm">Excel faylni shu yerga tashlash mumkin</span>
                <Button variant="secondary" size="sm" onClick={() => excelInputRef.current?.click()}>
                  ⬆ Import XLSX
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void downloadCargoTemplate(units)}>
                  Shablon
                </Button>
                <input ref={excelInputRef} type="file" accept=".xlsx,.xls" onChange={handleExcelUpload} hidden />
              </>
            }
          >
            {excelError && <Banner tone="danger">{excelError}</Banner>}
            <CargoItemsEditor
              rows={cargoItems}
              units={units}
              unitsLoading={unitsLoading}
              showErrors={showErrors}
              onChange={handleCargoChange}
              onAdd={addCargoRow}
              onRemove={removeCargoRow}
            />
          </Card>
        </Split>
      </form>

      <ConfirmDialog
        open={validationDialog.open}
        title={validationDialog.title}
        description={validationDialog.description}
        confirmLabel="Tushundim"
        cancelLabel=""
        onConfirm={() => setValidationDialog((current) => ({ ...current, open: false }))}
        onCancel={() => setValidationDialog((current) => ({ ...current, open: false }))}
      />
    </Page>
  )
}

export default ZayavkaCreatePage
