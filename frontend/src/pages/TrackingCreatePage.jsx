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
        .filter((item) => !item.loaded_tracking_id)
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
      const planned = availableCargo.find((cargo) => cargo.id === item.cargo_item_id)?.quantity ?? 0
      if (item.shipped_quantity > planned) {
        return showValidationDialog('Ortilgan miqdor rejadan oshmasligi kerak.')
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

  return (
    <section className="content-card content-card--fill tracking-create-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Tracking yaratish</h1>
          <p>Bir yoki bir nechta zayavka yuklarini mashinaga ortish</p>
        </div>
        <button
          type="submit"
          form="tracking-create-form"
          className="primary-button"
          disabled={creating || priced.summary.weightOver}
        >
          {creating ? 'Yaratilmoqda...' : 'Tracking yaratish'}
        </button>
      </div>

      <form id="tracking-create-form" className="zayavka-form zayavka-form--compact" onSubmit={handleCreate}>
        <div className="create-layout">
          <div className="zayavka-form__section">
            <h2>Asosiy ma&apos;lumotlar</h2>
            <div className="zayavka-form__main-grid">
              <label>
                Ombor
                <select name="warehouse_id" value={form.warehouse_id} onChange={handleFormChange} required>
                  <option value="" disabled>
                    Tanlang
                  </option>
                  {warehouses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Agent
                <select name="agent_id" value={form.agent_id} onChange={handleFormChange} required>
                  <option value="" disabled>
                    Tanlang
                  </option>
                  {agents.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ortilish sanasi
                <input
                  type="date"
                  name="loading_date"
                  value={form.loading_date}
                  onChange={handleFormChange}
                  required
                />
              </label>
              <label>
                Yetib borish sanasi
                <input
                  type="date"
                  name="expected_arrival_date"
                  value={form.expected_arrival_date}
                  onChange={handleFormChange}
                  min={form.loading_date || undefined}
                  required
                />
              </label>
              <label>
                Fura nomeri
                <input name="car_number" value={form.car_number} onChange={handleFormChange} required />
              </label>
            </div>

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

            <h2 className="section-subtitle">Zayavkalar</h2>
            <ZayavkaMultiPicker
              zayavkas={zayavkas}
              selectedIds={selectedZayavkaIds}
              onChange={handleSelectedZayavkasChange}
            />
          </div>

          <aside className="zayavka-form__section create-summary-panel">
            <h2>Mashina sig&apos;imi</h2>
            <LoadSummaryStrip
              quantity={priced.lines.reduce((sum, item) => sum + item.shipped, 0)}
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
          </aside>
        </div>

        <div className="zayavka-form__section">
          <h2>Ortiladigan yuklar</h2>
          {loadingCargo && <p className="content-message">Yuklar yuklanmoqda...</p>}
          {!loadingCargo && selectedZayavkaIds.length === 0 && (
            <p className="content-message">Avval zayavka tanlang</p>
          )}
          {!loadingCargo && selectedZayavkaIds.length > 0 && availableCargo.length === 0 && (
            <p className="content-message">Ortilmagan yuk topilmadi</p>
          )}
          {availableCargo.length > 0 && (
            <div className="table-wrap">
              <table className="data-table cargo-items-table--compact">
                <thead>
                  <tr>
                    <th />
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Reja</th>
                    <th>Ortilgan</th>
                    <th>kg</th>
                    <th>m³</th>
                    <th>CW</th>
                    <th>$/¥</th>
                  </tr>
                </thead>
                <tbody>
                  {availableCargo.map((item) => {
                    const checked = selectedCargoIds.includes(item.id)
                    const pricedLine = priced.lines.find((line) => line.id === item.id)
                    const pricedCnyLine = pricedCny.lines.find((line) => line.id === item.id)
                    const shipped = Number(shippedQuantities[item.id] ?? item.quantity)
                    const ratio = item.quantity > 0 ? shipped / item.quantity : 0
                    return (
                      <tr key={item.id} className={checked ? 'data-table__row--loaded' : ''}>
                        <td>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCargo(item.id, item.quantity)}
                          />
                        </td>
                        <td>
                          #{item.zayavka_id} {item.zayavka_name}
                        </td>
                        <td>
                          {item.name}
                          {item.model ? ` · ${item.model}` : ''}
                        </td>
                        <td>{item.quantity}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max={item.quantity}
                            step="any"
                            disabled={!checked}
                            value={checked ? shippedQuantities[item.id] ?? '' : ''}
                            onChange={(event) => handleShippedChange(item.id, event.target.value)}
                          />
                        </td>
                        <td>{checked ? ((item.weight || 0) * ratio).toFixed(1) : '—'}</td>
                        <td>{checked ? ((item.volume_m3 || 0) * ratio).toFixed(2) : '—'}</td>
                        <td>{pricedLine ? pricedLine.cw.toFixed(3) : '—'}</td>
                        <td>
                          {checked && canViewTrackingAmounts
                            ? formatMoneyWithCny(
                                pricedLine?.amount || 0,
                                pricedCnyLine?.amount || 0,
                              )
                            : checked
                              ? MONEY_MASK
                              : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="create-layout create-layout--files">
          <div className="zayavka-form__section">
            <h2>Car info rasmlari</h2>
            <label className="file-upload-button">
              Rasmlarni tanlash
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(event) => {
                  setCarPhotos(Array.from(event.target.files || []))
                  event.target.value = ''
                }}
              />
            </label>
            {carPhotoPreviews.length > 0 && (
              <div className="zayavka-files-grid tracking-file-previews">
                {carPhotoPreviews.map((item, index) => (
                  <div key={`${item.file.name}-${index}`} className="tracking-file-preview">
                    <img src={item.url} alt={item.file.name} className="zayavka-file-card__thumb" />
                    <button
                      type="button"
                      className="danger-button danger-button--compact"
                      onClick={() => setCarPhotos((current) => current.filter((_, i) => i !== index))}
                    >
                      O&apos;chirish
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="zayavka-form__section">
            <h2>Qo&apos;shimcha hujjatlar</h2>
            <label className="file-upload-button">
              Fayllarni tanlash
              <input
                type="file"
                multiple
                onChange={(event) => {
                  setExtraDocs(Array.from(event.target.files || []))
                  event.target.value = ''
                }}
              />
            </label>
            {extraDocPreviews.length > 0 && (
              <div className="zayavka-files-grid tracking-file-previews">
                {extraDocPreviews.map((item, index) => (
                  <div key={`${item.file.name}-${index}`} className="tracking-file-preview">
                    {item.url ? (
                      <img src={item.url} alt={item.file.name} className="zayavka-file-card__thumb" />
                    ) : (
                      <div className="tracking-file-preview__ext">{getFileExtensionLabel(item.file.name)}</div>
                    )}
                    <button
                      type="button"
                      className="danger-button danger-button--compact"
                      onClick={() => setExtraDocs((current) => current.filter((_, i) => i !== index))}
                    >
                      O&apos;chirish
                    </button>
                  </div>
                ))}
              </div>
            )}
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

export default TrackingCreatePage
