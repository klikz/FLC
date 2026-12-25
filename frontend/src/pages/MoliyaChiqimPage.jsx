import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AgentAdvanceGrantModal, AgentAdvancePayModal } from '../components/moliya/AgentAdvance'
import { MoliyaMovementsTable, MoliyaSummary } from '../components/moliya/MoliyaShared'
import {
  fetchCashMovements,
  fetchCashPayableItems,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import {
  agentAdvancePayLimit,
  agentAdvancePositions,
  agentPaidCny,
  agentPaidUsd,
  agentRemainingCny,
  agentRemainingUsd,
  CASH_KIND,
  CHIQIM_KINDS,
  currentMonthRange,
  formatPayableClients,
  hasAgentRemaining,
  hasMoney,
  payableKey,
} from '../utils/moliya'
import { Button, Card, EmptyState, Field, Fields, Page, PageHeader, Skeleton, Stat, Stats } from '../ui'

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
  const [grantOpen, setGrantOpen] = useState(false)
  const [advancePayOpen, setAdvancePayOpen] = useState(false)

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
  const selectedAdvance = (summary.agent_advances || []).find((row) => String(row.id) === filters.agent_id)
  const advance = agentSelected
    ? { usd: Number(selectedAdvance?.balance_usd) || 0, cny: Number(selectedAdvance?.balance_cny) || 0 }
    : { usd: Number(summary.agent_advance_total_usd) || 0, cny: Number(summary.agent_advance_total_cny) || 0 }
  const advancePositions = useMemo(
    () => (agentSelected ? agentAdvancePositions(payableItems) : []),
    [agentSelected, payableItems],
  )
  const canPayFromAdvance =
    agentSelected && advancePositions.some((row) => hasMoney(agentAdvancePayLimit(row, advance)))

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

  async function afterAdvanceSaved() {
    setGrantOpen(false)
    setAdvancePayOpen(false)
    await load()
    await refreshPayable()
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
    <Page>
      <PageHeader
        title="Moliya — Kontragentlar (Chiqim)"
        subtitle="Agentga tracking/transfer to'lovi va avans; mijoz qoldig'i ham yangilanadi"
        actions={
          <>
            <Button
              variant="secondary"
              disabled={!canPayFromAdvance}
              title={agentSelected ? undefined : 'Avval agentni tanlang'}
              onClick={() => setAdvancePayOpen(true)}
            >
              💵 Avansdan to&apos;lash
            </Button>
            <Button variant="primary" onClick={() => setGrantOpen(true)}>
              ＋ Oldindan berish
            </Button>
          </>
        }
      />

      <MoliyaSummary summary={summary} />

      <Stats>
        <Stat
          label={agentSelected ? "Avans qoldig'i" : 'Agentlardagi avans (jami)'}
          value={formatMoneyWithCny(advance.usd, advance.cny)}
          tone={hasMoney(advance) ? 'success' : undefined}
        />
      </Stats>

      <Card>
        <Fields>
          <Field label="Tur">
            <select className="ui-select" value={filters.kind} onChange={(e) => setFilters((c) => ({ ...c, kind: e.target.value }))}>
              <option value="">Barcha tur</option>
              <option value={CASH_KIND.AGENT_PAYMENT_OUT}>Kassadan to&apos;lov</option>
              <option value={CASH_KIND.AGENT_ADVANCE_GRANT}>Agentga avans</option>
              <option value={CASH_KIND.AGENT_ADVANCE_APPLY}>Avansdan to&apos;lov</option>
            </select>
          </Field>
          <Field label="Agent">
            <select className="ui-select" value={filters.agent_id} onChange={(e) => setFilters((c) => ({ ...c, agent_id: e.target.value }))}>
              <option value="">Barcha agentlar</option>
              {agents.map((item) => (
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
        title="To'lanmagan"
        icon="🧾"
        count={payableItems.length}
        actions={
          <span className="ui-muted ui-text-sm">
            Jami: <strong className="ui-amount--out">{formatMoneyWithCny(unpaidTotal.usd, unpaidTotal.cny)}</strong>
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
                  {!agentSelected ? <th>Agent</th> : null}
                  <th>Zayavka</th>
                  <th>Mijoz / to&apos;lashi kerak</th>
                  <th className="ui-num">Qarz</th>
                  <th className="ui-num">To&apos;langan</th>
                  <th className="ui-num">Qoldiq</th>
                </tr>
              </thead>
              <tbody>
                {payableItems.map((item) => (
                  <tr key={payableKey(item)} onClick={() => openDetail(item)}>
                    <td>
                      <strong>{item.label}</strong>
                    </td>
                    {!agentSelected ? <td>{item.agent_name || '—'}</td> : null}
                    <td>{item.zayavka_name || (item.zayavka_id ? `#${item.zayavka_id}` : 'Aralash / —')}</td>
                    <td className="ui-text-sm">{formatPayableClients(item.clients)}</td>
                    <td className="ui-num">{formatMoneyWithCny(item.charged_usd, item.charged_cny)}</td>
                    <td className="ui-num">{formatMoneyWithCny(agentPaidUsd(item), agentPaidCny(item))}</td>
                    <td className={`ui-num${hasAgentRemaining(item) ? ' ui-amount--out' : ''}`}>
                      {formatMoneyWithCny(agentRemainingUsd(item), agentRemainingCny(item))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title={filters.agent_id ? 'Harakatlar' : 'Chiqim harakatlari'} icon="↔" count={movements.length}>
        {loading ? (
          <Skeleton rows={4} />
        ) : emptyMessage ? (
          <EmptyState>{emptyMessage}</EmptyState>
        ) : (
          <MoliyaMovementsTable movements={movements} voidingId={voidingId} onVoid={handleVoid} />
        )}
      </Card>

      <AgentAdvanceGrantModal
        open={grantOpen}
        agents={agents}
        initialAgentId={filters.agent_id}
        onClose={() => setGrantOpen(false)}
        onSaved={afterAdvanceSaved}
      />
      <AgentAdvancePayModal
        open={advancePayOpen}
        agentId={filters.agent_id}
        positions={advancePositions}
        advance={advance}
        onClose={() => setAdvancePayOpen(false)}
        onSaved={afterAdvanceSaved}
      />
    </Page>
  )
}

export default MoliyaChiqimPage
