import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import { MoliyaMovementsTable } from '../components/moliya/MoliyaShared'
import {
  createCashMovement,
  fetchCashPayableDetail,
  fetchCashReceiverUnpaid,
  fetchTracking,
  fetchWarehouseTransfer,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import { formatDateTime } from '../utils/formatters'
import {
  agentRemainingCny,
  agentRemainingUsd,
  CASH_KIND,
  CASH_SETTLE_SIDE,
  hasAgentRemaining,
  pickPayableCurrency,
} from '../utils/moliya'

function ledgerTypeLabel(entryType) {
  switch (entryType) {
    case 'tracking_charge':
      return 'Tracking qarz'
    case 'transfer_charge':
      return 'Transfer qarz'
    case 'agent_payment':
      return "To'lov"
    case 'warehouse_exception_charge':
      return 'Muammo'
    default:
      return entryType || '—'
  }
}

function canPayClientSource(kind) {
  return kind === 'tracking' || kind === 'transfer'
}

function MoliyaChiqimDetailPage() {
  const { kind, id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const agentIdParam = searchParams.get('agent_id') || ''

  const [data, setData] = useState(null)
  const [cargoRows, setCargoRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [payOpen, setPayOpen] = useState(false)
  const [payCurrency, setPayCurrency] = useState('USD')
  const [amountUsd, setAmountUsd] = useState('')
  const [amountCny, setAmountCny] = useState('')
  const [comment, setComment] = useState('')
  const [clientPay, setClientPay] = useState(null)
  const [clientAmountUsd, setClientAmountUsd] = useState('')
  const [clientComment, setClientComment] = useState('')
  const [clientAdvanceUsd, setClientAdvanceUsd] = useState(0)
  const [clientAdvanceCny, setClientAdvanceCny] = useState(0)
  const [saving, setSaving] = useState(false)
  const [voidingId, setVoidingId] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = { kind, id }
      if (agentIdParam) params.agent_id = agentIdParam
      const response = await fetchCashPayableDetail(params)
      setData(response)
      const usdRem = agentRemainingUsd(response?.item)
      const cnyRem = agentRemainingCny(response?.item)
      setPayCurrency(usdRem > 0.004 ? 'USD' : cnyRem > 0.004 ? 'CNY' : 'USD')
      setAmountUsd(usdRem > 0.004 ? String(usdRem) : '')
      setAmountCny(cnyRem > 0.004 ? String(cnyRem) : '')

      if (kind === 'tracking') {
        const tracking = await fetchTracking(id)
        setCargoRows(
          (tracking.cargo_items || []).map((row) => ({
            id: row.id,
            name: row.name,
            model: row.model,
            quantity: row.shipped_quantity ?? row.quantity,
            amount_usd: row.amount_usd,
            amount_cny: row.amount_cny,
            receiver_name: row.receiver_name,
            receiver_id: row.receiver_id,
            zayavka_id: row.zayavka_id,
            zayavka_name: row.zayavka_name,
          })),
        )
      } else if (kind === 'transfer') {
        const transfer = await fetchWarehouseTransfer(id)
        setCargoRows(
          (transfer.transfer?.lines || transfer.lines || []).map((row) => ({
            id: row.id,
            name: row.name,
            model: row.model,
            quantity: row.shipped_quantity,
            amount_usd: row.amount_usd,
            amount_cny: row.amount_cny,
            receiver_name: row.receiver_name,
            receiver_id: row.receiver_id,
            zayavka_id: row.zayavka_id,
            zayavka_name: row.zayavka_name,
          })),
        )
      } else {
        setCargoRows([])
      }
    } catch {
      setData(null)
      setCargoRows([])
      setError("Ma'lumot topilmadi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, id, agentIdParam])

  const item = data?.item
  const sourceHref =
    kind === 'tracking'
      ? `/tracking/${id}`
      : `/ombor/xitoy-tranzit/${id}`
  const backHref = agentIdParam
    ? `/moliya/chiqim?agent_id=${agentIdParam}`
    : '/moliya/chiqim'

  function canPayClientRow(row) {
    return (
      canPayClientSource(kind) &&
      Boolean(row?.receiver_id) &&
      (Number(row.remaining_usd) > 0.004 || Number(row.remaining_cny) > 0.004)
    )
  }

  async function openClientPay(row) {
    if (!canPayClientRow(row)) return
    setClientPay(row)
    const remUsd = Number(row.remaining_usd) || 0
    const remCny = Number(row.remaining_cny) || 0
    const currency = pickPayableCurrency(remUsd, remCny)
    setClientAmountUsd(
      currency === 'USD' && remUsd > 0
        ? String(remUsd)
        : currency === 'CNY' && remCny > 0
          ? String(remCny)
          : '',
    )
    setClientComment('')
    setClientAdvanceUsd(0)
    setClientAdvanceCny(0)
    try {
      const unpaid = await fetchCashReceiverUnpaid(row.receiver_id)
      setClientAdvanceUsd(Number(unpaid.advance_usd) || 0)
      setClientAdvanceCny(Number(unpaid.advance_cny) || 0)
    } catch {
      setClientAdvanceUsd(0)
      setClientAdvanceCny(0)
    }
  }

  async function handleClientPay(event) {
    event.preventDefault()
    const amount = Number(clientAmountUsd)
    if (!(amount > 0) || !clientPay?.receiver_id) return
    const remUsd = Number(clientPay.remaining_usd) || 0
    const remCny = Number(clientPay.remaining_cny) || 0
    const useCny = pickPayableCurrency(remUsd, remCny) === 'CNY'
    const payload = {
      kind: CASH_KIND.RECEIVER_TRACKING_IN,
      settle_side: CASH_SETTLE_SIDE.AGENT,
      currency: useCny ? 'CNY' : 'USD',
      amount_usd: useCny ? 0 : amount,
      amount_cny: useCny ? amount : 0,
      receiver_id: Number(clientPay.receiver_id),
      comment: clientComment.trim(),
    }
    if (kind === 'tracking') payload.tracking_id = Number(id)
    else if (kind === 'transfer') payload.warehouse_transfer_id = Number(id)
    else return
    setSaving(true)
    try {
      await createCashMovement(payload, 'kirim')
      setClientPay(null)
      setClientComment('')
      await load()
    } catch {
      // toast
    } finally {
      setSaving(false)
    }
  }

  async function handlePay(event) {
    event.preventDefault()
    if (!data?.agent_id) return
    const usd = Number(amountUsd) || 0
    const cny = Number(amountCny) || 0
    if (!(usd > 0.004) && !(cny > 0.004)) return
    setSaving(true)
    try {
      const base = {
        kind: CASH_KIND.AGENT_PAYMENT_OUT,
        agent_id: data.agent_id,
        comment: comment.trim(),
      }
      if (kind === 'tracking') base.tracking_id = Number(id)
      if (kind === 'transfer') base.warehouse_transfer_id = Number(id)
      if (item?.zayavka_id) base.zayavka_id = item.zayavka_id
      if (usd > 0.004) {
        await createCashMovement(
          { ...base, currency: 'USD', amount_usd: usd, amount_cny: 0 },
          'chiqim',
        )
      }
      if (cny > 0.004) {
        await createCashMovement(
          { ...base, currency: 'CNY', amount_usd: 0, amount_cny: cny },
          'chiqim',
        )
      }
      setPayOpen(false)
      setComment('')
      await load()
    } catch {
      // toast
    } finally {
      setSaving(false)
    }
  }

  async function handleVoid(movementId) {
    if (!window.confirm('Bu harakatni bekor qilasizmi?')) return
    setVoidingId(movementId)
    try {
      await voidCashMovement(movementId)
      await load()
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
          <button type="button" className="table-action-link" onClick={() => navigate(backHref)}>
            ← Chiqimga qaytish
          </button>
          <h1>
            {kind === 'tracking' ? 'Tracking' : 'Transfer'} to&apos;lov #{id}
          </h1>
          <p>
            {data?.agent_name ? `Agent: ${data.agent_name}` : 'Agent to‘lov detali'}
            {data?.car_number ? ` · ${data.car_number}` : ''}
          </p>
        </div>
        <div className="moliya-top__actions">
          <Link to={sourceHref} className="secondary-button">
            Manba
          </Link>
          <button
            type="button"
            className="primary-button"
            disabled={!data?.agent_id || !hasAgentRemaining(item)}
            onClick={() => {
              const usdRem = agentRemainingUsd(item)
              const cnyRem = agentRemainingCny(item)
              setPayCurrency(usdRem > 0.004 ? 'USD' : cnyRem > 0.004 ? 'CNY' : 'USD')
              setAmountUsd(usdRem > 0.004 ? String(usdRem) : '')
              setAmountCny(cnyRem > 0.004 ? String(cnyRem) : '')
              setPayOpen(true)
            }}
          >
            − To&apos;lov
          </button>
        </div>
      </div>

      {loading ? (
        <p className="content-message">Yuklanmoqda...</p>
      ) : error || !item ? (
        <p className="content-message">{error || "Ma'lumot yo'q"}</p>
      ) : (
        <>
          <div className="moliya-party-balance">
            <div className="moliya-party-balance__item">
              <span>Qarz</span>
              <strong>{formatMoneyWithCny(item.charged_usd, item.charged_cny)}</strong>
            </div>
            <div className="moliya-party-balance__item">
              <span>To&apos;langan</span>
              <strong>{formatMoneyWithCny(item.paid_usd, item.paid_cny)}</strong>
            </div>
            <div
              className={`moliya-party-balance__item ${
                item.remaining_usd < 0 ? 'moliya-party-balance__item--neg' : ''
              }`}
            >
              <span>Qoldiq</span>
              <strong>{formatMoneyWithCny(item.remaining_usd, item.remaining_cny)}</strong>
            </div>
            <div className="moliya-party-balance__item">
              <span>Agent qoldiq</span>
              <strong>
                {formatMoneyWithCny(agentRemainingUsd(item), agentRemainingCny(item))}
              </strong>
            </div>
          </div>

          <div className="moliya-unpaid">
            <h2 className="moliya-unpaid__title">
              Zayavkalar
              {data.zayavkas?.length > 1 ? ' (aralash)' : ''}
            </h2>
            {!data.zayavkas?.length ? (
              <p className="content-message">
                {item.zayavka_id
                  ? `${item.zayavka_name || `Zayavka #${item.zayavka_id}`}`
                  : 'Zayavka biriktirilmagan'}
              </p>
            ) : (
              <ul className="moliya-zayavka-list">
                {data.zayavkas.map((z) => (
                  <li key={z.id}>
                    <Link to={`/zayavka/${z.id}`} className="table-action-link">
                      {z.name || `Zayavka #${z.id}`}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="moliya-unpaid">
            <h2 className="moliya-unpaid__title">Mijozlar</h2>
            {!item.clients?.length ? (
              <p className="content-message">Mijoz ulushi yo&apos;q</p>
            ) : (
              <div className="table-scroll moliya-table-wrap">
                <table className="data-table moliya-table">
                  <thead>
                    <tr>
                      <th>Mijoz</th>
                      <th>Ulush</th>
                      <th>To&apos;lagan</th>
                      <th>To&apos;lashi kerak</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {item.clients.map((row) => {
                      const canPayClient = canPayClientRow(row)
                      return (
                      <tr key={row.receiver_id}>
                        <td>{row.receiver_name || `#${row.receiver_id}`}</td>
                        <td>{formatMoneyWithCny(row.charged_usd, row.charged_cny)}</td>
                        <td>{formatMoneyWithCny(row.paid_usd, row.paid_cny)}</td>
                        <td>{formatMoneyWithCny(row.remaining_usd, row.remaining_cny)}</td>
                        <td>
                          <button
                            type="button"
                            className="moliya-unpaid__pay"
                            title="Mijoz to'lovi (agent)"
                            disabled={!canPayClient}
                            onClick={() => openClientPay(row)}
                          >
                            💵
                          </button>
                        </td>
                      </tr>
                      )
                    })}
                    <tr>
                      <td>
                        <strong>Jami</strong>
                      </td>
                      <td>
                        <strong>
                          {formatMoneyWithCny(
                            item.clients.reduce((sum, row) => sum + (Number(row.charged_usd) || 0), 0),
                            item.clients.reduce((sum, row) => sum + (Number(row.charged_cny) || 0), 0),
                          )}
                        </strong>
                      </td>
                      <td>
                        <strong>
                          {formatMoneyWithCny(
                            item.clients.reduce((sum, row) => sum + (Number(row.paid_usd) || 0), 0),
                            item.clients.reduce((sum, row) => sum + (Number(row.paid_cny) || 0), 0),
                          )}
                        </strong>
                      </td>
                      <td>
                        <strong>
                          {formatMoneyWithCny(
                            item.clients.reduce(
                              (sum, row) => sum + (Number(row.remaining_usd) || 0),
                              0,
                            ),
                            item.clients.reduce(
                              (sum, row) => sum + (Number(row.remaining_cny) || 0),
                              0,
                            ),
                          )}
                        </strong>
                      </td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="moliya-unpaid">
            <h2 className="moliya-unpaid__title">Yuklar</h2>
            {cargoRows.length === 0 ? (
              <p className="content-message">Yuk yo&apos;q</p>
            ) : (
              <div className="table-scroll moliya-table-wrap">
                <table className="data-table moliya-table">
                  <thead>
                    <tr>
                      <th>Nomi</th>
                      <th>Model</th>
                      <th>Mijoz</th>
                      <th>Zayavka</th>
                      <th>Miqdor</th>
                      <th>Ulush ($/¥)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargoRows.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name || '—'}</td>
                        <td>{row.model || '—'}</td>
                        <td>
                          {row.receiver_name ||
                            (row.receiver_id ? `#${row.receiver_id}` : '—')}
                        </td>
                        <td>
                          {row.zayavka_id ? (
                            <Link to={`/zayavka/${row.zayavka_id}`} className="table-action-link">
                              {row.zayavka_name || `#${row.zayavka_id}`}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{row.quantity ?? '—'}</td>
                        <td>
                          {row.amount_usd != null || row.amount_cny != null
                            ? formatMoneyWithCny(row.amount_usd, row.amount_cny)
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="moliya-unpaid">
            <h2 className="moliya-unpaid__title">Agent ledger</h2>
            {!data.ledger_entries?.length ? (
              <p className="content-message">Yozuv yo&apos;q</p>
            ) : (
              <div className="table-scroll moliya-table-wrap">
                <table className="data-table moliya-table">
                  <thead>
                    <tr>
                      <th>Sana</th>
                      <th>Tur</th>
                      <th>Yo&apos;nalish</th>
                      <th>Summa</th>
                      <th>Zayavka</th>
                      <th>Izoh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.ledger_entries.map((row) => (
                      <tr key={row.id}>
                        <td className="data-table__date">{formatDateTime(row.created_at)}</td>
                        <td>{ledgerTypeLabel(row.entry_type)}</td>
                        <td>{row.direction === 'plus' ? '+' : '−'}</td>
                        <td>
                          {formatMoneyWithCny(row.amount_usd, row.amount_cny)}
                        </td>
                        <td>
                          {row.zayavka_id ? (
                            <Link to={`/zayavka/${row.zayavka_id}`} className="table-action-link">
                              {row.zayavka_name || `#${row.zayavka_id}`}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="moliya-comment">{row.comment || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="moliya-unpaid">
            <h2 className="moliya-unpaid__title">Pul harakatlari</h2>
            {!data.movements?.length ? (
              <p className="content-message">Harakat yo&apos;q</p>
            ) : (
              <MoliyaMovementsTable
                movements={data.movements}
                voidingId={voidingId}
                onVoid={handleVoid}
              />
            )}
          </div>
        </>
      )}

      <Modal
        open={payOpen}
        title="Agentga to'lov"
        showTitle
        className="zayavka-preview-modal__content--form moliya-modal"
        onClose={() => !saving && setPayOpen(false)}
        closeDisabled={saving}
      >
        <form className="moliya-form" onSubmit={handlePay}>
          <p className="moliya-form-meta">
            {item?.label || `#${id}`}
            {item
              ? ` · agent qoldiq ${formatMoneyWithCny(agentRemainingUsd(item), agentRemainingCny(item))}`
              : ''}
          </p>
          <label>
            Summa
            <input
              type="text"
              readOnly
              required
              value={formatMoneyWithCny(amountUsd, amountCny)}
            />
          </label>
          <label>
            Izoh
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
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
        open={Boolean(clientPay)}
        title="Mijoz to'lovi (agent)"
        showTitle
        className="zayavka-preview-modal__content--form moliya-modal"
        onClose={() => !saving && setClientPay(null)}
        closeDisabled={saving}
      >
        {clientPay ? (
          <form className="moliya-form" onSubmit={handleClientPay}>
            <p className="moliya-form-meta">
              {clientPay.receiver_name || `#${clientPay.receiver_id}`}
              {` · ulush ${formatMoneyWithCny(clientPay.charged_usd, clientPay.charged_cny)}`}
              {` · to'lagan ${formatMoneyWithCny(clientPay.paid_usd, clientPay.paid_cny)}`}
              {` · qolgan ${formatMoneyWithCny(clientPay.remaining_usd, clientPay.remaining_cny)}`}
              {clientAdvanceUsd > 0.004 || clientAdvanceCny > 0.004
                ? ` · oldindan ${formatMoneyWithCny(clientAdvanceUsd, clientAdvanceCny)} (avval yechiladi)`
                : ''}
            </p>
            <label>
              {pickPayableCurrency(clientPay.remaining_usd, clientPay.remaining_cny) === 'CNY'
                ? 'Summa (CNY)'
                : 'Summa (USD)'}
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                readOnly
                value={clientAmountUsd}
              />
            </label>
            <label>
              Izoh
              <textarea
                rows={3}
                value={clientComment}
                onChange={(e) => setClientComment(e.target.value)}
              />
            </label>
            <div className="moliya-form-actions">
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </section>
  )
}

export default MoliyaChiqimDetailPage
