import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  createTracking,
  fetchAgents,
  fetchChinaTruckSettings,
  fetchTracking,
  fetchWarehouses,
  fetchZayavkasForTracking,
  fetchZayavka,
  updateTracking,
  uploadTrackingFiles,
} from '../services/api'
import ConfirmDialog from '../components/ConfirmDialog'
import GpsDevicePicker from '../components/GpsDevicePicker'
import HarajatlarCard from '../components/HarajatlarCard'
import LoadCargoTable from '../components/LoadCargoTable'
import LoadSummaryStrip from '../components/LoadSummaryStrip'
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import TruckPicker from '../components/TruckPicker'
import ZayavkaMultiPicker from '../components/ZayavkaMultiPicker'
import { buildPricedCargoLines } from '../utils/cargoPricing'
import { formatMoneyWithCny } from '../utils/agentReport'
import { MONEY_MASK } from '../utils/money'
import { tripDays } from '../utils/trackingArrival'
import {
  Banner,
  Card,
  CreateSidePanel,
  Dropdown,
  Field,
  Fields,
  FileDropZone,
  Page,
  PageHeader,
  Plate,
  Split,
  Steps,
} from '../ui'

// Barcha hujjatlar bitta "Hujjatlar" bo'limiga (car_photos turi) yuklanadi.
const DOCS_FILE_TYPE = 'car_photos'

function getRemainingQuantity(item) {
  return Number(item?.remaining_quantity ?? item?.quantity) || 0
}

const num = (value) => (value === '' || value == null ? 0 : Number(value) || 0)

