import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  createWarehouseTransfer,
  fetchAgents,
  fetchChinaTruckSettings,
  fetchUzbekistanTruckSettings,
  fetchWarehouseBalance,
  fetchWarehouses,
  uploadWarehouseTransferFiles,
} from '../services/api'
import ConfirmDialog from '../components/ConfirmDialog'
import GpsDevicePicker from '../components/GpsDevicePicker'
import HarajatlarCard from '../components/HarajatlarCard'
import LoadCargoTable from '../components/LoadCargoTable'
import LoadSummaryStrip from '../components/LoadSummaryStrip'
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import TruckPicker from '../components/TruckPicker'
import { buildPricedCargoLines } from '../utils/cargoPricing'
import { formatMoneyWithCny } from '../utils/agentReport'
import { MONEY_MASK } from '../utils/money'
import { tripDays } from '../utils/trackingArrival'
import {
  Card,
  CreateSidePanel,
  Dropdown,
  Field,
  Fields,
  FileDropZone,
  Page,
  PageHeader,
  Plate,
  Segmented,
  Split,
  Steps,
} from '../ui'

const DOC_ACCEPT = 'image/*,.pdf,.doc,.docx'

function getAvailableQuantity(item) {
  if (!item) return 0
  if (item.available_quantity != null) return Number(item.available_quantity)
  return Number(item.quantity) || 0
}

const num = (value) => (value === '' || value == null ? 0 : Number(value) || 0)

