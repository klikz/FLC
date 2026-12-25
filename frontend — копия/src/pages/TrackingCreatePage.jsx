import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  createTracking,
  fetchAgents,
  fetchChinaTruckSettings,
  fetchWarehouses,
  fetchZayavkasForTracking,
  fetchZayavka,
  uploadTrackingFiles,
} from '../services/api'
import ConfirmDialog from '../components/ConfirmDialog'
import HarajatlarCard from '../components/HarajatlarCard'
import TruckCapacityMeter from '../components/TruckCapacityMeter'
import LoadSummaryStrip from '../components/LoadSummaryStrip'
import ZayavkaMultiPicker from '../components/ZayavkaMultiPicker'
import { buildPricedCargoLines } from '../utils/cargoPricing'
import { formatMoneyWithCny } from '../utils/agentReport'
import { MONEY_MASK } from '../utils/money'

function getFileExtensionLabel(name) {
  const dot = String(name).lastIndexOf('.')
  if (dot < 0) return 'FILE'
  return String(name).slice(dot + 1).toUpperCase() || 'FILE'
}

function isImageFile(file) {
  return Boolean(file?.type?.startsWith('image/'))
}

function getRemainingQuantity(item) {
  return Number(item?.remaining_quantity ?? item?.quantity) || 0
}

