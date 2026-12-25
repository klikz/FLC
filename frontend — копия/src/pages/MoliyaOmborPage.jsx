import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MoliyaMovementsTable, MoliyaSummary } from '../components/moliya/MoliyaShared'
import {
  fetchCashMovements,
  fetchCashWarehousePayableItems,
  fetchWarehouses,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import {
  currentMonthRange,
  formatPayableClients,
  hasWarehouseRemaining,
  OMBOR_KINDS,
  payableKey,
} from '../utils/moliya'

const emptySummary = {
  balance_usd: 0,
  balance_cny: 0,
  receiver_advance_total_usd: 0,
  receiver_advance_total_cny: 0,
}

const month = currentMonthRange()

function MoliyaOmborPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [warehouses, setWarehouses] = useState([])
  const [movements, setMovements] = useState([])
  const [summary, setSummary] = useState(emptySummary)
  const [loading, setLoading] = useState(true)
  const [voidingId, setVoidingId] = useState(null)
  const [filters, setFilters] = useState({
    warehouse_id: searchParams.get('warehouse_id') || '',
    from: month.from,
    to: month.to,
    include_voided: false,
  })
  const [payableItems, setPayableItems] = useState([])
  const [unpaidTotal, setUnpaidTotal] = useState({ usd: 0, cny: 0 })
  const [payableLoading, setPayableLoading] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const params = { scope: 'ombor', kinds: OMBOR_KINDS.join(',') }
      if (filters.warehouse_id) params.warehouse_id = filters.warehouse_id
      if (filters.from) params.from = filters.from
      if (filters.to) params.to = filters.to
      if (filters.include_voided) params.include_voided = '1'
      const data = await fetchCashMovements(params)
      setWarehouses(data.warehouses || [])
      setMovements(data.movements || [])
      setSummary(data.summary || emptySummary)
    } catch {
      setMovements([])
      setSummary(emptySummary)
    } finally {
      setLoading(false)
    }
  }

  async function refreshPayable() {
    setPayableLoading(true)
    try {
      const data = await fetchCashWarehousePayableItems(filters.warehouse_id || undefined)
      setPayableItems(data.items || [])
      setUnpaidTotal({
        usd: Number(data.unpaid_total_usd) || 0,
        cny: Number(data.unpaid_total_cny) || 0,
      })
    } catch {
      setPayableItems([])
      setUnpaidTotal({ usd: 0, cny: 0 })
    } finally {
      setPayableLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.warehouse_id, filters.from, filters.to, filters.include_voided])

  useEffect(() => {
    refreshPayable()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.warehouse_id])

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (filters.warehouse_id) next.set('warehouse_id', filters.warehouse_id)
    else next.delete('warehouse_id')
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.warehouse_id])

  useEffect(() => {
    let active = true
    fetchWarehouses()
      .then((data) => {
        if (active && Array.isArray(data)) setWarehouses(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const emptyMessage = useMemo(() => {
    if (loading || movements.length) return ''
    return "Hozircha harakat yo'q"
  }, [loading, movements.length])

  function openDetail(item) {
    const warehouseId = filters.warehouse_id || item.warehouse_id || ''
    const qs = warehouseId ? `?warehouse_id=${warehouseId}` : ''
    navigate(`/moliya/ombor/${item.kind}/${item.id}${qs}`)
  }

  async function handleVoid(id) {
    if (!window.confirm('Bu harakatni bekor qilasizmi?')) return
    setVoidingId(id)
    try {
      await voidCashMovement(id)
      await load()
      await refreshPayable()
    } catch {
      // toast
    } finally {
      setVoidingId(null)
    }
  }

  return (
    <section className="content-card content-card--fill moliya-page">
      <div className="moliya-top">
        <div className="moliya-top__title">
          <h1>Moliya — Ombor</h1>
          <p>Ombor xarajatlariga to&apos;lov (agentdan mustaqil)</p>
        </div>
      </div>

      <MoliyaSummary summary={summary} />

      <div className="moliya-toolbar">
        <select
          value={filters.warehouse_id}
          onChange={(e) => setFilters((c) => ({ ...c, warehouse_id: e.target.value }))}
        >
          <option value="">Ombor</option>
          {warehouses.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(e) => setFilters((c) => ({ ...c, from: e.target.value }))}
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => setFilters((c) => ({ ...c, to: e.target.value }))}
        />
        <label className="moliya-toolbar__check">
          <input
            type="checkbox"
            checked={filters.include_voided}
            onChange={(e) => setFilters((c) => ({ ...c, include_voided: e.target.checked }))}
          />
          Bekorlar
        </label>
      </div>

      <div className="moliya-unpaid">
        <div className="moliya-party-balance">
          <div className="moliya-party-balance__item">
            <span>To&apos;lanmagan jami</span>
            <strong>{formatMoneyWithCny(unpaidTotal.usd, unpaidTotal.cny)}</strong>
          </div>
        </div>
        <h2 className="moliya-unpaid__title">Ombor xarajatlari</h2>
        {payableLoading ? (
          <p className="content-message">Yuklanmoqda...</p>
        ) : payableItems.length === 0 ? (
          <p className="content-message">To&apos;lanadigan yozuv yo&apos;q</p>
        ) : (
          <table className="moliya-unpaid__table">
            <thead>
              <tr>
                <th>Manba</th>
                <th>Ombor</th>
                <th>Zayavka</th>
                <th>Mijoz</th>
                <th>Ombor qoldiq</th>
              </tr>
            </thead>
            <tbody>
              {payableItems.map((item) => (
                <tr
                  key={payableKey(item)}
                  className="moliya-unpaid__row"
                  onClick={() => openDetail(item)}
                >
                  <td>{item.label}</td>
                  <td>{item.warehouse_name || '—'}</td>
                  <td>{item.zayavka_name || (item.zayavka_id ? `#${item.zayavka_id}` : '—')}</td>
                  <td>{formatPayableClients(item.clients)}</td>
                  <td
                    className={
                      hasWarehouseRemaining(item)
                        ? 'moliya-unpaid__remaining--neg'
                        : undefined
                    }
                  >
                    {formatMoneyWithCny(
                      item.warehouse_remaining_usd,
                      item.warehouse_remaining_cny,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <MoliyaMovementsTable
        movements={movements}
        emptyMessage={emptyMessage}
        voidingId={voidingId}
        onVoid={handleVoid}
      />
    </section>
  )
}

export default MoliyaOmborPage
