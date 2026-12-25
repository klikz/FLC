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
import { Card, EmptyState, Field, Fields, Page, PageHeader, Skeleton } from '../ui'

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
    // Ro'yxatda faqat tashqi omborlar ko'rinadi (ichki omborda xarajat yo'q).
    fetchWarehouses('tashqi')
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
    <Page>
      <PageHeader title="Moliya — Ombor" subtitle="Ombor xarajatlariga to'lov (agentdan mustaqil)" />

      <MoliyaSummary summary={summary} />

      <Card>
        <Fields>
          <Field label="Ombor">
            <select
              className="ui-select"
              value={filters.warehouse_id}
              onChange={(e) => setFilters((c) => ({ ...c, warehouse_id: e.target.value }))}
            >
              <option value="">Barcha omborlar</option>
              {warehouses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sanadan">
            <input type="date" className="ui-input" value={filters.from} onChange={(e) => setFilters((c) => ({ ...c, from: e.target.value }))} />
          </Field>
          <Field label="Sanagacha">
            <input type="date" className="ui-input" value={filters.to} onChange={(e) => setFilters((c) => ({ ...c, to: e.target.value }))} />
          </Field>
          <label className="ui-field ui-check-field">
            <input
              type="checkbox"
              className="ui-check"
              checked={filters.include_voided}
              onChange={(e) => setFilters((c) => ({ ...c, include_voided: e.target.checked }))}
            />
            Bekor qilinganlarni ko&apos;rsatish
          </label>
        </Fields>
      </Card>

      <Card
        title="Ombor xarajatlari"
        icon="🧾"
        count={payableItems.length}
        actions={
          <span className="ui-muted ui-text-sm">
            To&apos;lanmagan jami: <strong className="ui-amount--out">{formatMoneyWithCny(unpaidTotal.usd, unpaidTotal.cny)}</strong>
          </span>
        }
      >
        {payableLoading ? (
          <Skeleton rows={3} />
        ) : payableItems.length === 0 ? (
          <EmptyState>To&apos;lanadigan yozuv yo&apos;q</EmptyState>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table ui-table--clickable">
              <thead>
                <tr>
                  <th>Manba</th>
                  <th>Ombor</th>
                  <th>Zayavka</th>
                  <th>Mijoz</th>
                  <th className="ui-num">Ombor qoldiq</th>
                </tr>
              </thead>
              <tbody>
                {payableItems.map((item) => (
                  <tr key={payableKey(item)} onClick={() => openDetail(item)}>
                    <td>
                      <strong>{item.label}</strong>
                    </td>
                    <td>{item.warehouse_name || '—'}</td>
                    <td>{item.zayavka_name || (item.zayavka_id ? `#${item.zayavka_id}` : '—')}</td>
                    <td className="ui-text-sm">{formatPayableClients(item.clients)}</td>
                    <td className={`ui-num${hasWarehouseRemaining(item) ? ' ui-amount--out' : ''}`}>
                      {formatMoneyWithCny(item.warehouse_remaining_usd, item.warehouse_remaining_cny)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Ombor harakatlari" icon="↔" count={movements.length}>
        {loading ? (
          <Skeleton rows={4} />
        ) : emptyMessage ? (
          <EmptyState>{emptyMessage}</EmptyState>
        ) : (
          <MoliyaMovementsTable movements={movements} voidingId={voidingId} onVoid={handleVoid} />
        )}
      </Card>
    </Page>
  )
}

export default MoliyaOmborPage
