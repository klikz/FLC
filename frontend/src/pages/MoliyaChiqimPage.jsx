import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MoliyaMovementsTable, MoliyaSummary } from '../components/moliya/MoliyaShared'
import {
  fetchCashMovements,
  fetchCashPayableItems,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import {
  agentPaidCny,
  agentPaidUsd,
  agentRemainingCny,
  agentRemainingUsd,
  CASH_KIND,
  CHIQIM_KINDS,
  currentMonthRange,
  formatPayableClients,
  hasAgentRemaining,
  payableKey,
} from '../utils/moliya'

const emptySummary = {
  balance_usd: 0,
  balance_cny: 0,
  receiver_advance_total_usd: 0,
  receiver_advance_total_cny: 0,
}

const month = currentMonthRange()

const AGENT_SOURCE_SETTLE_KINDS = [
  ...CHIQIM_KINDS,
  CASH_KIND.RECEIVER_TRACKING_IN,
  CASH_KIND.RECEIVER_ADVANCE_APPLY,
  CASH_KIND.RECEIVER_CROSS_SETTLE,
]

function MoliyaChiqimPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [agents, setAgents] = useState([])
  const [movements, setMovements] = useState([])
  const [summary, setSummary] = useState(emptySummary)
  const [loading, setLoading] = useState(true)
  const [voidingId, setVoidingId] = useState(null)
  const [filters, setFilters] = useState({
    kind: '',
    agent_id: searchParams.get('agent_id') || '',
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
      const kinds = filters.agent_id
        ? AGENT_SOURCE_SETTLE_KINDS.join(',')
        : CHIQIM_KINDS.join(',')
      const params = { scope: 'chiqim', kinds }
      if (filters.kind) params.kind = filters.kind
      if (filters.agent_id) params.agent_id = filters.agent_id
      if (filters.from) params.from = filters.from
      if (filters.to) params.to = filters.to
      if (filters.include_voided) params.include_voided = '1'
      const data = await fetchCashMovements(params)
      setAgents(data.agents || [])
      setMovements(data.movements || [])
      setSummary(data.summary || emptySummary)
    } catch {
      setMovements([])
      setSummary(emptySummary)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.kind, filters.agent_id, filters.from, filters.to, filters.include_voided])

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (filters.agent_id) next.set('agent_id', filters.agent_id)
    else next.delete('agent_id')
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.agent_id])

  useEffect(() => {
    let active = true
    async function loadPayable() {
      const agentId = filters.agent_id
      setPayableLoading(true)
      try {
        const payable = await fetchCashPayableItems(agentId || undefined)
        if (!active) return
        setPayableItems(payable.items || [])
        setUnpaidTotal({
          usd: Number(payable.unpaid_total_usd) || 0,
          cny: Number(payable.unpaid_total_cny) || 0,
        })
      } catch {
        if (active) {
          setPayableItems([])
          setUnpaidTotal({ usd: 0, cny: 0 })
        }
      } finally {
        if (active) setPayableLoading(false)
      }
    }
    loadPayable()
    return () => {
      active = false
    }
  }, [filters.agent_id])

  const agentSelected = Boolean(filters.agent_id)

  const emptyMessage = useMemo(() => {
    if (loading || movements.length) return ''
    return filters.agent_id ? "Hozircha harakat yo'q" : "Hozircha chiqim harakati yo'q"
  }, [loading, movements.length, filters.agent_id])

  async function refreshPayable() {
    try {
      const payable = await fetchCashPayableItems(filters.agent_id || undefined)
      setPayableItems(payable.items || [])
      setUnpaidTotal({
        usd: Number(payable.unpaid_total_usd) || 0,
        cny: Number(payable.unpaid_total_cny) || 0,
      })
    } catch {
      // keep current
    }
  }

  function openDetail(item) {
    const agentId = filters.agent_id || item.agent_id || ''
    const qs = agentId ? `?agent_id=${agentId}` : ''
    navigate(`/moliya/chiqim/${item.kind}/${item.id}${qs}`)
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
          <h1>Moliya — Agent</h1>
          <p>Agentga tracking/transfer to&apos;lovi; mijoz remaining ham yangilanadi</p>
        </div>
      </div>

      <MoliyaSummary summary={summary} />

      <div className="moliya-toolbar">
        <select
          value={filters.kind}
          onChange={(e) => setFilters((c) => ({ ...c, kind: e.target.value }))}
        >
          <option value="">Barcha tur</option>
          <option value={CASH_KIND.AGENT_PAYMENT_OUT}>Kassadan to&apos;lov</option>
        </select>
        <select
          value={filters.agent_id}
          onChange={(e) => setFilters((c) => ({ ...c, agent_id: e.target.value }))}
        >
          <option value="">Agent</option>
          {agents.map((item) => (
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
        <h2 className="moliya-unpaid__title">To&apos;lanmagan</h2>
        {payableLoading ? (
          <p className="content-message">Yuklanmoqda...</p>
        ) : payableItems.length === 0 ? (
          <p className="content-message">To&apos;lanadigan yozuv yo&apos;q</p>
        ) : (
          <table className="moliya-unpaid__table">
            <thead>
              <tr>
                <th>Manba</th>
                {!agentSelected ? <th>Agent</th> : null}
                <th>Zayavka</th>
                <th>Mijoz / to&apos;lashi kerak</th>
                <th>Qarz</th>
                <th>To&apos;langan</th>
                <th>Qoldiq</th>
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
                  {!agentSelected ? <td>{item.agent_name || '—'}</td> : null}
                  <td>
                    {item.zayavka_name ||
                      (item.zayavka_id ? `#${item.zayavka_id}` : 'Aralash / —')}
                  </td>
                  <td>{formatPayableClients(item.clients)}</td>
                  <td>{formatMoneyWithCny(item.charged_usd, item.charged_cny)}</td>
                  <td>{formatMoneyWithCny(agentPaidUsd(item), agentPaidCny(item))}</td>
                  <td
                    className={
                      hasAgentRemaining(item) ? 'moliya-unpaid__remaining--neg' : undefined
                    }
                  >
                    {formatMoneyWithCny(agentRemainingUsd(item), agentRemainingCny(item))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="moliya-unpaid">
        <h2 className="moliya-unpaid__title">
          {filters.agent_id ? 'Harakatlar' : 'Chiqim harakatlari'}
        </h2>
        {loading ? (
          <p className="content-message">Yuklanmoqda...</p>
        ) : emptyMessage ? (
          <p className="content-message">{emptyMessage}</p>
        ) : (
          <MoliyaMovementsTable movements={movements} voidingId={voidingId} onVoid={handleVoid} />
        )}
      </div>
    </section>
  )
}

export default MoliyaChiqimPage
