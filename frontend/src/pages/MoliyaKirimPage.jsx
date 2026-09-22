import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import { MoliyaMovementsTable, MoliyaSummary } from '../components/moliya/MoliyaShared'
import {
  createCashMovement,
  fetchCashMovements,
  fetchCashReceiverUnpaid,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import {
  CASH_KIND,
  KIRIM_KINDS,
  agentRemainingCny,
  agentRemainingUsd,
  canPayPositionParties,
  currentMonthRange,
  hasAgentRemaining,
  hasWarehouseRemaining,
  payableKey,
  pickPayableCurrency,
  warehouseRemainingCny,
  warehouseRemainingUsd,
} from '../utils/moliya'

const emptySummary = {
  balance_usd: 0,
  balance_cny: 0,
  receiver_advance_total_usd: 0,
  receiver_advance_total_cny: 0,
}

const month = currentMonthRange()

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
  const [receiverBalance, setReceiverBalance] = useState({
    balance_usd: 0,
    balance_cny: 0,
    advance_usd: 0,
    advance_cny: 0,
    debt_usd: 0,
    debt_cny: 0,
    unpaid_total_usd: 0,
    unpaid_total_cny: 0,
  })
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
    amount_usd: '',
    amount_cny: '',
    currency: 'USD',
    comment: '',
  })

  function applyReceiverUnpaid(data) {
    setUnpaid(data.items || [])
    setReceiverBalance({
      balance_usd: Number(data.balance_usd) || 0,
      balance_cny: Number(data.balance_cny) || 0,
      advance_usd: Number(data.advance_usd) || 0,
      advance_cny: Number(data.advance_cny) || 0,
      unpaid_total_usd: Number(data.unpaid_total_usd) || 0,
      unpaid_total_cny: Number(data.unpaid_total_cny) || 0,
      debt_usd: Number(data.debt_usd) || 0,
      debt_cny: Number(data.debt_cny) || 0,
    })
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
          setReceiverBalance({
            balance_usd: 0,
            balance_cny: 0,
            advance_usd: 0,
            advance_cny: 0,
            debt_usd: 0,
            debt_cny: 0,
            unpaid_total_usd: 0,
            unpaid_total_cny: 0,
          })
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
  const kirimAmountLocked =
    form.kind === CASH_KIND.RECEIVER_TRACKING_IN &&
    Boolean(form.unpaid_key || form.tracking_id || form.warehouse_transfer_id)

  async function postXorAmounts(base, usd, cny, scope) {
    if (usd > 0.004) {
      await createCashMovement(
        { ...base, currency: 'USD', amount_usd: usd, amount_cny: 0 },
        scope,
      )
    }
    if (cny > 0.004) {
      await createCashMovement(
        { ...base, currency: 'CNY', amount_usd: 0, amount_cny: cny },
        scope,
      )
    }
  }

  function unpaidSourcePayload(item) {
    const payload = {}
    if (item.kind === 'transfer') payload.warehouse_transfer_id = Number(item.id)
    else payload.tracking_id = Number(item.id)
    if (item.zayavka_id) payload.zayavka_id = Number(item.zayavka_id)
    return payload
  }

  function openCreate() {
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

  function openPayParties(item) {
    if (!canPayPositionParties(item)) return
    setPayItem(item)
    setPayForm({
      amount_usd: '',
      amount_cny: '',
      currency: 'USD',
      comment: '',
    })
  }

  function openCreateFromUnpaid(item) {
    const remUsd = Number(item.remaining_usd) || 0
    const remCny = Number(item.remaining_cny) || 0
    setForm({
      kind: CASH_KIND.RECEIVER_TRACKING_IN,
      receiver_id: String(item.receiver_id || filters.receiver_id || ''),
      unpaid_key: payableKey(item),
      tracking_id: item.kind === 'tracking' ? String(item.id) : '',
      warehouse_transfer_id: item.kind === 'transfer' ? String(item.id) : '',
      zayavka_id: item.zayavka_id ? String(item.zayavka_id) : '',
      currency: pickPayableCurrency(remUsd, remCny),
      amount_usd: remUsd > 0.004 ? String(remUsd) : '',
      amount_cny: remCny > 0.004 ? String(remCny) : '',
      comment: '',
    })
    setFormOpen(true)
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (!form.receiver_id) return
    const usd = Number(form.amount_usd) || 0
    const cny = Number(form.amount_cny) || 0
    if (!(usd > 0.004) && !(cny > 0.004)) return
    setSaving(true)
    try {
      if (form.kind === CASH_KIND.RECEIVER_ADVANCE_IN) {
        const base = {
          kind: CASH_KIND.RECEIVER_ADVANCE_IN,
          receiver_id: Number(form.receiver_id),
          comment: form.comment.trim(),
        }
        if (usd > 0.004) {
          await createCashMovement(
            { ...base, currency: 'USD', amount_usd: usd, amount_cny: 0 },
            'kirim',
          )
        }
        if (cny > 0.004) {
          await createCashMovement(
            { ...base, currency: 'CNY', amount_usd: 0, amount_cny: cny },
            'kirim',
          )
        }
      } else {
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
        const base = {
          kind: CASH_KIND.RECEIVER_TRACKING_IN,
          receiver_id: Number(form.receiver_id),
          ...unpaidSourcePayload(source),
          comment: form.comment.trim(),
        }
        if (usd > 0.004) {
          await createCashMovement(
            { ...base, currency: 'USD', amount_usd: usd, amount_cny: 0 },
            'kirim',
          )
        }
        if (cny > 0.004) {
          await createCashMovement(
            { ...base, currency: 'CNY', amount_usd: 0, amount_cny: cny },
            'kirim',
          )
        }
      }
      setFormOpen(false)
      await load()
      applyReceiverUnpaid(await fetchCashReceiverUnpaid(filters.receiver_id || undefined))
    } catch {
      // toast
    } finally {
      setSaving(false)
    }
  }

  async function handlePayFromBalance(event) {
    event.preventDefault()
    if (!payItem || !canPayPositionParties(payItem)) return
    setSaving(true)
    try {
      const source = unpaidSourcePayload(payItem)
      const comment = payForm.comment.trim()
      if (hasAgentRemaining(payItem) && payItem.agent_id) {
        await postXorAmounts(
          {
            kind: CASH_KIND.AGENT_PAYMENT_OUT,
            agent_id: Number(payItem.agent_id),
            ...source,
            comment,
          },
          agentRemainingUsd(payItem),
          agentRemainingCny(payItem),
          'kirim',
        )
      }
      if (hasWarehouseRemaining(payItem) && payItem.warehouse_id) {
        await postXorAmounts(
          {
            kind: CASH_KIND.WAREHOUSE_PAYMENT_OUT,
            warehouse_id: Number(payItem.warehouse_id),
            ...source,
            comment,
          },
          warehouseRemainingUsd(payItem),
          warehouseRemainingCny(payItem),
          'kirim',
        )
      }
      setPayItem(null)
      await load()
      applyReceiverUnpaid(await fetchCashReceiverUnpaid(filters.receiver_id || undefined))
    } catch {
      // toast
    } finally {
      setSaving(false)
    }
  }

  async function handleVoid(id) {
    if (!window.confirm('Bu harakatni bekor qilasizmi?')) return
    setVoidingId(id)
    try {
      await voidCashMovement(id)
      await load()
      applyReceiverUnpaid(await fetchCashReceiverUnpaid(filters.receiver_id || undefined))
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
            Mijoz to&apos;lovi qatordan yoki + Kirim; icon agent va ombor to&apos;lovini birga qiladi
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
        {showReceiverBalance ? (
          <div className="moliya-party-balance">
            <div
              className={`moliya-party-balance__item ${
                receiverBalance.balance_usd < 0 ? 'moliya-party-balance__item--neg' : ''
              }`}
            >
              <span>Balans</span>
              <strong>
                {formatMoneyWithCny(receiverBalance.balance_usd, receiverBalance.balance_cny)}
              </strong>
            </div>
            <div className="moliya-party-balance__item">
              <span>Oldindan</span>
              <strong>
                {formatMoneyWithCny(receiverBalance.advance_usd, receiverBalance.advance_cny)}
              </strong>
            </div>
            <div
              className={`moliya-party-balance__item ${
                receiverBalance.debt_usd > 0 ? 'moliya-party-balance__item--neg' : ''
              }`}
            >
              <span>Qarz</span>
              <strong>
                {formatMoneyWithCny(receiverBalance.debt_usd, receiverBalance.debt_cny)}
              </strong>
            </div>
            <div className="moliya-party-balance__item">
              <span>To&apos;lanmagan jami</span>
              <strong>
                {formatMoneyWithCny(
                  receiverBalance.unpaid_total_usd,
                  receiverBalance.unpaid_total_cny,
                )}
              </strong>
            </div>
          </div>
        ) : (
          <div className="moliya-party-balance">
            <div className="moliya-party-balance__item">
              <span>To&apos;lanmagan jami</span>
              <strong>
                {formatMoneyWithCny(
                  receiverBalance.unpaid_total_usd,
                  receiverBalance.unpaid_total_cny,
                )}
              </strong>
            </div>
          </div>
        )}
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
                <th>Qarz</th>
                <th>To&apos;langan</th>
                <th>Qoldiq</th>
                <th>Agent / ombor</th>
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
                    onClick={() => {
                      const remUsd = Number(item.remaining_usd) || 0
                      const remCny = Number(item.remaining_cny) || 0
                      if (remUsd > 0.004 || remCny > 0.004) openCreateFromUnpaid(item)
                    }}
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
                    <td>{formatMoneyWithCny(item.paid_usd, item.paid_cny)}</td>
                    <td
                      className={
                        Number(item.remaining_usd) > 0.004 || Number(item.remaining_cny) > 0.004
                          ? 'moliya-unpaid__remaining--neg'
                          : undefined
                      }
                    >
                      {formatMoneyWithCny(item.remaining_usd, item.remaining_cny)}
                    </td>
                    <td
                      className={
                        canPayParties ? 'moliya-unpaid__remaining--neg' : undefined
                      }
                    >
                      {item.agent_name || item.warehouse_name ? (
                        <>
                          {item.agent_name ? (
                            <div>
                              {item.agent_name}:{' '}
                              {formatMoneyWithCny(
                                item.agent_remaining_usd,
                                item.agent_remaining_cny,
                              )}
                            </div>
                          ) : null}
                          {item.warehouse_name ? (
                            <div>
                              {item.warehouse_name}:{' '}
                              {formatMoneyWithCny(
                                item.warehouse_remaining_usd,
                                item.warehouse_remaining_cny,
                              )}
                            </div>
                          ) : null}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="moliya-unpaid__pay"
                        title="Agent va ombor to'lovi"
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
                  const remUsd = Number(item?.remaining_usd) || 0
                  const remCny = Number(item?.remaining_cny) || 0
                  setForm((c) => ({
                    ...c,
                    unpaid_key: key,
                    tracking_id: item?.kind === 'tracking' ? String(item.id) : '',
                    warehouse_transfer_id: item?.kind === 'transfer' ? String(item.id) : '',
                    zayavka_id: item?.zayavka_id ? String(item.zayavka_id) : '',
                    currency: pickPayableCurrency(remUsd, remCny),
                    amount_usd: remUsd > 0.004 ? String(remUsd) : '',
                    amount_cny: remCny > 0.004 ? String(remCny) : '',
                  }))
                }}
              >
                <option value="">{formUnpaid.length ? 'Tanlang' : "To'lanmagan yo'q"}</option>
                {formUnpaid.map((item) => (
                  <option key={payableKey(item)} value={payableKey(item)}>
                    {item.kind === 'transfer' ? 'Transfer · ' : ''}
                    {item.label} · {formatMoneyWithCny(item.remaining_usd, item.remaining_cny)}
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
              readOnly={kirimAmountLocked}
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
              readOnly={kirimAmountLocked}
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
            {hasAgentRemaining(payItem) && payItem.agent_id ? (
              <p className="moliya-form-meta">
                Agent <strong>{payItem.agent_name || `#${payItem.agent_id}`}</strong>
                {' · '}qoldiq{' '}
                <strong>
                  {formatMoneyWithCny(
                    payItem.agent_remaining_usd,
                    payItem.agent_remaining_cny,
                  )}
                </strong>
              </p>
            ) : null}
            {hasWarehouseRemaining(payItem) && payItem.warehouse_id ? (
              <p className="moliya-form-meta">
                Ombor <strong>{payItem.warehouse_name || `#${payItem.warehouse_id}`}</strong>
                {' · '}qoldiq{' '}
                <strong>
                  {formatMoneyWithCny(
                    payItem.warehouse_remaining_usd,
                    payItem.warehouse_remaining_cny,
                  )}
                </strong>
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