function TransferToIchkiPage() {
  const navigate = useNavigate()
  const { canViewWarehouseCosts } = useAuth()
  const [searchParams] = useSearchParams()
  const [tashqiWarehouses, setTashqiWarehouses] = useState([])
  const [ichkiWarehouses, setIchkiWarehouses] = useState([])
  const [agents, setAgents] = useState([])
  const [fromWarehouseId, setFromWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [balanceItems, setBalanceItems] = useState([])
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [creating, setCreating] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [shippedQuantities, setShippedQuantities] = useState({})
  const [transportDocs, setTransportDocs] = useState([])
  const [driverDocs, setDriverDocs] = useState([])
  const [uzbSettings, setUzbSettings] = useState({ max_weight_kg: 20000, max_volume_m3: 80 })
  const [chinaSettings, setChinaSettings] = useState({ max_weight_kg: 25000, max_volume_m3: 120, usd_cny_rate: 7.2 })
  const [form, setForm] = useState({
    to_warehouse_id: '',
    declarant_agent_id: '',
    truck_id: '',
    car_number: '',
    loading_date: '',
    expected_arrival_date: '',
    driver_name: '',
    gps_device: '',
    truck_profile: 'uzb',
    max_weight_kg: '20000',
    max_volume_m3: '80',
    amount_usd: '',
    amount_cny: '',
    agent_amount_usd: '',
    agent_amount_cny: '',
    extra_costs_usd: '',
    extra_costs_cny: '',
    declarant_amount_usd: '',
    declarant_amount_cny: '',
  })
  const [validation, setValidation] = useState(null)

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const showValidation = (title, description) => setValidation({ title, description })

  const availableItems = useMemo(
    () => balanceItems.filter((item) => getAvailableQuantity(item) > 0 && item.status === 'omborda'),
    [balanceItems],
  )

  const selectedItems = useMemo(
    () =>
      availableItems
        .filter((item) => selectedIds.includes(item.id))
        .map((item) => ({
          id: item.id,
          name: item.name,
          model: item.model,
          zayavka_id: item.zayavka_id,
          zayavka_name: item.zayavka_name,
          quantity: Number(item.planned_quantity) || Number(item.quantity) || 0,
          weight: Number(item.weight) || 0,
          volume_m3: Number(item.volume_m3) || 0,
          total_cost_usd: Number(item.total_cost_usd) || 0,
          available: getAvailableQuantity(item),
        })),
    [availableItems, selectedIds],
  )

  const maxWeightKg = Number(form.max_weight_kg) || 0
  const maxVolumeM3 = Number(form.max_volume_m3) || 0
  const totalCostUsd = num(form.amount_usd) + num(form.agent_amount_usd) + num(form.extra_costs_usd) + num(form.declarant_amount_usd)
  const totalCostCny = num(form.amount_cny) + num(form.agent_amount_cny) + num(form.extra_costs_cny) + num(form.declarant_amount_cny)

  const priced = useMemo(
    () =>
      buildPricedCargoLines({ selectedItems, shippedQuantities, maxWeightKg, maxVolumeM3, totalAmount: totalCostUsd }),
    [selectedItems, shippedQuantities, maxWeightKg, maxVolumeM3, totalCostUsd],
  )
  const pricedCny = useMemo(
    () =>
      buildPricedCargoLines({ selectedItems, shippedQuantities, maxWeightKg, maxVolumeM3, totalAmount: totalCostCny }),
    [selectedItems, shippedQuantities, maxWeightKg, maxVolumeM3, totalCostCny],
  )
  const pricedById = useMemo(() => Object.fromEntries(priced.lines.map((line) => [line.id, line])), [priced.lines])
  const pricedCnyById = useMemo(
    () => Object.fromEntries(pricedCny.lines.map((line) => [line.id, line])),
    [pricedCny.lines],
  )

  const tableRows = useMemo(
    () =>
      availableItems.map((item) => ({
        id: item.id,
        zayavka_id: item.zayavka_id,
        zayavka_name: item.zayavka_name,
        name: item.name,
        model: item.model,
        available: getAvailableQuantity(item),
        planned: Number(item.planned_quantity) || Number(item.quantity) || 0,
        weight: item.weight,
        volume_m3: item.volume_m3,
        blocked: Boolean(item.has_open_exception),
        blockedLabel: 'Ochiq muammo',
        total_cost_usd: Number(item.total_cost_usd) || 0,
        total_cost_cny: Number(item.total_cost_cny) || 0,
      })),
    [availableItems],
  )

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [tashqi, ichki, transferAgents, uzb, china] = await Promise.all([
          fetchWarehouses('tashqi'),
          fetchWarehouses('ichki'),
          fetchAgents('transfer'),
          fetchUzbekistanTruckSettings(),
          fetchChinaTruckSettings(),
        ])
        if (!active) return
        setTashqiWarehouses(tashqi)
        setIchkiWarehouses(ichki)
        setAgents(transferAgents)
        setUzbSettings(uzb)
        setChinaSettings(china)
        setForm((current) => ({
          ...current,
          max_weight_kg: String(uzb.max_weight_kg ?? 20000),
          max_volume_m3: String(uzb.max_volume_m3 ?? 80),
        }))
      } catch {
        if (active) {
          setTashqiWarehouses([])
          setIchkiWarehouses([])
          setAgents([])
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadBalance() {
      if (!fromWarehouseId) {
        setBalanceItems([])
        return
      }
      setLoadingBalance(true)
      try {
        const data = await fetchWarehouseBalance(fromWarehouseId)
        if (active) {
          setBalanceItems(data.balance || [])
          setSelectedIds([])
          setShippedQuantities({})
        }
      } catch {
        if (active) setBalanceItems([])
      } finally {
        if (active) setLoadingBalance(false)
      }
    }
    loadBalance()
    return () => {
      active = false
    }
  }, [fromWarehouseId])

  const applyTruckProfileDefaults = (profile) => {
    const source = profile === 'china' ? chinaSettings : uzbSettings
    setForm((current) => ({
      ...current,
      truck_profile: profile,
      max_weight_kg: String(source.max_weight_kg ?? (profile === 'china' ? 25000 : 20000)),
      max_volume_m3: String(source.max_volume_m3 ?? (profile === 'china' ? 120 : 80)),
    }))
  }

  const setRowsSelected = (rows, select) => {
    const usable = rows.filter((row) => !row.blocked)
    const ids = new Set(usable.map((row) => row.id))
    setSelectedIds((current) =>
      select ? [...current, ...usable.map((row) => row.id).filter((id) => !current.includes(id))] : current.filter((id) => !ids.has(id)),
    )
    setShippedQuantities((current) => {
      const next = { ...current }
      usable.forEach((row) => {
        if (select) {
          if (next[row.id] === undefined) next[row.id] = row.available
        } else {
          delete next[row.id]
        }
      })
      return next
    })
  }

  const toggleCargo = (row) => {
    if (row.blocked) {
      showValidation('Muammo', 'Bu yukda ochiq muammo bor — avval muammoni yoping')
      return
    }
    setRowsSelected([row], !selectedIds.includes(row.id))
  }

  const handleSubmit = async () => {
    if (!fromWarehouseId) return showValidation('Ombor', 'Tashqi omborni tanlang')
    if (!form.to_warehouse_id) return showValidation('Ombor', 'Ichki omborni tanlang')
    if (!form.truck_id) return showValidation('Transport', 'Furani tanlang')
    if (
      !form.declarant_agent_id &&
      (num(form.declarant_amount_usd) > 0 || num(form.declarant_amount_cny) > 0)
    ) {
      return showValidation('Transport', 'Deklarant summasi kiritilgan — Tamojenniy deklarantni tanlang')
    }
    if (!form.loading_date) return showValidation('Transport', 'Ortilish sanasini tanlang')
    if (!form.expected_arrival_date) return showValidation('Transport', 'Yetib borish sanasini tanlang')
    if (form.expected_arrival_date < form.loading_date) {
      return showValidation('Transport', "Yetib borish sanasi ortilish sanasidan oldin bo'lishi mumkin emas")
    }
    if (!(Number(form.max_weight_kg) > 0) || !(Number(form.max_volume_m3) > 0)) {
      return showValidation('Mashina', 'MAX og‘irlik va hajm musbat bo‘lishi kerak')
    }
    if (transportDocs.length === 0) return showValidation('Hujjatlar', 'Kamida bitta transport hujjatini yuklang')
    if (driverDocs.length === 0) return showValidation('Hujjatlar', 'Kamida bitta haydovchi hujjatini yuklang')
    if (selectedIds.length === 0) return showValidation('Yuk', 'Kamida bitta yukni tanlang')
    if (canViewWarehouseCosts) {
      if (totalCostUsd > 0 && !priced.summary.amountMatches) {
        return showValidation('Summa', 'USD summa va mahsulotlar yig‘indisi mos emas')
      }
      if (totalCostCny > 0 && !pricedCny.summary.amountMatches) {
        return showValidation('Summa', 'CNY summa va mahsulotlar yig‘indisi mos emas')
      }
    }
    if (priced.summary.weightOver) return showValidation('Sig‘im', 'Yuk og‘irligi mashina MAX limitidan oshib ketdi')
    if (priced.summary.volumeOver) return showValidation('Sig‘im', 'Yuk hajmi mashina MAX limitidan oshib ketdi')

    const lines = selectedIds.map((id) => {
      const item = availableItems.find((row) => row.id === id)
      return {
        balance_item_id: id,
        shipped_quantity: Number(shippedQuantities[id]) || 0,
        amount_usd: canViewWarehouseCosts ? Number(pricedById[id]?.amount || 0) : 0,
        amount_cny: canViewWarehouseCosts ? Number(pricedCnyById[id]?.amount || 0) : 0,
        available: getAvailableQuantity(item),
        has_open_exception: Boolean(item?.has_open_exception),
      }
    })
    if (lines.some((line) => line.has_open_exception)) {
      return showValidation('Muammo', "Ochiq muammoli yuklarni ortib bo'lmaydi")
    }
    if (lines.some((line) => line.shipped_quantity <= 0 || line.shipped_quantity > line.available)) {
      return showValidation('Miqdor', "Ortiladigan miqdor noto'g'ri")
    }

    setCreating(true)
    try {
      const transfer = await createWarehouseTransfer({
        from_warehouse_id: Number(fromWarehouseId),
        to_warehouse_id: Number(form.to_warehouse_id),
        declarant_agent_id: form.declarant_agent_id ? Number(form.declarant_agent_id) : 0,
        truck_id: Number(form.truck_id),
        loading_date: form.loading_date,
        expected_arrival_date: form.expected_arrival_date,
        driver_name: form.driver_name.trim(),
        gps_device: form.gps_device,
        truck_profile: form.truck_profile,
        max_weight_kg: Number(form.max_weight_kg),
        max_volume_m3: Number(form.max_volume_m3),
        amount_usd: canViewWarehouseCosts ? num(form.amount_usd) : 0,
        amount_cny: canViewWarehouseCosts ? num(form.amount_cny) : 0,
        extra_costs_usd: canViewWarehouseCosts ? num(form.extra_costs_usd) : 0,
        extra_costs_cny: canViewWarehouseCosts ? num(form.extra_costs_cny) : 0,
        agent_amount_usd: canViewWarehouseCosts ? num(form.agent_amount_usd) : 0,
        agent_amount_cny: canViewWarehouseCosts ? num(form.agent_amount_cny) : 0,
        declarant_amount_usd: canViewWarehouseCosts ? num(form.declarant_amount_usd) : 0,
        declarant_amount_cny: canViewWarehouseCosts ? num(form.declarant_amount_cny) : 0,
        lines: lines.map(({ balance_item_id, shipped_quantity, amount_usd, amount_cny }) => ({
          balance_item_id,
          shipped_quantity,
          amount_usd,
          amount_cny,
        })),
      })
      if (transportDocs.length > 0) await uploadWarehouseTransferFiles(transfer.id, 'transport_docs', transportDocs)
      if (driverDocs.length > 0) await uploadWarehouseTransferFiles(transfer.id, 'driver_docs', driverDocs)
      navigate(`/ombor/balans?warehouse_id=${fromWarehouseId}`)
    } catch {
      // toast interceptor xatoni ko'rsatadi
    } finally {
      setCreating(false)
    }
  }

  const days = tripDays(form.loading_date, form.expected_arrival_date)
  const fromWarehouse = tashqiWarehouses.find((item) => String(item.id) === String(fromWarehouseId))
  const toWarehouse = ichkiWarehouses.find((item) => String(item.id) === String(form.to_warehouse_id))
  const shippedTotal = priced.lines.reduce((sum, item) => sum + item.shipped, 0)
  const capacityOver = priced.summary.weightOver || priced.summary.volumeOver
  const amountMismatch =
    canViewWarehouseCosts &&
    ((totalCostUsd > 0 && !priced.summary.amountMatches) || (totalCostCny > 0 && !pricedCny.summary.amountMatches))

  const checklist = [
    { label: 'Tashqi va ichki ombor', done: Boolean(fromWarehouseId && form.to_warehouse_id) },
    { label: 'Fura', done: Boolean(form.truck_id) },
    { label: 'Sanalar', done: Boolean(form.loading_date && form.expected_arrival_date) && days >= 0 },
    { label: 'MAX og‘irlik va hajm', done: maxWeightKg > 0 && maxVolumeM3 > 0 },
    { label: "Hujjatlar to'plami", done: transportDocs.length > 0 },
    { label: 'Haydovchi hujjati', done: driverDocs.length > 0 },
    { label: 'Yuk tanlangan', done: shippedTotal > 0 },
    { label: "Sig'im limit ichida", done: !capacityOver },
  ]

  return (
    <Page>
      <PageHeader
        title="Tashqi → Ichki yuklash"
        subtitle="Tashqi ombordagi yuklarni ichki omborga mashinada jo'natish"
        actions={
          <Steps
            steps={[
              { label: 'Omborlar', done: checklist[0].done },
              { label: 'Transport', done: checklist.slice(1, 5).every((item) => item.done) },
              { label: 'Yuklar', done: checklist[7].done },
              { label: 'Hujjatlar', done: checklist[5].done && checklist[6].done },
            ]}
          />
        }
      />

      <Split
        aside={
          <CreateSidePanel
            title="Sig'im va summa"
            warnings={[
              { show: priced.summary.weightOver, tone: 'danger', text: "Og'irlik mashina MAX limitidan oshdi." },
              { show: priced.summary.volumeOver, tone: 'danger', text: 'Hajm mashina MAX limitidan oshdi.' },
              { show: amountMismatch, text: "Summa va yuklar ulushi yig'indisi mos emas." },
            ]}
            summary={[
              {
                label: "Yo'nalish",
                value: (
                  <>
                    {fromWarehouse?.name || '—'} <span className="ui-arrow">→</span> {toWarehouse?.name || '—'}
                  </>
                ),
              },
              { label: 'Mashina', value: form.car_number.trim() ? <Plate>{form.car_number.trim()}</Plate> : '—' },
              {
                label: 'Sanalar',
                value: (
                  <>
                    {form.loading_date || '—'} <span className="ui-arrow">→</span> {form.expected_arrival_date || '—'}
                  </>
                ),
              },
              { label: 'Yuklar', value: `${selectedIds.length} ta` },
              {
                label: 'Jami xarajat',
                value: formatMoneyWithCny(totalCostUsd, totalCostCny),
                hidden: !canViewWarehouseCosts,
              },
            ]}
            checklist={checklist}
            submitLabel="Ortishni tasdiqlash"
            submittingLabel="Yuborilmoqda..."
            submitting={creating}
            submitDisabled={capacityOver}
            onSubmit={handleSubmit}
          >
            <LoadSummaryStrip
              quantity={shippedTotal}
              weightKg={priced.summary.usedWeightKg}
              volumeM3={priced.summary.usedVolumeM3}
              amount={totalCostUsd}
              allocatedAmount={priced.summary.allocatedAmount}
              amountMatches={priced.summary.amountMatches}
              showAmount
              canViewMoney={canViewWarehouseCosts}
            />
            <TruckCapacityMeter
              maxWeightKg={maxWeightKg}
              maxVolumeM3={maxVolumeM3}
              usedWeightKg={priced.summary.usedWeightKg}
              usedVolumeM3={priced.summary.usedVolumeM3}
              weightOver={priced.summary.weightOver}
              volumeOver={priced.summary.volumeOver}
              weightHardLimit
              volumeHardLimit
            />
          </CreateSidePanel>
        }
      >
        <Card title="Yo'nalish va transport" icon="🚚">
          <Fields>
            <Field label="Qayerdan — tashqi ombor" required group>
              <Dropdown
                ariaLabel="Tashqi ombor"
                items={tashqiWarehouses}
                value={fromWarehouseId}
                onChange={setFromWarehouseId}
                placeholder="Tashqi ombor"
                emptyLabel="Tashqi ombor topilmadi"
              />
            </Field>
            <Field label="Qayerga — ichki ombor" required group>
              <Dropdown
                ariaLabel="Ichki ombor"
                items={ichkiWarehouses}
                value={form.to_warehouse_id}
                onChange={(value) => setField('to_warehouse_id', value)}
                placeholder="Ichki ombor"
                emptyLabel="Ichki ombor topilmadi"
              />
            </Field>
            <Field label="Tamojenniy deklarant" group>
              <Dropdown
                ariaLabel="Tamojenniy deklarant"
                items={agents}
                value={form.declarant_agent_id}
                onChange={(value) => setField('declarant_agent_id', value)}
                placeholder="Deklarantni tanlang (ixtiyoriy)"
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
              <GpsDevicePicker value={form.gps_device} onChange={(imei) => setField('gps_device', imei)} />
            </Field>
            <Field label="Mashina turi" group>
              <Segmented
                label="Mashina profili"
                value={form.truck_profile}
                onChange={applyTruckProfileDefaults}
                options={[
                  { value: 'uzb', label: 'Uzb' },
                  { value: 'china', label: 'Xitoy' },
                ]}
              />
            </Field>
            <Field label="Ortilish sanasi" required>
              <input
                type="date"
                className="ui-input"
                value={form.loading_date}
                onChange={(event) => setField('loading_date', event.target.value)}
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
              />
            </Field>
            <Field label="MAX og'irlik (kg)" required>
              <input
                type="number"
                min="1"
                step="any"
                className="ui-input ui-input--num"
                value={form.max_weight_kg}
                onChange={(event) => setField('max_weight_kg', event.target.value)}
              />
            </Field>
            <Field label="MAX hajm (m³)" required>
              <input
                type="number"
                min="0.01"
                step="any"
                className="ui-input ui-input--num"
                value={form.max_volume_m3}
                onChange={(event) => setField('max_volume_m3', event.target.value)}
              />
            </Field>
          </Fields>
        </Card>

        <LoadCargoTable
          rows={tableRows}
          loading={loadingBalance}
          emptyText={fromWarehouseId ? "Ortilishi mumkin bo'lgan yuklar yo'q" : 'Avval tashqi omborni tanlang'}
          selectedIds={selectedIds}
          quantities={shippedQuantities}
          onToggle={toggleCargo}
          onToggleMany={setRowsSelected}
          onQuantityChange={(id, value) => setShippedQuantities((current) => ({ ...current, [id]: value }))}
          pricedById={pricedById}
          pricedCnyById={pricedCnyById}
          canViewMoney={canViewWarehouseCosts}
          extraColumn={{
            header: 'Jami tan',
            render: (row, checked, usd, cny) =>
              canViewWarehouseCosts
                ? formatMoneyWithCny(row.total_cost_usd + (checked ? usd : 0), row.total_cost_cny + (checked ? cny : 0))
                : MONEY_MASK,
          }}
        />

        <div className="ui-cols-2">
          <HarajatlarCard
            canView={canViewWarehouseCosts}
            mask={MONEY_MASK}
            warehouseHint="Tashqi ombor balansiga"
            agentHint="Mijoz balansidan (fura bo'yicha)"
            extraHint="Mijoz balansidan (fura bo'yicha)"
            values={form}
            onChange={(next) => setForm((current) => ({ ...current, ...next }))}
            titles={{
              warehouse: "Ombor to'lovi",
              agent: "Yo'lkira to'lovi (furalarga)",
              extra: "Qo'shimcha to'lovlar (furalarga)",
            }}
            extraRows={[
              {
                title: "Tamojenniy deklarant to'lovi",
                hint: 'Deklarant agent balansiga',
                usd: 'declarant_amount_usd',
                cny: 'declarant_amount_cny',
              },
            ]}
          />
          <div className="ui-stack">
            <FileDropZone
              title="Hujjatlar to'plami"
              icon="📄"
              required
              accept={DOC_ACCEPT}
              files={transportDocs}
              onAdd={(files) => setTransportDocs((current) => [...current, ...files])}
              onRemove={(index) => setTransportDocs((current) => current.filter((_, i) => i !== index))}
            />
            <FileDropZone
              title="Haydovchi hujjatlari"
              icon="🪪"
              required
              accept={DOC_ACCEPT}
              files={driverDocs}
              onAdd={(files) => setDriverDocs((current) => [...current, ...files])}
              onRemove={(index) => setDriverDocs((current) => current.filter((_, i) => i !== index))}
            />
          </div>
        </div>
      </Split>

      <ConfirmDialog
        open={Boolean(validation)}
        title={validation?.title}
        description={validation?.description}
        confirmLabel="OK"
        cancelLabel=""
        onConfirm={() => setValidation(null)}
        onCancel={() => setValidation(null)}
      />
    </Page>
  )
}

export default TransferToIchkiPage