function TrackingCreatePage() {
  const navigate = useNavigate()
  const { id: editId } = useParams()
  const isEdit = Boolean(editId)
  // Tahrirlash: tracking ma'lumotlari, bu tracking'ga ortilgan miqdorlar va yuklar tanlovi (yuklar kelgach qo'llanadi).
  const [editTracking, setEditTracking] = useState(null)
  const [editLocked, setEditLocked] = useState(false)
  const [editLoadError, setEditLoadError] = useState(false)
  const [ownShipped, setOwnShipped] = useState({})
  const [editSeed, setEditSeed] = useState(null)
  const [extraZayavkas, setExtraZayavkas] = useState([])
  const { canViewTrackingAmounts } = useAuth()
  const [zayavkas, setZayavkas] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [agents, setAgents] = useState([])
  const [truckSettings, setTruckSettings] = useState({
    max_weight_kg: 25000,
    max_volume_m3: 120,
    usd_cny_rate: 7.2,
  })
  const [selectedZayavkaIds, setSelectedZayavkaIds] = useState([])
  const [cargoByZayavka, setCargoByZayavka] = useState({})
  const [loadingCargo, setLoadingCargo] = useState(false)
  const [creating, setCreating] = useState(false)
  const [selectedCargoIds, setSelectedCargoIds] = useState([])
  const [shippedQuantities, setShippedQuantities] = useState({})
  const [docs, setDocs] = useState([])
  const [form, setForm] = useState({
    warehouse_id: '',
    agent_id: '',
    loading_date: '',
    expected_arrival_date: '',
    truck_id: '',
    car_number: '',
    gps_device: '',
    driver_name: '',
    agent_amount_usd: '',
    agent_amount_cny: '',
    extra_costs_usd: '',
    extra_costs_cny: '',
  })
  const [validation, setValidation] = useState('')

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  // Tracking zayavkalari "faol" ro'yxatda bo'lmasa ham tanlovda ko'rinsin.
  const zayavkaOptions = useMemo(() => {
    const known = new Set(zayavkas.map((item) => Number(item.id)))
    return [...zayavkas, ...extraZayavkas.filter((item) => !known.has(Number(item.id)))]
  }, [zayavkas, extraZayavkas])

  const availableCargo = useMemo(() => {
    const rows = []
    selectedZayavkaIds.forEach((zayavkaId) => {
      const zayavka = zayavkaOptions.find((item) => Number(item.id) === Number(zayavkaId))
      ;(cargoByZayavka[zayavkaId] || [])
        // Tahrirlashda bu tracking'ga ortilgan miqdor qoldiqqa qaytariladi.
        .map((item) => ({ ...item, remaining_quantity: getRemainingQuantity(item) + (Number(ownShipped[item.id]) || 0) }))
        .filter((item) => getRemainingQuantity(item) > 0)
        .forEach((item) => {
          rows.push({ ...item, zayavka_id: Number(zayavkaId), zayavka_name: zayavka?.general_name || '' })
        })
    })
    return rows
  }, [cargoByZayavka, selectedZayavkaIds, zayavkaOptions, ownShipped])

  const selectedItems = useMemo(
    () => availableCargo.filter((item) => selectedCargoIds.includes(item.id)),
    [availableCargo, selectedCargoIds],
  )

  const totalCostUsd = num(form.agent_amount_usd) + num(form.extra_costs_usd)
  const totalCostCny = num(form.agent_amount_cny) + num(form.extra_costs_cny)

  const priced = useMemo(
    () =>
      buildPricedCargoLines({
        selectedItems,
        shippedQuantities,
        maxWeightKg: truckSettings.max_weight_kg,
        maxVolumeM3: truckSettings.max_volume_m3,
        totalAmount: totalCostUsd,
      }),
    [selectedItems, shippedQuantities, truckSettings, totalCostUsd],
  )

  const pricedCny = useMemo(
    () =>
      buildPricedCargoLines({
        selectedItems,
        shippedQuantities,
        maxWeightKg: truckSettings.max_weight_kg,
        maxVolumeM3: truckSettings.max_volume_m3,
        totalAmount: totalCostCny,
      }),
    [selectedItems, shippedQuantities, truckSettings, totalCostCny],
  )

  const pricedById = useMemo(() => Object.fromEntries(priced.lines.map((line) => [line.id, line])), [priced.lines])
  const pricedCnyById = useMemo(
    () => Object.fromEntries(pricedCny.lines.map((line) => [line.id, line])),
    [pricedCny.lines],
  )

  const tableRows = useMemo(
    () =>
      availableCargo.map((item) => ({
        id: item.id,
        zayavka_id: item.zayavka_id,
        zayavka_name: item.zayavka_name,
        name: item.name,
        model: item.model,
        available: getRemainingQuantity(item),
        planned: Number(item.quantity) || 0,
        weight: item.weight,
        volume_m3: item.volume_m3,
      })),
    [availableCargo],
  )

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [zayavkaData, warehouseData, agentData, truckData] = await Promise.all([
          fetchZayavkasForTracking(),
          fetchWarehouses('tashqi'),
          fetchAgents('tracking'),
          fetchChinaTruckSettings(),
        ])
        if (active) {
          setZayavkas(zayavkaData)
          setWarehouses(warehouseData)
          setAgents(agentData)
          setTruckSettings(truckData)
        }
      } catch {
        if (active) {
          setZayavkas([])
          setWarehouses([])
          setAgents([])
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  // Tahrirlash rejimi: mavjud tracking'ni yuklab, formani to'ldiramiz.
  useEffect(() => {
    if (!isEdit) return undefined
    let active = true
    fetchTracking(editId)
      .then((data) => {
        if (!active) return
        const tracking = data?.tracking
        const items = data?.cargo_items || []
        if (!tracking) {
          setEditLoadError(true)
          return
        }
        setEditTracking(tracking)
        setEditLocked(Boolean(data?.edit_locked))
        const moneyStr = (value) => (Number(value) > 0 ? String(value) : '')
        setForm({
          warehouse_id: tracking.warehouse_id ? String(tracking.warehouse_id) : '',
          agent_id: tracking.agent_id ? String(tracking.agent_id) : '',
          loading_date: tracking.loading_date || '',
          expected_arrival_date: tracking.expected_arrival_date || '',
          truck_id: tracking.truck_id ? String(tracking.truck_id) : '',
          car_number: tracking.car_number || '',
          gps_device: tracking.gps_device || '',
          driver_name: tracking.driver_name || '',
          agent_amount_usd: moneyStr(tracking.agent_amount_usd),
          agent_amount_cny: moneyStr(tracking.agent_amount_cny),
          extra_costs_usd: moneyStr(tracking.extra_costs_usd),
          extra_costs_cny: moneyStr(tracking.extra_costs_cny),
        })
        const own = {}
        const zayavkaMap = new Map()
        items.forEach((item) => {
          own[item.id] = Number(item.shipped_quantity) || 0
          if (item.zayavka_id) zayavkaMap.set(Number(item.zayavka_id), item.zayavka_name || '')
        })
        setOwnShipped(own)
        setExtraZayavkas([...zayavkaMap].map(([zid, name]) => ({ id: zid, general_name: name })))
        setSelectedZayavkaIds([...zayavkaMap.keys()])
        setEditSeed({ ids: items.map((item) => item.id), quantities: own })
      })
      .catch(() => {
        if (active) setEditLoadError(true)
      })
    return () => {
      active = false
    }
  }, [isEdit, editId])

  useEffect(() => {
    let active = true
    async function loadCargo() {
      if (selectedZayavkaIds.length === 0) {
        setCargoByZayavka({})
        return
      }
      setLoadingCargo(true)
      try {
        const pairs = await Promise.all(
          selectedZayavkaIds.map(async (id) => {
            const data = await fetchZayavka(id)
            return [id, data]
          }),
        )
        if (active) {
          setCargoByZayavka(Object.fromEntries(pairs.map(([id, data]) => [id, data?.cargo_items || []])))
          // Tahrirlashda faol ro'yxatda yo'q zayavkalarga yuk jo'natuvchini to'ldiramiz.
          const senders = new Map(pairs.map(([id, data]) => [Number(id), data?.zayavka?.supplier_name || '']))
          setExtraZayavkas((current) =>
            current.some((item) => item.supplier_name === undefined && senders.has(item.id))
              ? current.map((item) => (senders.has(item.id) ? { ...item, supplier_name: senders.get(item.id) } : item))
              : current,
          )
        }
      } catch {
        if (active) setCargoByZayavka({})
      } finally {
        if (active) setLoadingCargo(false)
      }
    }
    loadCargo()
    return () => {
      active = false
    }
  }, [selectedZayavkaIds])

  // Yuklar kelgach tahrirlanayotgan tracking tanlovini qo'llaymiz.
  useEffect(() => {
    if (!editSeed || loadingCargo) return
    if (!selectedZayavkaIds.every((zid) => cargoByZayavka[zid])) return
    const allowed = new Set(availableCargo.map((item) => item.id))
    const ids = editSeed.ids.filter((cid) => allowed.has(cid))
    setSelectedCargoIds(ids)
    setShippedQuantities(Object.fromEntries(ids.map((cid) => [cid, editSeed.quantities[cid]])))
    setEditSeed(null)
  }, [editSeed, loadingCargo, selectedZayavkaIds, cargoByZayavka, availableCargo])

  useEffect(() => {
    if (editSeed) return
    const allowed = new Set(availableCargo.map((item) => item.id))
    setSelectedCargoIds((current) => current.filter((id) => allowed.has(id)))
    setShippedQuantities((current) => {
      const next = {}
      Object.entries(current).forEach(([id, value]) => {
        if (allowed.has(Number(id))) next[id] = value
      })
      return next
    })
  }, [availableCargo, editSeed])

  const setRowsSelected = (rows, select) => {
    const ids = new Set(rows.map((row) => row.id))
    setSelectedCargoIds((current) =>
      select ? [...current, ...rows.map((row) => row.id).filter((id) => !current.includes(id))] : current.filter((id) => !ids.has(id)),
    )
    setShippedQuantities((current) => {
      const next = { ...current }
      rows.forEach((row) => {
        if (select) {
          if (next[row.id] === undefined) next[row.id] = row.available
        } else {
          delete next[row.id]
        }
      })
      return next
    })
  }

  const toggleCargo = (row) => setRowsSelected([row], !selectedCargoIds.includes(row.id))

  const handleCreate = async (event) => {
    event.preventDefault()
    if (isEdit && (editLocked || !editTracking)) return
    if (selectedZayavkaIds.length === 0) return setValidation('Kamida bitta zayavka tanlang.')
    if (!form.warehouse_id || !form.agent_id) return setValidation('Ombor va agent tanlanishi shart.')
    if (!form.loading_date || !form.expected_arrival_date || !form.truck_id) {
      return setValidation('Sanalar va fura to‘ldirilishi shart.')
    }
    if (canViewTrackingAmounts) {
      if (totalCostUsd > 0 && !priced.summary.amountMatches) {
        return setValidation('USD summa va mahsulotlar yig‘indisi mos emas.')
      }
      if (totalCostCny > 0 && !pricedCny.summary.amountMatches) {
        return setValidation('CNY summa va mahsulotlar yig‘indisi mos emas.')
      }
    }
    if (selectedCargoIds.length === 0) return setValidation('Kamida bitta yuk tanlang.')
    if (priced.summary.weightOver) return setValidation('Yuk og‘irligi mashina limitidan oshib ketdi.')

    const cargoItemsPayload = selectedCargoIds.map((id) => ({
      cargo_item_id: id,
      shipped_quantity: Number(shippedQuantities[id]),
      amount_usd: canViewTrackingAmounts ? Number(pricedById[id]?.amount || 0) : 0,
      amount_cny: canViewTrackingAmounts ? Number(pricedCnyById[id]?.amount || 0) : 0,
    }))
    if (!cargoItemsPayload.some((item) => item.shipped_quantity > 0)) {
      return setValidation('Kamida bitta yuk uchun ortilgan miqdor kiriting.')
    }
    for (const item of cargoItemsPayload) {
      const cargo = availableCargo.find((row) => row.id === item.cargo_item_id)
      if (item.shipped_quantity > getRemainingQuantity(cargo)) {
        return setValidation('Ortilgan miqdor qolgan miqdordan oshmasligi kerak.')
      }
    }

    setCreating(true)
    try {
      const payload = {
        warehouse_id: Number(form.warehouse_id),
        agent_id: Number(form.agent_id),
        loading_date: form.loading_date,
        expected_arrival_date: form.expected_arrival_date,
        truck_id: Number(form.truck_id),
        gps_device: form.gps_device.trim(),
        amount_usd: 0,
        amount_cny: 0,
        extra_costs_usd: canViewTrackingAmounts ? num(form.extra_costs_usd) : 0,
        extra_costs_cny: canViewTrackingAmounts ? num(form.extra_costs_cny) : 0,
        agent_amount_usd: canViewTrackingAmounts ? num(form.agent_amount_usd) : 0,
        agent_amount_cny: canViewTrackingAmounts ? num(form.agent_amount_cny) : 0,
        cargo_items: cargoItemsPayload,
      }
      if (selectedZayavkaIds.length === 1) {
        payload.zayavka_id = Number(selectedZayavkaIds[0])
      }
      const tracking = isEdit ? await updateTracking(editId, payload) : await createTracking(payload)
      if (docs.length > 0) await uploadTrackingFiles(tracking.id, DOCS_FILE_TYPE, docs)
      navigate(`/tracking/${tracking.id}`)
    } catch {
      // toast interceptor xatoni ko'rsatadi
    } finally {
      setCreating(false)
    }
  }

  const days = tripDays(form.loading_date, form.expected_arrival_date)
  const selectedWarehouse = warehouses.find((item) => String(item.id) === String(form.warehouse_id))
  const selectedAgent = agents.find((item) => String(item.id) === String(form.agent_id))
  const shippedTotal = priced.lines.reduce((sum, item) => sum + item.shipped, 0)
  const amountMismatch =
    canViewTrackingAmounts &&
    ((totalCostUsd > 0 && !priced.summary.amountMatches) || (totalCostCny > 0 && !pricedCny.summary.amountMatches))

  const checklist = [
    { label: 'Tashqi ombor (Xitoy)', done: Boolean(form.warehouse_id) },
    { label: 'Logist (Xitoy)', done: Boolean(form.agent_id) },
    { label: 'Fura', done: Boolean(form.truck_id) },
    { label: 'Sanalar', done: Boolean(form.loading_date && form.expected_arrival_date) && days >= 0 },
    { label: 'Zayavka tanlangan', done: selectedZayavkaIds.length > 0 },
    { label: 'Yuk tanlangan', done: shippedTotal > 0 },
    { label: "Og'irlik limit ichida", done: !priced.summary.weightOver },
  ]

  return (
    <Page>
      <PageHeader
        title={isEdit ? `Trackingni tahrirlash #${editId}` : 'Tracking yaratish'}
        subtitle={
          isEdit
            ? "Tracking ma'lumotlari, yuklari va xarajatlarini o'zgartirish"
            : 'Zayavka yuklarini tashqi omborga yuboriladigan mashinaga ortish'
        }
        back={isEdit ? { to: `/tracking/${editId}`, label: 'Trackingga qaytish' } : undefined}
        actions={
          <Steps
            steps={[
              { label: 'Mashina', done: checklist.slice(0, 4).every((item) => item.done) },
              { label: 'Yuklar', done: checklist[4].done && checklist[5].done },
              { label: 'Xarajat', done: !canViewTrackingAmounts || (totalCostUsd + totalCostCny > 0 && !amountMismatch) },
              { label: 'Hujjatlar', done: docs.length > 0 },
            ]}
          />
        }
      />

      {isEdit && editLoadError && (
        <Banner tone="danger" role="alert">
          Tracking ma&apos;lumotlarini yuklab bo&apos;lmadi
        </Banner>
      )}
      {isEdit && editLocked && (
        <Banner tone="danger" role="alert">
          Bu tracking yuklari omborga qabul qilingan — uni o&apos;zgartirib bo&apos;lmaydi.
        </Banner>
      )}

      <form onSubmit={handleCreate}>
        <Split
          aside={
            <CreateSidePanel
              title="Mashina sig'imi"
              warnings={[
                { show: priced.summary.weightOver, tone: 'danger', text: "Og'irlik mashina limitidan oshdi — yuklarni kamaytiring." },
                { show: amountMismatch, text: "Summa va yuklar ulushi yig'indisi mos emas." },
              ]}
              summary={[
                { label: 'Mashina', value: form.car_number.trim() ? <Plate>{form.car_number.trim()}</Plate> : '—' },
                {
                  label: "Yo'nalish",
                  value: (
                    <>
                      {selectedAgent?.name || '—'} <span className="ui-arrow">→</span> {selectedWarehouse?.name || '—'}
                    </>
                  ),
                },
                {
                  label: 'Sanalar',
                  value: (
                    <>
                      {form.loading_date || '—'} <span className="ui-arrow">→</span> {form.expected_arrival_date || '—'}
                    </>
                  ),
                },
                { label: 'Yuklar', value: `${selectedCargoIds.length} ta · ${selectedZayavkaIds.length} zayavka` },
                {
                  label: 'Jami xarajat',
                  value: formatMoneyWithCny(totalCostUsd, totalCostCny),
                  hidden: !canViewTrackingAmounts,
                },
              ]}
              checklist={checklist}
              submitLabel={isEdit ? "O'zgarishlarni saqlash" : 'Tracking yaratish'}
              submittingLabel={isEdit ? 'Saqlanmoqda...' : 'Yaratilmoqda...'}
              submitting={creating}
              submitDisabled={
                priced.summary.weightOver || (isEdit && (editLocked || !editTracking || Boolean(editSeed)))
              }
            >
              <LoadSummaryStrip
                quantity={shippedTotal}
                weightKg={priced.summary.usedWeightKg}
                volumeM3={priced.summary.usedVolumeM3}
                amount={totalCostUsd}
                allocatedAmount={priced.summary.allocatedAmount}
                amountMatches={priced.summary.amountMatches}
                showAmount
                canViewMoney={canViewTrackingAmounts}
              />
              <TruckCapacityMeter
                maxWeightKg={truckSettings.max_weight_kg}
                maxVolumeM3={truckSettings.max_volume_m3}
                usedWeightKg={priced.summary.usedWeightKg}
                usedVolumeM3={priced.summary.usedVolumeM3}
                weightOver={priced.summary.weightOver}
                volumeOver={priced.summary.volumeOver}
                weightHardLimit
              />
            </CreateSidePanel>
          }
        >
          <Card title="Mashina va yo'nalish" icon="🚚">
            <Fields>
              <Field label="Mavjud buyurtmalar" required group hint={selectedZayavkaIds.length > 1 ? `${selectedZayavkaIds.length} ta tanlandi` : undefined}>
                <ZayavkaMultiPicker zayavkas={zayavkaOptions} selectedIds={selectedZayavkaIds} onChange={setSelectedZayavkaIds} />
              </Field>
              <Field label="Tashqi ombor (Xitoy)" required group>
                <Dropdown
                  ariaLabel="Tashqi ombor (Xitoy)"
                  items={warehouses}
                  value={form.warehouse_id}
                  onChange={(value) => setField('warehouse_id', value)}
                  placeholder="Omborni tanlang"
                  emptyLabel="Tashqi ombor topilmadi"
                />
              </Field>
              <Field label="Logist (Xitoy)" required group>
                <Dropdown
                  ariaLabel="Logist (Xitoy)"
                  items={agents}
                  value={form.agent_id}
                  onChange={(value) => setField('agent_id', value)}
                  placeholder="Agentni tanlang"
                  emptyLabel="Agent topilmadi"
                />
              </Field>
              <Field label="Fura" required group hint={form.driver_name ? `Haydovchi: ${form.driver_name}` : undefined}>
                <TruckPicker
                  value={form.truck_id}
                  onChange={(id, truck) =>
                    setForm((current) => ({
                      ...current,
                      truck_id: id,
                      car_number: truck?.plate_number || '',
                      driver_name: truck?.driver_name || '',
                    }))
                  }
                />
              </Field>
              <Field label="GPS qurilma" group hint="IMEI ni yozing va bazadagi qurilmani tanlang (ixtiyoriy)">
                <GpsDevicePicker
                  value={form.gps_device}
                  onChange={(imei) => setField('gps_device', imei)}
                  currentTrip={isEdit ? { kind: 'tracking', id: Number(editId) } : null}
                />
              </Field>
            </Fields>
            <Fields>
              <Field label="Ortilish sanasi" required>
                <input
                  type="date"
                  className="ui-input"
                  value={form.loading_date}
                  onChange={(event) => setField('loading_date', event.target.value)}
                  required
                />
              </Field>
              <Field
                label={
                  <>
                    Yetib borish{days !== null && days >= 0 && <span className="ui-field__hint--ok"> · {days} kun yo‘l</span>}
                  </>
                }
                required
                error={days !== null && days < 0 ? 'Ortilishdan oldin bo‘lmasin' : undefined}
              >
                <input
                  type="date"
                  className="ui-input"
                  value={form.expected_arrival_date}
                  min={form.loading_date || undefined}
                  onChange={(event) => setField('expected_arrival_date', event.target.value)}
                  required
                />
              </Field>
            </Fields>
          </Card>

          <LoadCargoTable
            rows={tableRows}
            loading={loadingCargo}
            emptyText={
              selectedZayavkaIds.length === 0
                ? 'Yuqoridan zayavka tanlang — ortilmagan yuklari shu yerda chiqadi'
                : 'Tanlangan zayavkalarda ortilmagan yuk qolmagan'
            }
            selectedIds={selectedCargoIds}
            quantities={shippedQuantities}
            onToggle={toggleCargo}
            onToggleMany={setRowsSelected}
            onQuantityChange={(id, value) => setShippedQuantities((current) => ({ ...current, [id]: value }))}
            pricedById={pricedById}
            pricedCnyById={pricedCnyById}
            canViewMoney={canViewTrackingAmounts}
          />

          <div className="ui-stack">
            <HarajatlarCard
              canView={canViewTrackingAmounts}
              mask={MONEY_MASK}
              values={form}
              onChange={(next) => setForm((current) => ({ ...current, ...next }))}
              hideWarehouse
              titles={{
                agent: "Logist (Xitoy) to'lovi",
                extra: "Logistga (Xitoy) qo'shimcha to'lovlar",
              }}
            />
            <FileDropZone
              title="Hujjatlar"
              icon="📎"
              hint="Istalgan formatdagi fayllar"
              files={docs}
              onAdd={(files) => setDocs((current) => [...current, ...files])}
              onRemove={(index) => setDocs((current) => current.filter((_, i) => i !== index))}
            />
          </div>
        </Split>
      </form>

      <ConfirmDialog
        open={Boolean(validation)}
        title="Maʼlumotlarni tekshiring"
        description={validation}
        confirmLabel="Tushundim"
        cancelLabel=""
        onConfirm={() => setValidation('')}
        onCancel={() => setValidation('')}
      />
    </Page>
  )
}

export default TrackingCreatePage
