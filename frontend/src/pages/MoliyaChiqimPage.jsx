import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import { MoliyaMovementsTable, MoliyaSummary } from '../components/moliya/MoliyaShared'
import {
  createCashMovement,
  fetchAgentReport,
  fetchCashMovements,
  fetchCashPayableItems,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny, formatUsdAmount } from '../utils/agentReport'
import {
  agentRemainingUsd,
  CASH_KIND,
  CHIQIM_KINDS,
  clientsNeedingPay,
  currentMonthRange,
  formatPayableClients,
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
]

function MoliyaChiqimPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [agents, setAgents] = useState([])
  const [movements, setMovements] = useState([])
  const [summary, setSummary] = useState(emptySummary)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [voidingId, setVoidingId] = useState(null)
  const [payOpen, setPayOpen] = useState(false)
  const [paySourceLocked, setPaySourceLocked] = useState(false)
  const [filters, setFilters] = useState({
    kind: '',
    agent_id: searchParams.get('agent_id') || '',
    from: month.from,
    to: month.to,
    include_voided: false,
  })
  const [payForm, setPayForm] = useState({
    agent_id: '',
    payable_key: '',
    amount_usd: '',
    tracking_id: '',
    warehouse_transfer_id: '',
    zayavka_id: '',
    comment: '',
  })
  const [agentBalance, setAgentBalance] = useState(null)
  const [payableItems, setPayableItems] = useState([])
  const [unpaidTotal, setUnpaidTotal] = useState({ usd: 0, cny: 0 })
  const [payableLoading, setPayableLoading] = useState(false)
  const [settlingKey, setSettlingKey] = useState('')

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
        const payablePromise = fetchCashPayableItems(agentId || undefined)
        const reportPromise = agentId
          ? fetchAgentReport({ agent_id: agentId })
          : Promise.resolve(null)
        const [report, payable] = await Promise.all([reportPromise, payablePromise])
        if (!active) return
        setAgentBalance(report?.summary || null)
        setPayableItems(payable.items || [])
        setUnpaidTotal({
          usd: Number(payable.unpaid_total_usd) || 0,
          cny: Number(payable.unpaid_total_cny) || 0,
        })
      } catch {
        if (active) {
          setAgentBalance(null)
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

  const selectedPayable = payableItems.find((item) => payableKey(item) === payForm.payable_key)
  const showAgentBalance = Boolean(filters.agent_id)
  const modalPayableItems = useMemo(() => {
    if (!payForm.agent_id) return []
    const base = filters.agent_id
      ? payableItems
      : payableItems.filter((item) => String(item.agent_id) === String(payForm.agent_id))
    return base.filter((item) => agentRemainingUsd(item) > 0.004)
  }, [payableItems, payForm.agent_id, filters.agent_id])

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
      if (filters.agent_id) {
        const report = await fetchAgentReport({ agent_id: filters.agent_id })
        setAgentBalance(report.summary || null)
      }
    } catch {
      // keep current
    }
  }

  function openPay(item) {
    const agentId = item?.agent_id
      ? String(item.agent_id)
      : filters.agent_id || ''
    const agentRem = item ? agentRemainingUsd(item) : 0
    setPaySourceLocked(Boolean(item))
    setPayForm({
      agent_id: agentId,
      payable_key: item ? payableKey(item) : '',
      amount_usd: agentRem > 0 ? String(agentRem) : '',
      tracking_id: item?.kind === 'tracking' ? String(item.id) : '',
      warehouse_transfer_id: item?.kind === 'transfer' ? String(item.id) : '',
      zayavka_id: item?.zayavka_id ? String(item.zayavka_id) : '',
      comment: '',
    })
    setPayOpen(true)
  }

  function openDetail(item) {
    const agentId = filters.agent_id || item.agent_id || ''
    const qs = agentId ? `?agent_id=${agentId}` : ''
    navigate(`/moliya/chiqim/${item.kind}/${item.id}${qs}`)
  }

  function handlePayableChange(key) {
    if (!key) {
      setPayForm((c) => ({
        ...c,
        payable_key: '',
        amount_usd: '',
        tracking_id: '',
        warehouse_transfer_id: '',
        zayavka_id: '',
      }))
      return
    }
    const item = modalPayableItems.find((row) => payableKey(row) === key)
      || payableItems.find((row) => payableKey(row) === key)
    if (!item) return
    const agentRem = agentRemainingUsd(item)
    setPayForm((c) => ({
      ...c,
      payable_key: key,
      agent_id: item.agent_id ? String(item.agent_id) : c.agent_id,
      amount_usd: agentRem > 0 ? String(agentRem) : '',
      tracking_id: item.kind === 'tracking' ? String(item.id) : '',
      warehouse_transfer_id: item.kind === 'transfer' ? String(item.id) : '',
      zayavka_id: item.zayavka_id ? String(item.zayavka_id) : '',
    }))
  }

  async function handlePay(event) {
    event.preventDefault()
    const amount = Number(payForm.amount_usd)
    if (!(amount > 0) || !payForm.agent_id || !payForm.payable_key) return
    setSaving(true)
    try {
      const payload = {
        kind: CASH_KIND.AGENT_PAYMENT_OUT,
        amount_usd: amount,
        agent_id: Number(payForm.agent_id),
        comment: payForm.comment.trim(),
      }
      if (payForm.tracking_id) payload.tracking_id = Number(payForm.tracking_id)
      if (payForm.warehouse_transfer_id) {
        payload.warehouse_transfer_id = Number(payForm.warehouse_transfer_id)
      }
      if (payForm.zayavka_id) payload.zayavka_id = Number(payForm.zayavka_id)
      await createCashMovement(payload, 'chiqim')
      setPayOpen(false)
      await load()
      await refreshPayable()
    } catch {
      // toast
    } finally {
      setSaving(false)
    }
  }

  async function settleClientPositions(item) {
    const clients = clientsNeedingPay(item)
    if (!clients.length) return
    const lines = clients.map((row) => {
      const name = row.receiver_name || `#${row.receiver_id}`
      return `${name}: ${formatUsdAmount(row.remaining_usd)}`
    })
    if (
      !window.confirm(
        `${item.label}\n\nHar bir mijoz pozitsiyasi to‘lanadi:\n${lines.join('\n')}`,
      )
    ) {
      return
    }
    const key = payableKey(item)
    setSettlingKey(key)
    try {
      for (const row of clients) {
        const payload = {
          kind: CASH_KIND.RECEIVER_TRACKING_IN,
          amount_usd: Number(row.remaining_usd),
          receiver_id: Number(row.receiver_id),
          comment: `${item.label} · mijoz settle`,
        }
        if (item.kind === 'tracking') payload.tracking_id = Number(item.id)
        else if (item.kind === 'transfer') payload.warehouse_transfer_id = Number(item.id)
        else return
        await createCashMovement(payload, 'kirim')
      }
      await load()
      await refreshPayable()
    } catch {
      // toast
    } finally {
      setSettlingKey('')
    }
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
          <h1>Moliya — Chiqim</h1>
          <p>Agentga tracking/transfer to&apos;lovi; mijoz remaining ham yangilanadi</p>
        </div>
        <button type="button" className="primary-button" onClick={() => openPay(null)}>
          − To&apos;lov
        </button>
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
          {showAgentBalance && agentBalance ? (
            <div
              className={`moliya-party-balance__item ${
                agentBalance.balance_usd < 0 ? 'moliya-party-balance__item--neg' : ''
              }`}
            >
              <span>Agent balans</span>
              <strong>
                {formatMoneyWithCny(agentBalance.balance_usd, agentBalance.balance_cny)}
              </strong>
            </div>
          ) : null}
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
                {!showAgentBalance ? <th>Agent</th> : null}
                <th>Zayavka</th>
                <th>Mijoz / to&apos;lashi kerak</th>
                <th>Qarz</th>
                <th>To&apos;langan</th>
                <th>Qoldiq</th>
                <th />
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
                  {!showAgentBalance ? <td>{item.agent_name || '—'}</td> : null}
                  <td>
                    {item.zayavka_name ||
                      (item.zayavka_id ? `#${item.zayavka_id}` : 'Aralash / —')}
                  </td>
                  <td>{formatPayableClients(item.clients, formatUsdAmount)}</td>
                  <td>{formatUsdAmount(item.charged_usd)}</td>
                  <td>{formatUsdAmount(item.paid_usd)}</td>
                  <td
                    className={
                      item.remaining_usd < 0 ? 'moliya-unpaid__remaining--neg' : undefined
                    }
                  >
                    {formatUsdAmount(item.remaining_usd)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="moliya-unpaid__pay"
                      title="Mijoz pozitsiyalarini to'lash"
                      disabled={
                        settlingKey === payableKey(item) ||
                        clientsNeedingPay(item).length === 0
                      }
                      onClick={(e) => {
                        e.stopPropagation()
                        if (clientsNeedingPay(item).length) settleClientPositions(item)
                      }}
                    >
                      {settlingKey === payableKey(item) ? '…' : '🔒'}
                    </button>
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

      <Modal
        open={payOpen}
        title="Agentga to'lov"
        showTitle
        className="zayavka-preview-modal__content--form moliya-modal"
        onClose={() => !saving && setPayOpen(false)}
        closeDisabled={saving}
      >
        <form className="moliya-form" onSubmit={handlePay}>
          <label>
            Agent
            <select
              required
              value={payForm.agent_id}
              disabled={paySourceLocked}
              onChange={(e) =>
                setPayForm((c) => ({
                  ...c,
                  agent_id: e.target.value,
                  payable_key: '',
                  amount_usd: '',
                  tracking_id: '',
                  warehouse_transfer_id: '',
                  zayavka_id: '',
                }))
              }
            >
              <option value="">Tanlang</option>
              {agents.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          {payForm.agent_id ? (
            <label>
              To&apos;lanadigan
              <select
                required
                value={payForm.payable_key}
                disabled={payableLoading || paySourceLocked}
                onChange={(e) => handlePayableChange(e.target.value)}
              >
                <option value="">
                  {payableLoading
                    ? 'Yuklanmoqda...'
                    : modalPayableItems.length
                      ? 'Tanlang'
                      : "To'lanadigan yozuv yo'q"}
                </option>
                {modalPayableItems.map((item) => (
                  <option key={payableKey(item)} value={payableKey(item)}>
                    {item.kind === 'tracking' ? 'Tracking' : 'Transfer'} · {item.label} ·{' '}
                    {formatUsdAmount(agentRemainingUsd(item))}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label>
            Summa (USD)
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              readOnly
              value={payForm.amount_usd}
            />
          </label>

          {selectedPayable ? (
            <p className="moliya-form-meta">
              Jami {formatUsdAmount(selectedPayable.charged_usd)}
              {selectedPayable.paid_usd
                ? ` · to'langan ${formatUsdAmount(selectedPayable.paid_usd)}`
                : ''}
              <br />
              {formatPayableClients(selectedPayable.clients, formatUsdAmount)}
              <br />
              Avval mijoz oldindan to&apos;lovi, keyin asosiy balansdan yechiladi
            </p>
          ) : null}

          <label>
            Izoh
            <textarea
              rows={3}
              value={payForm.comment}
              onChange={(e) => setPayForm((c) => ({ ...c, comment: e.target.value }))}
            />
          </label>

          <div className="moliya-form-actions">
            <button
              type="submit"
              className="primary-button"
              disabled={saving || !payForm.payable_key}
            >
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  )
}

export default MoliyaChiqimPage
