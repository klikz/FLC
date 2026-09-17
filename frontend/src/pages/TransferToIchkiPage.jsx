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
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import LoadSummaryStrip from '../components/LoadSummaryStrip'
import { buildPricedCargoLines } from '../utils/cargoPricing'
import { formatCnyApproxMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'

function isImageFile(file) {
  return Boolean(file?.type?.startsWith('image/'))
}

function getFileExtensionLabel(name) {
  const dot = String(name).lastIndexOf('.')
  if (dot < 0) return 'FILE'
  return String(name).slice(dot + 1).toUpperCase() || 'FILE'
}

function getAvailableQuantity(item) {
  if (!item) return 0
  if (item.available_quantity != null) {
    return Number(item.available_quantity)
  }
  return Number(item.quantity) || 0
}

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
  const [chinaSettings, setChinaSettings] = useState({
    max_weight_kg: 25000,
    max_volume_m3: 120,
    usd_cny_rate: 7.2,
  })
  const [form, setForm] = useState({
    to_warehouse_id: '',
    agent_id: '',
    car_number: '',
    loading_date: '',
    expected_arrival_date: '',
    driver_name: '',
    truck_profile: 'uzb',
    max_weight_kg: '20000',
    max_volume_m3: '80',
    amount_usd: '',
    extra_costs_usd: '0',
  })
  const [validationDialog, setValidationDialog] = useState({
    open: false,
    title: '',
    description: '',
  })

  const availableItems = useMemo(
    () =>
      balanceItems.filter((item) => {
        const available = getAvailableQuantity(item)
        return available > 0 && item.status === 'omborda'
      }),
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
  const freightUsd = form.amount_usd === '' ? 0 : Number(form.amount_usd)
  const extraCostsUsd = form.extra_costs_usd === '' ? 0 : Number(form.extra_costs_usd)
  const totalCostUsd = freightUsd + extraCostsUsd
  const usdCnyRate = Number(chinaSettings.usd_cny_rate) || 0

  const priced = useMemo(
    () =>
      buildPricedCargoLines({
        selectedItems,
        shippedQuantities,
        maxWeightKg,
        maxVolumeM3,
        totalAmount: totalCostUsd,
      }),
    [selectedItems, shippedQuantities, maxWeightKg, maxVolumeM3, totalCostUsd],
  )

  const amountByBalanceId = useMemo(() => {
    const map = {}
    priced.lines.forEach((line) => {
      map[line.id] = line.amount
    })
    return map
  }, [priced.lines])

  const transportPreviews = useMemo(
    () =>
      transportDocs.map((file) => ({
        file,
        url: isImageFile(file) ? URL.createObjectURL(file) : null,
      })),
    [transportDocs],
  )

  const driverPreviews = useMemo(
    () =>
      driverDocs.map((file) => ({
        file,
        url: isImageFile(file) ? URL.createObjectURL(file) : null,
      })),
    [driverDocs],
  )

  useEffect(() => {
    return () => {
      transportPreviews.forEach((item) => item.url && URL.revokeObjectURL(item.url))
      driverPreviews.forEach((item) => item.url && URL.revokeObjectURL(item.url))
    }
  }, [transportPreviews, driverPreviews])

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

  const appendFiles = (setter, incoming) => {
    const files = Array.from(incoming || [])
    if (files.length === 0) return
    setter((current) => [...current, ...files])
  }

  const removeFileAt = (setter, index) => {
    setter((current) => current.filter((_, i) => i !== index))
  }

  const [dragOverZone, setDragOverZone] = useState('')

  const handleZoneDrop = (event, setter) => {
    event.preventDefault()
    event.stopPropagation()
    setDragOverZone('')
    appendFiles(setter, event.dataTransfer?.files)
  }

  const showValidation = (title, description) => {
    setValidationDialog({ open: true, title, description })
  }

  const toggleCargo = (item) => {
    if (item.has_open_exception) {
      showValidation('Muammo', 'Bu yukda ochiq muammo bor — avval muammoni yoping')
      return
    }
    const available = getAvailableQuantity(item)
    setSelectedIds((current) => {
      if (current.includes(item.id)) {
        setShippedQuantities((qty) => {
          const next = { ...qty }
          delete next[item.id]
          return next
        })
        return current.filter((id) => id !== item.id)
      }
      setShippedQuantities((qty) => ({ ...qty, [item.id]: available }))
      return [...current, item.id]
    })
  }

  const handleSubmit = async () => {
    if (!fromWarehouseId) return showValidation('Ombor', 'Tashqi omborni tanlang')
    if (!form.to_warehouse_id) return showValidation('Ombor', 'Ichki omborni tanlang')
    if (!form.car_number.trim()) return showValidation('Transport', 'Mashina nomerini kiriting')
    if (!form.agent_id) return showValidation('Transport', 'Agentni tanlang')
    if (!form.loading_date) return showValidation('Transport', 'Ortilish sanasini tanlang')
    if (!form.expected_arrival_date) {
      return showValidation('Transport', 'Yetib borish sanasini tanlang')
    }
    if (form.expected_arrival_date < form.loading_date) {
      return showValidation(
        'Transport',
        "Yetib borish sanasi ortilish sanasidan oldin bo'lishi mumkin emas",
      )
    }
    if (!(Number(form.max_weight_kg) > 0) || !(Number(form.max_volume_m3) > 0)) {
      return showValidation('Mashina', 'MAX og‘irlik va hajm musbat bo‘lishi kerak')
    }
    if (transportDocs.length === 0) {
      return showValidation('Hujjatlar', 'Kamida bitta transport hujjatini yuklang')
    }
    if (driverDocs.length === 0) {
      return showValidation('Hujjatlar', 'Kamida bitta haydovchi hujjatini yuklang')
    }
    if (selectedIds.length === 0) {
      return showValidation('Yuk', 'Kamida bitta yukni tanlang')
    }
    if (canViewWarehouseCosts) {
      if (form.amount_usd === '' || Number(form.amount_usd) < 0) {
        return showValidation('Summa', 'Summa to‘g‘ri kiritilmagan')
      }
      if (!priced.summary.amountMatches) {
        return showValidation('Summa', 'Umumiy summa va mahsulotlar yig‘indisi mos emas')
      }
    }
    if (priced.summary.weightOver) {
      return showValidation('Sig‘im', 'Yuk og‘irligi mashina MAX limitidan oshib ketdi')
    }
    if (priced.summary.volumeOver) {
      return showValidation('Sig‘im', 'Yuk hajmi mashina MAX limitidan oshib ketdi')
    }

    const lines = selectedIds.map((id) => {
      const item = availableItems.find((row) => row.id === id)
      const available = getAvailableQuantity(item)
      const shipped = Number(shippedQuantities[id]) || 0
      return {
        balance_item_id: id,
        shipped_quantity: shipped,
        amount_usd: canViewWarehouseCosts ? Number(amountByBalanceId[id] || 0) : 0,
        available,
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
      const selectedAgent = agents.find((item) => String(item.id) === String(form.agent_id))
      const transfer = await createWarehouseTransfer({
        from_warehouse_id: Number(fromWarehouseId),
        to_warehouse_id: Number(form.to_warehouse_id),
        agent_id: Number(form.agent_id),
        car_number: form.car_number.trim(),
        loading_date: form.loading_date,
        expected_arrival_date: form.expected_arrival_date,
        driver_name: selectedAgent?.name || form.driver_name.trim(),
        truck_profile: form.truck_profile,
        max_weight_kg: Number(form.max_weight_kg),
        max_volume_m3: Number(form.max_volume_m3),
        amount_usd: canViewWarehouseCosts ? Number(form.amount_usd) || 0 : 0,
        extra_costs_usd: canViewWarehouseCosts
          ? form.extra_costs_usd === ''
            ? 0
            : Number(form.extra_costs_usd)
          : 0,
        usd_cny_rate: usdCnyRate,
        lines: lines.map(({ balance_item_id, shipped_quantity, amount_usd }) => ({
          balance_item_id,
          shipped_quantity,
          amount_usd,
        })),
      })
      if (transportDocs.length > 0) {
        await uploadWarehouseTransferFiles(transfer.id, 'transport_docs', transportDocs)
      }
      if (driverDocs.length > 0) {
        await uploadWarehouseTransferFiles(transfer.id, 'driver_docs', driverDocs)
      }
      navigate(`/ombor/balans?warehouse_id=${fromWarehouseId}`)
    } catch {
      // toast
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="content-card content-card--fill transfer-to-ichki-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Yuklash</h1>
          <p>Tashqi → ichki ortish · mashina sig&apos;imi va tan narx</p>
        </div>
        <button
          type="button"
          className="primary-button"
          disabled={creating || priced.summary.weightOver || priced.summary.volumeOver}
          onClick={handleSubmit}
        >
          {creating ? 'Yuborilmoqda...' : 'Ortishni tasdiqlash'}
        </button>
      </div>

      <form className="zayavka-form zayavka-form--compact" onSubmit={(e) => e.preventDefault()}>
        <div className="create-layout">
          <div className="zayavka-form__main create-layout__main">
            <div className="zayavka-form__section">
              <div className="transfer-inline-row">
                <span className="transfer-inline-row__title">Omborlar</span>
                <select
                  aria-label="Tashqi ombor"
                  value={fromWarehouseId}
                  onChange={(event) => setFromWarehouseId(event.target.value)}
                  required
                >
                  <option value="" disabled>
                    Tashqi ombor
                  </option>
                  {tashqiWarehouses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Ichki ombor"
                  value={form.to_warehouse_id}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      to_warehouse_id: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="" disabled>
                    Ichki ombor
                  </option>
                  {ichkiWarehouses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="zayavka-form__section">
              <div className="form-stack">
                <div className="transfer-inline-row">
                  <span className="transfer-inline-row__title">Transport</span>
                  <input
                    aria-label="Mashina nomeri"
                    placeholder="Mashina nomeri"
                    value={form.car_number}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, car_number: event.target.value }))
                    }
                    required
                  />
                  <select
                    aria-label="Agent"
                    value={form.agent_id}
                    onChange={(event) => {
                      const selected = agents.find(
                        (item) => String(item.id) === String(event.target.value),
                      )
                      setForm((current) => ({
                        ...current,
                        agent_id: event.target.value,
                        driver_name: selected?.name || '',
                      }))
                    }}
                    required
                  >
                    <option value="" disabled>
                      Agent
                    </option>
                    {agents.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="transfer-inline-row">
                  <span className="transfer-inline-row__title" aria-hidden="true" />
                  <label className="transfer-inline-field">
                    <span className="transfer-inline-field__prefix">Ort.</span>
                    <input
                      type="date"
                      aria-label="Ortilish sanasi"
                      title="Ortilish sanasi"
                      value={form.loading_date}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, loading_date: event.target.value }))
                      }
                      required
                    />
                  </label>
                  <label className="transfer-inline-field">
                    <span className="transfer-inline-field__prefix">Yetib</span>
                    <input
                      type="date"
                      aria-label="Yetib borish sanasi"
                      title="Yetib borish sanasi"
                      value={form.expected_arrival_date}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          expected_arrival_date: event.target.value,
                        }))
                      }
                      min={form.loading_date || undefined}
                      required
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="zayavka-form__section">
              <div className="transfer-inline-row transfer-inline-row--3">
                <span className="transfer-inline-row__title">Mashina</span>
                <select
                  aria-label="Mashina profili"
                  value={form.truck_profile}
                  onChange={(event) => applyTruckProfileDefaults(event.target.value)}
                >
                  <option value="uzb">Uzb yuk mashinasi</option>
                  <option value="china">Xitoy yuk mashinasi</option>
                </select>
                <input
                  type="number"
                  min="1"
                  step="any"
                  aria-label="MAX og'irlik (kg)"
                  placeholder="MAX kg"
                  value={form.max_weight_kg}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      max_weight_kg: event.target.value,
                    }))
                  }
                  required
                />
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  aria-label="MAX hajm (m³)"
                  placeholder="MAX m³"
                  value={form.max_volume_m3}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      max_volume_m3: event.target.value,
                    }))
                  }
                  required
                />
              </div>
            </div>

            <div className="zayavka-form__section">
              <div className="transfer-inline-row transfer-inline-row--summa">
                <span className="transfer-inline-row__title">Summa</span>
                <label className="transfer-inline-field transfer-inline-field--stack">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label="Summa ($)"
                    placeholder={canViewWarehouseCosts ? 'Summa ($)' : MONEY_MASK}
                    value={canViewWarehouseCosts ? form.amount_usd : ''}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, amount_usd: event.target.value }))
                    }
                    required={canViewWarehouseCosts}
                    disabled={!canViewWarehouseCosts}
                  />
                  {canViewWarehouseCosts && form.amount_usd !== '' && usdCnyRate > 0 ? (
                    <span className="zayavka-form__hint">
                      {formatCnyApproxMasked(form.amount_usd, usdCnyRate, true)}
                    </span>
                  ) : (
                    <span className="zayavka-form__hint transfer-inline-field__hint-spacer">
                      {canViewWarehouseCosts ? '\u00a0' : MONEY_MASK}
                    </span>
                  )}
                </label>
                <label className="transfer-inline-field transfer-inline-field--stack">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label="Qo'shimcha xarajatlar ($)"
                    placeholder={canViewWarehouseCosts ? "Qo'shimcha ($)" : MONEY_MASK}
                    value={canViewWarehouseCosts ? form.extra_costs_usd : ''}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        extra_costs_usd: event.target.value,
                      }))
                    }
                    disabled={!canViewWarehouseCosts}
                  />
                  {canViewWarehouseCosts && form.extra_costs_usd !== '' && usdCnyRate > 0 ? (
                    <span className="zayavka-form__hint">
                      {formatCnyApproxMasked(form.extra_costs_usd, usdCnyRate, true)}
                    </span>
                  ) : (
                    <span className="zayavka-form__hint">
                      {canViewWarehouseCosts ? "Tan narxga qo'shiladi" : MONEY_MASK}
                    </span>
                  )}
                </label>
              </div>
            </div>

            <div className="zayavka-form__section">
              <h2 className="section-subtitle">Hujjatlar</h2>
              <div className="transfer-upload-grid">
                <div className="transfer-upload-card">
                  <div
                    className={`transfer-upload-zone ${dragOverZone === 'transport' ? 'is-dragover' : ''}`}
                    onDragEnter={(event) => {
                      event.preventDefault()
                      setDragOverZone('transport')
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDragLeave={() => setDragOverZone('')}
                    onDrop={(event) => handleZoneDrop(event, setTransportDocs)}
                  >
                    <div className="transfer-upload-zone__title">Transport hujjatlari</div>
                    <div className="transfer-upload-zone__hint">
                      Bosib tanlang yoki fayllarni shu yerga tashlang
                    </div>
                    <input
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx"
                      onChange={(event) => {
                        appendFiles(setTransportDocs, event.target.files)
                        event.target.value = ''
                      }}
                    />
                  </div>
                  {transportPreviews.length > 0 && (
                    <div className="transfer-upload-chips">
                      {transportPreviews.map((item, index) => (
                        <div
                          key={`transport-${item.file.name}-${index}`}
                          className="transfer-upload-chip"
                        >
                          <span title={item.file.name}>{item.file.name}</span>
                          <button
                            type="button"
                            aria-label="O‘chirish"
                            onClick={() => removeFileAt(setTransportDocs, index)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="transfer-upload-card">
                  <div
                    className={`transfer-upload-zone ${dragOverZone === 'driver' ? 'is-dragover' : ''}`}
                    onDragEnter={(event) => {
                      event.preventDefault()
                      setDragOverZone('driver')
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDragLeave={() => setDragOverZone('')}
                    onDrop={(event) => handleZoneDrop(event, setDriverDocs)}
                  >
                    <div className="transfer-upload-zone__title">Haydovchi hujjatlari</div>
                    <div className="transfer-upload-zone__hint">
                      Bosib tanlang yoki fayllarni shu yerga tashlang
                    </div>
                    <input
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx"
                      onChange={(event) => {
                        appendFiles(setDriverDocs, event.target.files)
                        event.target.value = ''
                      }}
                    />
                  </div>
                  {driverPreviews.length > 0 && (
                    <div className="transfer-upload-chips">
                      {driverPreviews.map((item, index) => (
                        <div
                          key={`driver-${item.file.name}-${index}`}
                          className="transfer-upload-chip"
                        >
                          <span title={item.file.name}>{item.file.name}</span>
                          <button
                            type="button"
                            aria-label="O‘chirish"
                            onClick={() => removeFileAt(setDriverDocs, index)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <aside className="zayavka-form__section create-summary-panel">
            <h2>Sig&apos;im va summa</h2>
            <LoadSummaryStrip
              quantity={priced.lines.reduce((sum, item) => sum + item.shipped, 0)}
              weightKg={priced.summary.usedWeightKg}
              volumeM3={priced.summary.usedVolumeM3}
              amount={totalCostUsd}
              allocatedAmount={priced.summary.allocatedAmount}
              amountMatches={priced.summary.amountMatches}
              showAmount
              canViewMoney={canViewWarehouseCosts}
              usdCnyRate={usdCnyRate}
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
          </aside>
        </div>

        <div className="zayavka-form__section">
          <h2 className="section-subtitle">Ortiladigan yuklar</h2>
          {!fromWarehouseId && (
            <p className="content-message">Avval tashqi omborni tanlang</p>
          )}
          {fromWarehouseId && loadingBalance && (
            <p className="content-message">Yuklanmoqda...</p>
          )}
          {fromWarehouseId && !loadingBalance && availableItems.length === 0 && (
            <p className="content-message">Ortilishi mumkin bo&apos;lgan yuklar yo&apos;q</p>
          )}
          {fromWarehouseId && !loadingBalance && availableItems.length > 0 && (
            <div className="table-wrap">
              <table className="data-table cargo-items-table--compact">
                <thead>
                  <tr>
                    <th />
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Mavjud</th>
                    <th>Ortiladi</th>
                    <th>kg</th>
                    <th>m³</th>
                    <th>CW</th>
                    <th>$</th>
                    <th>Jami tan</th>
                  </tr>
                </thead>
                <tbody>
                  {availableItems.map((item) => {
                    const available = getAvailableQuantity(item)
                    const blocked = Boolean(item.has_open_exception)
                    const checked = !blocked && selectedIds.includes(item.id)
                    const pricedLine = priced.lines.find((line) => line.id === item.id)
                    const shipped = Number(shippedQuantities[item.id] ?? available)
                    const planned =
                      Number(item.planned_quantity) || Number(item.quantity) || 0
                    const ratio = planned > 0 ? shipped / planned : 0
                    return (
                      <tr
                        key={item.id}
                        className={
                          blocked
                            ? 'data-table__row--exception'
                            : checked
                              ? 'data-table__row--loaded'
                              : ''
                        }
                      >
                        <td>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={blocked}
                            onChange={() => toggleCargo(item)}
                          />
                        </td>
                        <td>
                          #{item.zayavka_id} {item.zayavka_name || ''}
                        </td>
                        <td>
                          {item.name}
                          {item.model ? ` · ${item.model}` : ''}
                        </td>
                        <td>{available}</td>
                        <td>
                          <input
                            type="number"
                            min="0.01"
                            max={available}
                            step="any"
                            disabled={!checked || blocked}
                            value={checked ? shippedQuantities[item.id] ?? '' : ''}
                            onChange={(event) =>
                              setShippedQuantities((current) => ({
                                ...current,
                                [item.id]: event.target.value,
                              }))
                            }
                          />
                        </td>
                        <td>
                          {checked ? ((Number(item.weight) || 0) * ratio).toFixed(1) : '—'}
                        </td>
                        <td>
                          {checked
                            ? ((Number(item.volume_m3) || 0) * ratio).toFixed(2)
                            : '—'}
                        </td>
                        <td>{pricedLine ? pricedLine.cw.toFixed(3) : '—'}</td>
                        <td>
                          {canViewWarehouseCosts
                            ? pricedLine
                              ? pricedLine.amount.toFixed(2)
                              : '—'
                            : MONEY_MASK}
                        </td>
                        <td>
                          {formatUsdMasked(
                            (Number(item.total_cost_usd) || 0) +
                              (pricedLine ? pricedLine.amount : 0),
                            canViewWarehouseCosts,
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={validationDialog.open}
        title={validationDialog.title}
        description={validationDialog.description}
        confirmLabel="OK"
        cancelLabel=""
        onConfirm={() => setValidationDialog((current) => ({ ...current, open: false }))}
        onCancel={() => setValidationDialog((current) => ({ ...current, open: false }))}
      />
    </section>
  )
}

export default TransferToIchkiPage