function TrackingCreatePage() {
  const navigate = useNavigate()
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
  const [carPhotos, setCarPhotos] = useState([])
  const [extraDocs, setExtraDocs] = useState([])
  const [form, setForm] = useState({
    warehouse_id: '',
    agent_id: '',
    loading_date: '',
    expected_arrival_date: '',
    car_number: '',
    amount_usd: '',
    amount_cny: '',
    agent_amount_usd: '',
    agent_amount_cny: '',
    extra_costs_usd: '',
    extra_costs_cny: '',
  })
  const [validationDialog, setValidationDialog] = useState({
    open: false,
    title: '',
    description: '',
  })

  const availableCargo = useMemo(() => {
    const rows = []
    selectedZayavkaIds.forEach((zayavkaId) => {
      const zayavka = zayavkas.find((item) => Number(item.id) === Number(zayavkaId))
      const items = cargoByZayavka[zayavkaId] || []
      items
        .filter((item) => getRemainingQuantity(item) > 0)
        .forEach((item) => {
          rows.push({
            ...item,
            zayavka_id: Number(zayavkaId),
            zayavka_name: zayavka?.general_name || '',
          })
        })
    })
    return rows
  }, [cargoByZayavka, selectedZayavkaIds, zayavkas])

  const selectedItems = useMemo(
    () => availableCargo.filter((item) => selectedCargoIds.includes(item.id)),
    [availableCargo, selectedCargoIds],
  )

  const freightUsd = form.amount_usd === '' ? 0 : Number(form.amount_usd)
  const freightCny = form.amount_cny === '' ? 0 : Number(form.amount_cny)
  const agentUsd = form.agent_amount_usd === '' ? 0 : Number(form.agent_amount_usd)
  const agentCny = form.agent_amount_cny === '' ? 0 : Number(form.agent_amount_cny)
  const extraCostsUsd = form.extra_costs_usd === '' ? 0 : Number(form.extra_costs_usd)
  const extraCostsCny = form.extra_costs_cny === '' ? 0 : Number(form.extra_costs_cny)
  const totalCostUsd = freightUsd + agentUsd + extraCostsUsd
  const totalCostCny = freightCny + agentCny + extraCostsCny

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

  const amountByCargoId = useMemo(() => {
    const map = {}
    priced.lines.forEach((line) => {
      map[line.id] = line.amount
    })
    return map
  }, [priced.lines])

  const amountCnyByCargoId = useMemo(() => {
    const map = {}
    pricedCny.lines.forEach((line) => {
      map[line.id] = line.amount
    })
    return map
  }, [pricedCny.lines])

  const carPhotoPreviews = useMemo(
    () => carPhotos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [carPhotos],
  )
  const extraDocPreviews = useMemo(
    () =>
      extraDocs.map((file) => ({
        file,
        url: isImageFile(file) ? URL.createObjectURL(file) : null,
      })),
    [extraDocs],
  )

  useEffect(() => {
    return () => carPhotoPreviews.forEach((item) => URL.revokeObjectURL(item.url))
  }, [carPhotoPreviews])

  useEffect(() => {
    return () => {
      extraDocPreviews.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url)
      })
    }
  }, [extraDocPreviews])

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
            return [id, data?.cargo_items || []]
          }),
        )
        if (!active) return
        setCargoByZayavka(Object.fromEntries(pairs))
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

  useEffect(() => {
    const allowed = new Set(availableCargo.map((item) => item.id))
    setSelectedCargoIds((current) => current.filter((id) => allowed.has(id)))
    setShippedQuantities((current) => {
      const next = {}
      Object.entries(current).forEach(([id, value]) => {
        if (allowed.has(Number(id))) next[id] = value
      })
      return next
    })
  }, [availableCargo])

  const showValidationDialog = (description) => {
    setValidationDialog({
      open: true,
      title: 'Maʼlumotlarni tekshiring',
      description,
    })
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const toggleCargo = (id, plannedQuantity) => {
    setSelectedCargoIds((current) => {
      if (current.includes(id)) {
        setShippedQuantities((quantities) => {
          const next = { ...quantities }
          delete next[id]
          return next
        })
        return current.filter((item) => item !== id)
      }
      setShippedQuantities((quantities) => ({
        ...quantities,
        [id]: plannedQuantity,
      }))
      return [...current, id]
    })
  }

  const handleShippedChange = (id, value) => {
    setShippedQuantities((current) => ({ ...current, [id]: value }))
  }

  const handleSelectedZayavkasChange = (ids) => {
    setSelectedZayavkaIds(ids)
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    if (selectedZayavkaIds.length === 0) {
      return showValidationDialog('Kamida bitta zayavka tanlang.')
    }
    if (!form.warehouse_id || !form.agent_id) {
      return showValidationDialog('Ombor va agent tanlanishi shart.')
    }
    if (!form.loading_date || !form.expected_arrival_date || !form.car_number.trim()) {
      return showValidationDialog('Sanalar va fura nomeri to‘ldirilishi shart.')
    }
    if (canViewTrackingAmounts) {
      if (totalCostUsd > 0 && !priced.summary.amountMatches) {
        return showValidationDialog('USD summa va mahsulotlar yig‘indisi mos emas.')
      }
      if (totalCostCny > 0 && !pricedCny.summary.amountMatches) {
        return showValidationDialog('CNY summa va mahsulotlar yig‘indisi mos emas.')
      }
    }

    if (selectedCargoIds.length === 0) {
      return showValidationDialog('Kamida bitta yuk tanlang.')
    }
    if (priced.summary.weightOver) {
      return showValidationDialog('Yuk og‘irligi mashina limitidan oshib ketdi.')
    }

    const cargoItemsPayload = selectedCargoIds.map((id) => {
      const shippedQuantity = Number(shippedQuantities[id])
      return {
        cargo_item_id: id,
        shipped_quantity: shippedQuantity,
        amount_usd: canViewTrackingAmounts ? Number(amountByCargoId[id] || 0) : 0,
        amount_cny: canViewTrackingAmounts ? Number(amountCnyByCargoId[id] || 0) : 0,
      }
    })

    if (!cargoItemsPayload.some((item) => item.shipped_quantity > 0)) {
      return showValidationDialog('Kamida bitta yuk uchun ortilgan miqdor kiriting.')
    }
    for (const item of cargoItemsPayload) {
      const cargo = availableCargo.find((row) => row.id === item.cargo_item_id)
      if (item.shipped_quantity > getRemainingQuantity(cargo)) {
        return showValidationDialog('Ortilgan miqdor qolgan miqdordan oshmasligi kerak.')
      }
    }

    setCreating(true)
    try {
      const num = (v) => (v === '' || v == null ? 0 : Number(v) || 0)
      const payload = {
        warehouse_id: Number(form.warehouse_id),
        agent_id: Number(form.agent_id),
        loading_date: form.loading_date,
        expected_arrival_date: form.expected_arrival_date,
        car_number: form.car_number.trim(),
        amount_usd: canViewTrackingAmounts ? num(form.amount_usd) : 0,
        amount_cny: canViewTrackingAmounts ? num(form.amount_cny) : 0,
        extra_costs_usd: canViewTrackingAmounts ? num(form.extra_costs_usd) : 0,
        extra_costs_cny: canViewTrackingAmounts ? num(form.extra_costs_cny) : 0,
        agent_amount_usd: canViewTrackingAmounts ? num(form.agent_amount_usd) : 0,
        agent_amount_cny: canViewTrackingAmounts ? num(form.agent_amount_cny) : 0,
        cargo_items: cargoItemsPayload,
      }
      if (selectedZayavkaIds.length === 1) {
        payload.zayavka_id = Number(selectedZayavkaIds[0])
      }

      const tracking = await createTracking(payload)
      if (carPhotos.length > 0) {
        await uploadTrackingFiles(tracking.id, 'car_photos', carPhotos)
      }
      if (extraDocs.length > 0) {
        await uploadTrackingFiles(tracking.id, 'extra_docs', extraDocs)
      }
      navigate(`/tracking/${tracking.id}`)
    } catch {
      // toast
    } finally {
      setCreating(false)
    }
  }

  const toggleZayavkaGroup = (rows) => {
    const allChecked = rows.every((row) => selectedCargoIds.includes(row.id))
    const ids = new Set(rows.map((row) => row.id))
    if (allChecked) {
      setSelectedCargoIds((current) => current.filter((id) => !ids.has(id)))
      setShippedQuantities((current) => {
        const next = { ...current }
        rows.forEach((row) => delete next[row.id])
        return next
      })
      return
    }
    setSelectedCargoIds((current) => [...current, ...rows.map((row) => row.id).filter((id) => !current.includes(id))])
    setShippedQuantities((current) => {
      const next = { ...current }
      rows.forEach((row) => {
        if (next[row.id] === undefined) next[row.id] = getRemainingQuantity(row)
      })
      return next
    })
  }

  const cargoGroups = useMemo(() => {
    const groups = []
    availableCargo.forEach((item) => {
      let group = groups.find((entry) => entry.zayavkaId === item.zayavka_id)
      if (!group) {
        group = { zayavkaId: item.zayavka_id, zayavkaName: item.zayavka_name, rows: [] }
        groups.push(group)
      }
      group.rows.push(item)
    })
    return groups
  }, [availableCargo])

  const tripDays = useMemo(() => {
    if (!form.loading_date || !form.expected_arrival_date) return null
    const start = Date.parse(`${form.loading_date}T00:00:00Z`)
    const end = Date.parse(`${form.expected_arrival_date}T00:00:00Z`)
    if (Number.isNaN(start) || Number.isNaN(end)) return null
    return Math.round((end - start) / 86400000)
  }, [form.loading_date, form.expected_arrival_date])

  const selectedWarehouse = warehouses.find((item) => String(item.id) === String(form.warehouse_id))
  const selectedAgent = agents.find((item) => String(item.id) === String(form.agent_id))
  const shippedTotal = priced.lines.reduce((sum, item) => sum + item.shipped, 0)
  const amountMismatch =
    canViewTrackingAmounts &&
    ((totalCostUsd > 0 && !priced.summary.amountMatches) ||
      (totalCostCny > 0 && !pricedCny.summary.amountMatches))

  const checklist = [
    { label: 'Ombor va agent', done: Boolean(form.warehouse_id && form.agent_id) },
    { label: 'Mashina raqami', done: Boolean(form.car_number.trim()) },
    { label: 'Ortilish va yetib borish sanasi', done: Boolean(form.loading_date && form.expected_arrival_date) },
    { label: 'Zayavka tanlangan', done: selectedZayavkaIds.length > 0 },
    { label: 'Yuk tanlangan', done: shippedTotal > 0 },
    { label: "Og'irlik limit ichida", done: !priced.summary.weightOver },
  ]
  const steps = [
    { label: 'Mashina', done: checklist[0].done && checklist[1].done && checklist[2].done },
    { label: 'Yuklar', done: checklist[3].done && checklist[4].done },
    { label: 'Xarajatlar', done: canViewTrackingAmounts ? totalCostUsd + totalCostCny > 0 && !amountMismatch : true },
    { label: 'Hujjatlar', done: carPhotos.length + extraDocs.length > 0 },
  ]

  return (
    <section className="content-card content-card--fill tracking-create-page zv-page tr-page">
      <div className="zv-hero">
        <div>
          <h1>Tracking yaratish</h1>
          <p>Bir yoki bir nechta zayavka yuklarini mashinaga ortish</p>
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

      <form id="tracking-create-form" className="zayavka-form zv-layout" onSubmit={handleCreate}>
        <div className="zv-main">
          <div className="zv-card">
            <div className="zv-card__head">
              <h2>🚚 Mashina va yo&apos;nalish</h2>
            </div>

            <div className="zv-field-group">
              <span className="zv-field-group__label">
                Tashqi ombor<em className="zv-required">*</em>
              </span>
              <OptionChips
                items={warehouses}
                value={form.warehouse_id}
                emptyLabel="Tashqi ombor topilmadi"
                onSelect={(value) => setForm((current) => ({ ...current, warehouse_id: value }))}
              />
            </div>

            <div className="zv-field-group">
              <span className="zv-field-group__label">
                Agent<em className="zv-required">*</em>
              </span>
              <OptionChips
                items={agents}
                value={form.agent_id}
                emptyLabel="Agent topilmadi"
                onSelect={(value) => setForm((current) => ({ ...current, agent_id: value }))}
              />
            </div>

            <div className="zv-field-group">
              <span className="zv-field-group__label">Transport</span>
              <div className="zv-grid-3">
                <label>
                  <span>
                    Fura nomeri<em className="zv-required">*</em>
                  </span>
                  <input
                    name="car_number"
                    value={form.car_number}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, car_number: event.target.value.toUpperCase() }))
                    }
                    placeholder="01 A 123 BC"
                    autoComplete="off"
                    required
                  />
                </label>
                <label>
                  <span>
                    Ortilish sanasi<em className="zv-required">*</em>
                  </span>
                  <input
                    type="date"
                    name="loading_date"
                    value={form.loading_date}
                    onChange={handleFormChange}
                    required
                  />
                </label>
                <label>
                  <span>
                    Yetib borish sanasi<em className="zv-required">*</em>
                  </span>
                  <input
                    type="date"
                    name="expected_arrival_date"
                    value={form.expected_arrival_date}
                    onChange={handleFormChange}
                    min={form.loading_date || undefined}
                    required
                  />
                  {tripDays !== null && (
                    <small className={tripDays < 0 ? 'tr-rejected' : 'zv-hint'}>
                      {tripDays < 0 ? 'Ortilish sanasidan oldin bo‘lishi mumkin emas' : `Yo‘l: ${tripDays} kun`}
                    </small>
                  )}
                </label>
              </div>
            </div>
          </div>

          <div className="zv-card">
            <div className="zv-card__head">
              <h2>
                📦 Zayavkalar <span className="zv-count">{selectedZayavkaIds.length}</span>
              </h2>
            </div>
            <ZayavkaMultiPicker
              zayavkas={zayavkas}
              selectedIds={selectedZayavkaIds}
              onChange={handleSelectedZayavkasChange}
            />
          </div>

          <div className="zv-card">
            <div className="zv-card__head">
              <h2>
                Ortiladigan yuklar <span className="zv-count">{selectedCargoIds.length}</span>
              </h2>
              {availableCargo.length > 0 && (
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => toggleZayavkaGroup(availableCargo)}
                >
                  {availableCargo.every((row) => selectedCargoIds.includes(row.id))
                    ? 'Hammasini bekor qilish'
                    : 'Hammasini tanlash'}
                </button>
              )}
            </div>
            {loadingCargo && (
              <div className="zv-skeleton">
                <div className="zv-skeleton__bar" />
                <div className="zv-skeleton__bar" />
              </div>
            )}
            {!loadingCargo && selectedZayavkaIds.length === 0 && (
              <div className="zv-empty">Yuqoridan zayavka tanlang — uning ortilmagan yuklari shu yerda chiqadi</div>
            )}
            {!loadingCargo && selectedZayavkaIds.length > 0 && availableCargo.length === 0 && (
              <div className="zv-empty">Tanlangan zayavkalarda ortilmagan yuk qolmagan</div>
            )}
            {!loadingCargo && availableCargo.length > 0 && (
              <div className="table-wrap">
                <table className="data-table tc-table">
                  <thead>
                    <tr>
                      <th className="chiqim-table__check" aria-label="Tanlash" />
                      <th>Yuk</th>
                      <th className="zv-cargo-table__num">Qolgan</th>
                      <th className="tc-table__qty">Ortiladi</th>
                      <th className="zv-cargo-table__num">kg · m³</th>
                      <th className="zv-cargo-table__num">CW</th>
                      <th className="zv-cargo-table__num">Ulush</th>
                    </tr>
                  </thead>
                  {cargoGroups.map((group) => {
                    const groupChecked = group.rows.every((row) => selectedCargoIds.includes(row.id))
                    const groupSome = group.rows.some((row) => selectedCargoIds.includes(row.id))
                    return (
                      <tbody key={group.zayavkaId}>
                        <tr className="tc-group">
                          <td className="chiqim-table__check">
                            <input
                              type="checkbox"
                              checked={groupChecked}
                              ref={(node) => {
                                if (node) node.indeterminate = groupSome && !groupChecked
                              }}
                              onChange={() => toggleZayavkaGroup(group.rows)}
                              aria-label={`Zayavka #${group.zayavkaId} yuklarini tanlash`}
                            />
                          </td>
                          <td colSpan={6}>
                            <strong>
                              Zayavka #{group.zayavkaId} {group.zayavkaName}
                            </strong>
                            <span className="zv-muted"> · {group.rows.length} ta yuk</span>
                          </td>
                        </tr>
                        {group.rows.map((item) => {
                          const checked = selectedCargoIds.includes(item.id)
                          const pricedLine = priced.lines.find((line) => line.id === item.id)
                          const pricedCnyLine = pricedCny.lines.find((line) => line.id === item.id)
                          const shipped = Number(shippedQuantities[item.id] ?? item.quantity)
                          const ratio = item.quantity > 0 ? shipped / item.quantity : 0
                          const remaining = getRemainingQuantity(item)
                          const over = checked && shipped > remaining
                          return (
                            <tr
                              key={item.id}
                              className={`chiqim-table__row${checked ? ' is-selected' : ''}`}
                              onClick={() => toggleCargo(item.id, remaining)}
                            >
                              <td className="chiqim-table__check">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleCargo(item.id, remaining)}
                                  onClick={(event) => event.stopPropagation()}
                                  aria-label={`${item.name} tanlash`}
                                />
                              </td>
                              <td>
                                <div className="zv-cell-stack">
                                  <strong>{item.name}</strong>
                                  {item.model && <small>{item.model}</small>}
                                </div>
                              </td>
                              <td className="zv-cargo-table__num">
                                {remaining}
                                {remaining < item.quantity && (
                                  <small className="zv-muted"> / {item.quantity}</small>
                                )}
                              </td>
                              <td className="tc-table__qty" onClick={(event) => event.stopPropagation()}>
                                {checked ? (
                                  <div className="chiqim-qty">
                                    <input
                                      type="number"
                                      min="0"
                                      max={remaining}
                                      step="any"
                                      value={shippedQuantities[item.id] ?? ''}
                                      className={over ? 'is-invalid' : undefined}
                                      onChange={(event) => handleShippedChange(item.id, event.target.value)}
                                      aria-label={`${item.name} ortiladigan miqdor`}
                                    />
                                    {over && <span className="chiqim-qty__error">Maks. {remaining}</span>}
                                  </div>
                                ) : (
                                  <span className="chiqim-qty__placeholder">—</span>
                                )}
                              </td>
                              <td className="zv-cargo-table__num">
                                {checked ? (
                                  <div className="zv-cell-stack zv-cell-stack--end">
                                    <span>{((item.weight || 0) * ratio).toFixed(1)} kg</span>
                                    <small>{((item.volume_m3 || 0) * ratio).toFixed(2)} m³</small>
                                  </div>
                                ) : (
                                  <span className="zv-muted">—</span>
                                )}
                              </td>
                              <td className="zv-cargo-table__num">
                                {pricedLine ? pricedLine.cw.toFixed(3) : <span className="zv-muted">—</span>}
                              </td>
                              <td className="zv-cargo-table__num">
                                {checked && canViewTrackingAmounts
                                  ? formatMoneyWithCny(pricedLine?.amount || 0, pricedCnyLine?.amount || 0)
                                  : checked
                                    ? MONEY_MASK
                                    : <span className="zv-muted">—</span>}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    )
                  })}
                </table>
              </div>
            )}
          </div>

          <div className="tc-costs">
            <HarajatlarCard
              canView={canViewTrackingAmounts}
              mask={MONEY_MASK}
              values={{
                amount_usd: form.amount_usd,
                amount_cny: form.amount_cny,
                agent_amount_usd: form.agent_amount_usd,
                agent_amount_cny: form.agent_amount_cny,
                extra_costs_usd: form.extra_costs_usd,
                extra_costs_cny: form.extra_costs_cny,
              }}
              onChange={(next) => setForm((current) => ({ ...current, ...next }))}
            />
          </div>

          <div className="tr-files">
            <FileDropZone
              icon="📷"
              title="Mashina rasmlari"
              hint="Rasmlarni tanlang yoki shu yerga tashlang"
              accept="image/*"
              previews={carPhotoPreviews}
              onAdd={(files) => setCarPhotos((current) => [...current, ...files.filter(isImageFile)])}
              onRemove={(index) => setCarPhotos((current) => current.filter((_, i) => i !== index))}
            />
            <FileDropZone
              icon="📄"
              title="Qo'shimcha hujjatlar"
              hint="PDF, rasm yoki boshqa fayllar"
              previews={extraDocPreviews}
              onAdd={(files) => setExtraDocs((current) => [...current, ...files])}
              onRemove={(index) => setExtraDocs((current) => current.filter((_, i) => i !== index))}
            />
          </div>
        </div>

        <aside className="zv-side">
          <div className="zv-card zv-card--accent">
            <div className="zv-card__head">
              <h2>Mashina sig&apos;imi</h2>
            </div>
            <LoadSummaryStrip
              quantity={shippedTotal}
              weightKg={priced.summary.usedWeightKg}
              volumeM3={priced.summary.usedVolumeM3}
              amount={totalCostUsd}
              allocatedAmount={priced.summary.allocatedAmount}
              amountMatches={priced.summary.amountMatches}
              showAmount
              canViewMoney={canViewTrackingAmounts}
              usdCnyRate={0}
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
            {priced.summary.weightOver && (
              <p className="zv-banner zv-banner--error">Og&apos;irlik mashina limitidan oshdi — yuklarni kamaytiring.</p>
            )}
            {amountMismatch && (
              <p className="zv-banner zv-banner--warn">Summa va yuklar ulushi yig&apos;indisi mos emas.</p>
            )}

            <dl className="zv-summary">
              <div>
                <dt>Mashina</dt>
                <dd>
                  {form.car_number.trim() ? (
                    <span className="chiqim-plate">{form.car_number.trim()}</span>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt>Yo&apos;nalish</dt>
                <dd>
                  {selectedAgent?.name || '—'} <span className="zv-arrow">→</span>{' '}
                  {selectedWarehouse?.name || '—'}
                </dd>
              </div>
              <div>
                <dt>Sanalar</dt>
                <dd>
                  {form.loading_date || '—'} <span className="zv-arrow">→</span>{' '}
                  {form.expected_arrival_date || '—'}
                </dd>
              </div>
              <div>
                <dt>Yuklar</dt>
                <dd>
                  {selectedCargoIds.length} ta · {selectedZayavkaIds.length} zayavka
                </dd>
              </div>
              {canViewTrackingAmounts && (
                <div>
                  <dt>Jami xarajat</dt>
                  <dd>{formatMoneyWithCny(totalCostUsd, totalCostCny)}</dd>
                </div>
              )}
            </dl>

            <ul className="tc-checklist">
              {checklist.map((item) => (
                <li key={item.label} className={item.done ? 'is-done' : undefined}>
                  <span aria-hidden="true">{item.done ? '✓' : '○'}</span>
                  {item.label}
                </li>
              ))}
            </ul>

            <button
              type="submit"
              className="primary-button zv-submit"
              disabled={creating || priced.summary.weightOver}
            >
              {creating ? 'Yaratilmoqda...' : 'Tracking yaratish'}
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

function OptionChips({ items, value, emptyLabel, onSelect }) {
  if (items.length === 0) return <span className="zv-muted">{emptyLabel}</span>
  return (
    <div className="zv-chips" role="radiogroup">
      {items.map((item) => {
        const active = String(value) === String(item.id)
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={active}
            className={`warehouse-picker__btn${active ? ' is-active' : ''}`}
            onClick={() => onSelect(String(item.id))}
          >
            {item.name}
          </button>
        )
      })}
    </div>
  )
}

function FileDropZone({ icon, title, hint, accept, previews, onAdd, onRemove }) {
  const [dragOver, setDragOver] = useState(false)
  return (
    <div
      className={`zv-card tc-drop${dragOver ? ' is-dragover' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragOver(false)
        onAdd(Array.from(event.dataTransfer.files || []))
      }}
    >
      <div className="zv-card__head">
        <h2>
          {icon} {title} <span className="zv-count">{previews.length}</span>
        </h2>
      </div>
      <label className="tc-drop__zone">
        <span className="tc-drop__icon" aria-hidden="true">
          ⬆
        </span>
        <span>{hint}</span>
        <input
          type="file"
          multiple
          hidden
          accept={accept}
          onChange={(event) => {
            onAdd(Array.from(event.target.files || []))
            event.target.value = ''
          }}
        />
      </label>
      {previews.length > 0 && (
        <div className="tc-drop__grid">
          {previews.map((item, index) => (
            <div key={`${item.file.name}-${index}`} className="tc-drop__file" title={item.file.name}>
              {item.url ? (
                <img src={item.url} alt={item.file.name} />
              ) : (
                <span className="tc-drop__ext">{getFileExtensionLabel(item.file.name)}</span>
              )}
              <small>{item.file.name}</small>
              <button
                type="button"
                className="tc-drop__remove"
                onClick={() => onRemove(index)}
                aria-label={`${item.file.name} ni olib tashlash`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default TrackingCreatePage
