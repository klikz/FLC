import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import {
  AdvanceUsageNote,
  MoliyaMovementsTable,
  MoliyaSummary,
  MoneyPairInputs,
  ReceiverAccountPanel,
} from '../components/moliya/MoliyaShared'
import {
  createCashMovement,
  fetchCashMovements,
  fetchCashReceiverUnpaid,
  payForReceiver,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import {
  CASH_KIND,
  CASH_SETTLE_SIDE,
  KIRIM_KINDS,
  EMPTY_RECEIVER_ACCOUNT,
  buildReceiverPayPayload,
  canPayPositionParties,
  currentMonthRange,
  hasPayLimit,
  moneyInputValue,
  newIdempotencyKey,
  parseMoneyInput,
  payableKey,
  receiverAccountFromResponse,
  receiverPayPayloadHasAmount,
  receiverPositionOwed,
  receiverSidePayLimit,
} from '../utils/moliya'

const emptySummary = {
  balance_usd: 0,
  balance_cny: 0,
  receiver_advance_total_usd: 0,
  receiver_advance_total_cny: 0,
}

const month = currentMonthRange()

function PartyOwedCell({ name, usd, cny }) {
  const open = Number(usd) > 0.004 || Number(cny) > 0.004
  if (!name && !open) return '—'
  return (
    <div className={open ? 'moliya-unpaid__remaining--neg' : undefined}>
      {formatMoneyWithCny(usd, cny)}
      {name ? <div className="moliya-unpaid__party">{name}</div> : null}
    </div>
  )
}

function MoliyaKirimPage() {
  const [receivers, setReceivers] = useState([])
  const [movements, setMovements] = useState([])
  const [summary, setSummary] = useState(emptySummary)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [voidingId, setVoidingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [payItem, setPayItem] = useState(null)
  const [unpaid, setUnpaid] = useState([])
  const [formUnpaid, setFormUnpaid] = useState([])
  const [unpaidLoading, setUnpaidLoading] = useState(false)
  const [receiverAccount, setReceiverAccount] = useState(EMPTY_RECEIVER_ACCOUNT)
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    kind: '',
    receiver_id: searchParams.get('receiver_id') || '',
    from: month.from,
    to: month.to,
    include_voided: false,
  })
  const [form, setForm] = useState({
    kind: CASH_KIND.RECEIVER_TRACKING_IN,
    receiver_id: '',
    unpaid_key: '',
    tracking_id: '',
    warehouse_transfer_id: '',
    zayavka_id: '',
    currency: 'USD',
    amount_usd: '',
    amount_cny: '',
    comment: '',
  })
  const [payForm, setPayForm] = useState({
    agent_usd: '',
    agent_cny: '',
    warehouse_usd: '',
    warehouse_cny: '',
    comment: '',
  })
  const [payBalance, setPayBalance] = useState(null)
  // Bitta modal = bitta idempotency kaliti: xatodan keyin qayta bosish ikki marta to'lamaydi.
  const formKeyRef = useRef('')
  const payKeyRef = useRef('')
  const submittingRef = useRef(false)
  const payBalanceRequestRef = useRef(0)

  function applyReceiverUnpaid(data) {
    setUnpaid(data.items || [])
    setReceiverAccount(receiverAccountFromResponse(data))
  }

  async function load() {
    setLoading(true)
    try {
      const params = { scope: 'kirim', kinds: KIRIM_KINDS.join(',') }
      if (filters.kind && KIRIM_KINDS.includes(filters.kind)) params.kind = filters.kind
      if (filters.receiver_id) params.receiver_id = filters.receiver_id
      if (filters.from) params.from = filters.from
      if (filters.to) params.to = filters.to
      if (filters.include_voided) params.include_voided = '1'
      const data = await fetchCashMovements(params)
      setReceivers(data.receivers || [])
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
  }, [filters.kind, filters.receiver_id, filters.from, filters.to, filters.include_voided])

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (filters.receiver_id) next.set('receiver_id', filters.receiver_id)
    else next.delete('receiver_id')
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.receiver_id])

  useEffect(() => {
    let active = true
    async function loadUnpaid() {
      setUnpaidLoading(true)
      try {
        const data = await fetchCashReceiverUnpaid(filters.receiver_id || undefined)
        if (active) applyReceiverUnpaid(data)
      } catch {
        if (active) {
          setUnpaid([])
          setReceiverAccount(EMPTY_RECEIVER_ACCOUNT)
        }
      } finally {
        if (active) setUnpaidLoading(false)
      }
    }
    loadUnpaid()
    return () => {
      active = false
    }
  }, [filters.receiver_id])

  useEffect(() => {
    let active = true
    async function loadFormUnpaid() {
      if (!formOpen || form.kind !== CASH_KIND.RECEIVER_TRACKING_IN || !form.receiver_id) {
        if (active) setFormUnpaid([])
        return
      }
      try {
        const data = await fetchCashReceiverUnpaid(form.receiver_id)
        if (active) setFormUnpaid(data.items || [])
      } catch {
        if (active) setFormUnpaid([])
      }
    }
    loadFormUnpaid()
    return () => {
      active = false
    }
  }, [formOpen, form.kind, form.receiver_id])

  const emptyMessage = useMemo(() => {
    if (loading || movements.length) return ''
    return "Hozircha harakat yo'q"
  }, [loading, movements.length])

  const formUnpaidItem = formUnpaid.find((item) => payableKey(item) === form.unpaid_key)
  const showReceiverBalance = Boolean(filters.receiver_id)
  const payAgentLimit = payItem
    ? receiverSidePayLimit(payItem, CASH_SETTLE_SIDE.AGENT)
    : { usd: 0, cny: 0 }
  const payWarehouseLimit = payItem
    ? receiverSidePayLimit(payItem, CASH_SETTLE_SIDE.WAREHOUSE)
    : { usd: 0, cny: 0 }
  const canPayAgent = Boolean(payItem?.agent_id) && hasPayLimit(payAgentLimit)
  const canPayWarehouse = Boolean(payItem?.warehouse_id) && hasPayLimit(payWarehouseLimit)
  const payTotal = {
    usd: parseMoneyInput(payForm.agent_usd) + parseMoneyInput(payForm.warehouse_usd),
    cny: parseMoneyInput(payForm.agent_cny) + parseMoneyInput(payForm.warehouse_cny),
  }

  async function refreshAfterSave() {
    await load()
    applyReceiverUnpaid(await fetchCashReceiverUnpaid(filters.receiver_id || undefined))
  }

  function unpaidSourcePayload(item) {
    const payload = {}
    if (item.kind === 'transfer') payload.warehouse_transfer_id = Number(item.id)
    else payload.tracking_id = Number(item.id)
    if (item.zayavka_id) payload.zayavka_id = Number(item.zayavka_id)
    return payload
  }

  function openCreate() {
    formKeyRef.current = newIdempotencyKey()
    setForm({
      kind: CASH_KIND.RECEIVER_TRACKING_IN,
      receiver_id: filters.receiver_id || '',
      unpaid_key: '',
      tracking_id: '',
      warehouse_transfer_id: '',
      zayavka_id: '',
      currency: 'USD',
      amount_usd: '',
      amount_cny: '',
      comment: '',
    })
    setFormOpen(true)
  }

  async function openPayParties(item) {
    if (!canPayPositionParties(item)) return
    payKeyRef.current = newIdempotencyKey()
    const agentLimit = item.agent_id
      ? receiverSidePayLimit(item, CASH_SETTLE_SIDE.AGENT)
      : { usd: 0, cny: 0 }
    const warehouseLimit = item.warehouse_id
      ? receiverSidePayLimit(item, CASH_SETTLE_SIDE.WAREHOUSE)
      : { usd: 0, cny: 0 }
    setPayItem(item)
    setPayForm({
      agent_usd: moneyInputValue(agentLimit.usd),
      agent_cny: moneyInputValue(agentLimit.cny),
      warehouse_usd: moneyInputValue(warehouseLimit.usd),
      warehouse_cny: moneyInputValue(warehouseLimit.cny),
      comment: '',
    })
    setPayBalance(null)
    const requestId = payBalanceRequestRef.current + 1
    payBalanceRequestRef.current = requestId
    try {
      const data = await fetchCashReceiverUnpaid(item.receiver_id)
      if (payBalanceRequestRef.current === requestId) {
        setPayBalance({ usd: Number(data.balance_usd) || 0, cny: Number(data.balance_cny) || 0 })
      }
    } catch {
      if (payBalanceRequestRef.current === requestId) setPayBalance(null)
    }
  }

  function openCreateFromUnpaid(item) {
    formKeyRef.current = newIdempotencyKey()
    setForm({
      kind: CASH_KIND.RECEIVER_TRACKING_IN,
      receiver_id: String(item.receiver_id || filters.receiver_id || ''),
      unpaid_key: payableKey(item),
      tracking_id: item.kind === 'tracking' ? String(item.id) : '',
      warehouse_transfer_id: item.kind === 'transfer' ? String(item.id) : '',
      zayavka_id: item.zayavka_id ? String(item.zayavka_id) : '',
      currency: 'USD',
      amount_usd: moneyInputValue(receiverPositionOwed(item).usd),
      amount_cny: moneyInputValue(receiverPositionOwed(item).cny),
      comment: '',
    })
    setFormOpen(true)
  }

  // Mijoz puli kassaga tushadi va balansini oshiradi. Tracking/transfer faqat bog'lanish uchun;
  // agent/omborga to'lov alohida (💵) — mijoz balansidan.
  async function handleCreate(event) {
    event.preventDefault()
    if (submittingRef.current || !form.receiver_id) return
    const usd = parseMoneyInput(form.amount_usd)
    const cny = parseMoneyInput(form.amount_cny)
    if (!(usd > 0.004) && !(cny > 0.004)) return
    const payload = {
      kind: CASH_KIND.RECEIVER_ADVANCE_IN,
      receiver_id: Number(form.receiver_id),
      amount_usd: usd,
      amount_cny: cny,
      comment: form.comment.trim(),
      idempotency_key: formKeyRef.current,
    }
    if (form.kind === CASH_KIND.RECEIVER_TRACKING_IN) {
      const source =
        formUnpaidItem ||
        (form.tracking_id
          ? { kind: 'tracking', id: Number(form.tracking_id), zayavka_id: Number(form.zayavka_id) || 0 }
          : form.warehouse_transfer_id
            ? {
                kind: 'transfer',
                id: Number(form.warehouse_transfer_id),
                zayavka_id: Number(form.zayavka_id) || 0,
              }
            : null)
      if (!source?.id) return
      Object.assign(payload, unpaidSourcePayload(source))
    }
    submittingRef.current = true
    setSaving(true)
    try {
      await createCashMovement(payload, 'kirim')
      setFormOpen(false)
      await refreshAfterSave()
    } catch {
      // xato toast orqali ko'rsatiladi; forma va kalit saqlanadi
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  // Kompaniya mijoz balansidan agent va/yoki omborga to'laydi — bitta so'rov, bitta tranzaksiya.
  async function handlePayFromBalance(event) {
    event.preventDefault()
    if (submittingRef.current || !payItem) return
    const payload = buildReceiverPayPayload({
      receiverId: payItem.receiver_id,
      source: payItem,
      agent: canPayAgent ? { usd: payForm.agent_usd, cny: payForm.agent_cny } : {},
      warehouse: canPayWarehouse ? { usd: payForm.warehouse_usd, cny: payForm.warehouse_cny } : {},
      comment: payForm.comment,
      idempotencyKey: payKeyRef.current,
    })
    if (!receiverPayPayloadHasAmount(payload)) return
    submittingRef.current = true
    setSaving(true)
    try {
      await payForReceiver(payload)
      setPayItem(null)
      await refreshAfterSave()
    } catch {
      // xato toast orqali ko'rsatiladi; modal ochiq qoladi
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  async function handleVoid(id) {
    if (!window.confirm('Bu harakatni bekor qilasizmi?')) return
    setVoidingId(id)
    try {
      await voidCashMovement(id)
      await refreshAfterSave()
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
          <h1>Moliya — Kirim</h1>
          <p>
            + Kirim — mijoz puli balansga tushadi; 💵 — mijoz balansidan agent/omborga to&apos;lov
          </p>
        </div>
        <button type="button" className="primary-button" onClick={openCreate}>
          + Kirim
        </button>
      </div>

      <MoliyaSummary summary={summary} />

      <div className="moliya-toolbar">
        <select
          value={filters.kind}
          onChange={(e) => setFilters((c) => ({ ...c, kind: e.target.value }))}
        >
          <option value="">Barcha tur</option>
          <option value={CASH_KIND.RECEIVER_TRACKING_IN}>Tracking uchun</option>
          <option value={CASH_KIND.RECEIVER_ADVANCE_IN}>Oldindan kirim</option>
          <option value={CASH_KIND.RECEIVER_ADVANCE_APPLY}>Oldindan hisobga</option>
          <option value={CASH_KIND.RECEIVER_CROSS_SETTLE}>Bog&apos;langan to&apos;lov</option>
          <option value={CASH_KIND.AGENT_PAYMENT_OUT}>Agent to&apos;lov</option>
          <option value={CASH_KIND.WAREHOUSE_PAYMENT_OUT}>Ombor to&apos;lov</option>
        </select>
        <select
          value={filters.receiver_id}
          onChange={(e) => setFilters((c) => ({ ...c, receiver_id: e.target.value }))}
        >
          <option value="">Qabul qiluvchi</option>
          {receivers.map((item) => (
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
        <ReceiverAccountPanel account={receiverAccount} single={showReceiverBalance} />
        <h2 className="moliya-unpaid__title">To&apos;lanmagan pozitsiyalar</h2>
        {unpaidLoading ? (
          <p className="content-message">Yuklanmoqda...</p>
        ) : unpaid.length === 0 ? (
          <p className="content-message">To&apos;lanmagan yozuv yo&apos;q</p>
        ) : (
          <table className="moliya-unpaid__table">
            <thead>
              <tr>
                <th>Manba</th>
                {!showReceiverBalance ? <th>Qabul qiluvchi</th> : null}
                <th>Zayavka</th>
                <th>Hisoblangan</th>
                <th>Agentga to&apos;lanmagan</th>
                <th>Omborga to&apos;lanmagan</th>
                <th />
              </tr>
            </thead>
            <tbody>
                {unpaid.map((item) => {
                const canPayParties = canPayPositionParties(item)
                const isTracking = item.kind !== 'transfer'
                const href = isTracking ? `/tracking/${item.id}` : `/moliya/chiqim/transfer/${item.id}`
                return (
                  <tr
                    key={payableKey(item)}
                    className="moliya-unpaid__row"
                    title="Mijozdan shu pozitsiya uchun kirim"
                    onClick={() => openCreateFromUnpaid(item)}
                  >
                    <td>
                      <Link
                        to={href}
                        className="table-action-link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.kind === 'transfer' ? 'Transfer · ' : ''}
                        {item.label}
                      </Link>
                    </td>
                    {!showReceiverBalance ? (
                      <td>{item.receiver_name || '—'}</td>
                    ) : null}
                    <td>{item.zayavka_name || (item.zayavka_id ? `#${item.zayavka_id}` : '—')}</td>
                    <td>{formatMoneyWithCny(item.charged_usd, item.charged_cny)}</td>
                    <td>
                      <PartyOwedCell
                        name={item.agent_name}
                        usd={item.receiver_agent_owed_usd}
                        cny={item.receiver_agent_owed_cny}
                      />
                    </td>
                    <td>
                      <PartyOwedCell
                        name={item.warehouse_name}
                        usd={item.receiver_warehouse_owed_usd}
                        cny={item.receiver_warehouse_owed_cny}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="moliya-unpaid__pay"
                        title="Mijoz balansidan agent/omborga to'lash"
                        disabled={!canPayParties}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (canPayParties) openPayParties(item)
                        }}
                      >
                        💵
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="moliya-unpaid">
        <h2 className="moliya-unpaid__title">Kirim va chiqim harakatlari</h2>
        {loading ? (
          <p className="content-message">Yuklanmoqda...</p>
        ) : emptyMessage ? (
          <p className="content-message">{emptyMessage}</p>
        ) : (
          <MoliyaMovementsTable movements={movements} voidingId={voidingId} onVoid={handleVoid} />
        )}
      </div>

      <Modal
        open={formOpen}
        title="Kirim"
        showTitle
        className="zayavka-preview-modal__content--form moliya-modal"
        onClose={() => !saving && setFormOpen(false)}
        closeDisabled={saving}
      >
        <form className="moliya-form" onSubmit={handleCreate}>
          <label>
            Tur
            <select
              value={form.kind}
              onChange={(e) =>
                setForm((c) => ({
                  ...c,
                  kind: e.target.value,
                  unpaid_key: '',
                  tracking_id: '',
                  warehouse_transfer_id: '',
                  zayavka_id: '',
                  amount_usd: '',
                  amount_cny: '',
                }))
              }
            >
              <option value={CASH_KIND.RECEIVER_TRACKING_IN}>Tracking / Transfer</option>
              <option value={CASH_KIND.RECEIVER_ADVANCE_IN}>Oldindan</option>
            </select>
          </label>
          <label>
            Qabul qiluvchi
            <select
              required
              value={form.receiver_id}
              onChange={(e) =>
                setForm((c) => ({
                  ...c,
                  receiver_id: e.target.value,
                  unpaid_key: '',
                  tracking_id: '',
                  warehouse_transfer_id: '',
                  zayavka_id: '',
                  amount_usd: '',
                  amount_cny: '',
                }))
              }
            >
              <option value="">Tanlang</option>
              {receivers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          {form.kind === CASH_KIND.RECEIVER_TRACKING_IN && form.receiver_id ? (
            <label>
              Pozitsiya
              <select
                required
                value={form.unpaid_key}
                onChange={(e) => {
                  const key = e.target.value
                  const item = formUnpaid.find((row) => payableKey(row) === key)
                  setForm((c) => ({
                    ...c,
                    unpaid_key: key,
                    tracking_id: item?.kind === 'tracking' ? String(item.id) : '',
                    warehouse_transfer_id: item?.kind === 'transfer' ? String(item.id) : '',
                    zayavka_id: item?.zayavka_id ? String(item.zayavka_id) : '',
                    amount_usd: moneyInputValue(receiverPositionOwed(item).usd),
                    amount_cny: moneyInputValue(receiverPositionOwed(item).cny),
                  }))
                }}
              >
                <option value="">{formUnpaid.length ? 'Tanlang' : "To'lanmagan yo'q"}</option>
                {formUnpaid.map((item) => (
                  <option key={payableKey(item)} value={payableKey(item)}>
                    {item.kind === 'transfer' ? 'Transfer · ' : ''}
                    {item.label} ·{' '}
                    {formatMoneyWithCny(receiverPositionOwed(item).usd, receiverPositionOwed(item).cny)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label>
            Summa (USD)
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount_usd}
              onChange={(e) => setForm((c) => ({ ...c, amount_usd: e.target.value }))}
            />
          </label>
          <label>
            Summa (CNY)
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount_cny}
              onChange={(e) => setForm((c) => ({ ...c, amount_cny: e.target.value }))}
            />
          </label>
          <label>
            Izoh
            <textarea
              rows={3}
              value={form.comment}
              onChange={(e) => setForm((c) => ({ ...c, comment: e.target.value }))}
            />
          </label>
          <div className="moliya-form-actions">
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(payItem)}
        title="Agent va ombor to'lovi"
        showTitle
        className="zayavka-preview-modal__content--form moliya-modal"
        onClose={() => !saving && setPayItem(null)}
        closeDisabled={saving}
      >
        {payItem ? (
          <form className="moliya-form" onSubmit={handlePayFromBalance}>
            <p className="moliya-form-meta">
              {payItem.kind === 'transfer' ? 'Transfer · ' : ''}
              {payItem.label}
            </p>
            {payItem.receiver_name ? (
              <p className="moliya-form-meta">
                Mijoz <strong>{payItem.receiver_name}</strong>
                {payBalance ? (
                  <>
                    {' · '}balans <strong>{formatMoneyWithCny(payBalance.usd, payBalance.cny)}</strong>
                  </>
                ) : null}
              </p>
            ) : null}
            {canPayAgent ? (
              <>
                <p className="moliya-form-meta">
                  Agent <strong>{payItem.agent_name || `#${payItem.agent_id}`}</strong>
                  {' · '}mijoz ulushi bo&apos;yicha maksimal{' '}
                  <strong>{formatMoneyWithCny(payAgentLimit.usd, payAgentLimit.cny)}</strong>
                </p>
                <MoneyPairInputs
                  label="Agentga"
                  limit={payAgentLimit}
                  usd={payForm.agent_usd}
                  cny={payForm.agent_cny}
                  onUsd={(v) => setPayForm((c) => ({ ...c, agent_usd: v }))}
                  onCny={(v) => setPayForm((c) => ({ ...c, agent_cny: v }))}
                />
              </>
            ) : null}
            {canPayWarehouse ? (
              <>
                <p className="moliya-form-meta">
                  Ombor <strong>{payItem.warehouse_name || `#${payItem.warehouse_id}`}</strong>
                  {' · '}mijoz ulushi bo&apos;yicha maksimal{' '}
                  <strong>{formatMoneyWithCny(payWarehouseLimit.usd, payWarehouseLimit.cny)}</strong>
                </p>
                <MoneyPairInputs
                  label="Omborga"
                  limit={payWarehouseLimit}
                  usd={payForm.warehouse_usd}
                  cny={payForm.warehouse_cny}
                  onUsd={(v) => setPayForm((c) => ({ ...c, warehouse_usd: v }))}
                  onCny={(v) => setPayForm((c) => ({ ...c, warehouse_cny: v }))}
                />
              </>
            ) : null}
            <AdvanceUsageNote balance={payBalance} pay={payTotal} />
            <label>
              Izoh
              <textarea
                rows={3}
                value={payForm.comment}
                onChange={(e) => setPayForm((c) => ({ ...c, comment: e.target.value }))}
              />
            </label>
            <div className="moliya-form-actions">
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : "To'lash"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </section>
  )
}

export default MoliyaKirimPage
