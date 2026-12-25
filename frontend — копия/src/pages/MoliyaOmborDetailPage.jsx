import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import {
  AdvanceUsageNote,
  MoliyaMovementsTable,
  MoneyPairInputs,
} from '../components/moliya/MoliyaShared'
import {
  createCashMovement,
  fetchCashReceiverUnpaid,
  fetchCashWarehousePayableDetail,
  fetchTracking,
  fetchWarehouseTransfer,
  payForReceiver,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import { formatDateTime } from '../utils/formatters'
import {
  CASH_KIND,
  hasWarehouseRemaining,
  buildReceiverPayPayload,
  moneyInputValue,
  newIdempotencyKey,
  parseMoneyInput,
  receiverPayPayloadHasAmount,
  roundMoney,
  warehouseRemainingCny,
  warehouseRemainingUsd,
} from '../utils/moliya'

function warehouseLedgerTypeLabel(entryType) {
  switch (entryType) {
    case 'warehouse_tracking_charge':
      return 'Tracking qarz'
    case 'warehouse_transfer_charge':
      return 'Transfer qarz'
    case 'warehouse_extra_charge':
      return "Qo'shimcha"
    case 'warehouse_payment':
      return "To'lov"
    default:
      return entryType || '—'
  }
}

function canPayClientSource(kind) {
  return kind === 'tracking' || kind === 'transfer'
}

function MoliyaOmborDetailPage() {
  const { kind, id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const warehouseIdParam = searchParams.get('warehouse_id') || ''

  const [data, setData] = useState(null)
  const [cargoRows, setCargoRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [payOpen, setPayOpen] = useState(false)
  const [amountUsd, setAmountUsd] = useState('')
  const [amountCny, setAmountCny] = useState('')
  const [comment, setComment] = useState('')
  const [clientPay, setClientPay] = useState(null)
  const [clientUsd, setClientUsd] = useState('')
  const [clientCny, setClientCny] = useState('')
  const [clientComment, setClientComment] = useState('')
  const [clientBalance, setClientBalance] = useState(null)
  const [saving, setSaving] = useState(false)
  const [voidingId, setVoidingId] = useState(null)
  // Bitta modal = bitta idempotency kaliti: xatodan keyin qayta bosish ikki marta to'lamaydi.
  const payKeyRef = useRef('')
  const clientKeyRef = useRef('')
  const submittingRef = useRef(false)
  const balanceRequestRef = useRef(0)

  async function loadCargoRows() {
    try {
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
      // yuk ro'yxati yuklanmasa ham to'lov ma'lumotlari ko'rinadi
      setCargoRows([])
    }
  }

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = { kind, id }
      if (warehouseIdParam) params.warehouse_id = warehouseIdParam
      const response = await fetchCashWarehousePayableDetail(params)
      setData(response)
      await loadCargoRows()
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
  }, [kind, id, warehouseIdParam])

  const item = data?.item
  const sourceHref =
    kind === 'tracking'
      ? `/tracking/${id}`
      : `/ombor/xitoy-tranzit/${id}`
  const backHref = warehouseIdParam
    ? `/moliya/ombor?warehouse_id=${warehouseIdParam}`
    : '/moliya/ombor'

  function canPayClientRow(row) {
    if (!canPayClientSource(kind) || !row?.receiver_id) return false
    const limit = clientPayLimit(row)
    return limit.usd > 0.004 || limit.cny > 0.004
  }

  const partyLimit = {
    usd: roundMoney(warehouseRemainingUsd(item)),
    cny: roundMoney(warehouseRemainingCny(item)),
  }

  function clientPayLimit(row) {
    return {
      usd: roundMoney(Math.max(0, Math.min(Number(row?.remaining_usd) || 0, partyLimit.usd))),
      cny: roundMoney(Math.max(0, Math.min(Number(row?.remaining_cny) || 0, partyLimit.cny))),
    }
  }

  function openPay() {
    payKeyRef.current = newIdempotencyKey()
    setAmountUsd(moneyInputValue(partyLimit.usd))
    setAmountCny(moneyInputValue(partyLimit.cny))
    setComment('')
    setPayOpen(true)
  }

  async function openClientPay(row) {
    if (!canPayClientRow(row)) return
    const limit = clientPayLimit(row)
    clientKeyRef.current = newIdempotencyKey()
    setClientPay(row)
    setClientUsd(moneyInputValue(limit.usd))
    setClientCny(moneyInputValue(limit.cny))
    setClientComment('')
    setClientBalance(null)
    const requestId = balanceRequestRef.current + 1
    balanceRequestRef.current = requestId
    try {
      const unpaid = await fetchCashReceiverUnpaid(row.receiver_id)
      if (balanceRequestRef.current === requestId) {
        setClientBalance({
          usd: Number(unpaid.balance_usd) || 0,
          cny: Number(unpaid.balance_cny) || 0,
        })
      }
    } catch {
      if (balanceRequestRef.current === requestId) setClientBalance(null)
    }
  }

  // Mijoz nomidan: kompaniya mijoz balansidan omborga to'laydi (balans yetmasa — qarz).
  async function handleClientPay(event) {
    event.preventDefault()
    if (submittingRef.current || !clientPay?.receiver_id || !canPayClientSource(kind)) return
    const payload = buildReceiverPayPayload({
      receiverId: clientPay.receiver_id,
      source: { kind, id },
      warehouse: { usd: clientUsd, cny: clientCny },
      comment: clientComment,
      idempotencyKey: clientKeyRef.current,
    })
    if (!receiverPayPayloadHasAmount(payload)) return
    submittingRef.current = true
    setSaving(true)
    try {
      await payForReceiver(payload)
      setClientPay(null)
      await load()
    } catch {
      // xato toast orqali ko'rsatiladi; modal ochiq qoladi
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  // Umumiy to'lov: mijozlarga FIFO (ombor ulushi bo'yicha) taqsimlanadi.
  async function handlePay(event) {
    event.preventDefault()
    const partyId = (data?.warehouse_id || item?.warehouse_id)
    if (submittingRef.current || !partyId) return
    const usd = parseMoneyInput(amountUsd)
    const cny = parseMoneyInput(amountCny)
    if (!(usd > 0.004) && !(cny > 0.004)) return
    const payload = {
      kind: CASH_KIND.WAREHOUSE_PAYMENT_OUT,
      warehouse_id: Number(partyId),
      amount_usd: usd,
      amount_cny: cny,
      comment: comment.trim(),
      idempotency_key: payKeyRef.current,
    }
    if (kind === 'tracking') payload.tracking_id = Number(id)
    if (kind === 'transfer') payload.warehouse_transfer_id = Number(id)
    if (item?.zayavka_id) payload.zayavka_id = item.zayavka_id
    submittingRef.current = true
    setSaving(true)
    try {
      await createCashMovement(payload, 'ombor')
      setPayOpen(false)
      await load()
    } catch {
      // xato toast orqali ko'rsatiladi; modal ochiq qoladi
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  const clientPayTotal = { usd: parseMoneyInput(clientUsd), cny: parseMoneyInput(clientCny) }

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
            ← Omborga qaytish
          </button>
          <h1>
            {kind === 'tracking' ? 'Tracking' : 'Transfer'} ombor to&apos;lov #{id}
          </h1>
          <p>
            {data?.warehouse_name ? `Ombor: ${data.warehouse_name}` : 'Ombor to‘lov detali'}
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
            disabled={!hasWarehouseRemaining(item)}
            onClick={openPay}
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
                warehouseRemainingUsd(item) > 0.004 || warehouseRemainingCny(item) > 0.004
                  ? 'moliya-party-balance__item--neg'
                  : ''
              }`}
            >
              <span>Ombor qoldiq</span>
              <strong>
                {formatMoneyWithCny(warehouseRemainingUsd(item), warehouseRemainingCny(item))}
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
                            title="Mijoz to'lovi (ombor)"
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
            <h2 className="moliya-unpaid__title">Ombor ledger</h2>
            {!data.warehouse_ledger_entries?.length ? (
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
                    {data.warehouse_ledger_entries.map((row) => (
                      <tr key={row.id}>
                        <td className="data-table__date">{formatDateTime(row.created_at)}</td>
                        <td>{warehouseLedgerTypeLabel(row.entry_type)}</td>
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
        title="Ombor to'lov"
        showTitle
        className="zayavka-preview-modal__content--form moliya-modal"
        onClose={() => !saving && setPayOpen(false)}
        closeDisabled={saving}
      >
        <form className="moliya-form" onSubmit={handlePay}>
          <p className="moliya-form-meta">
            {item?.label || `#${id}`}
            {item
              ? ` · ombor qoldiq ${formatMoneyWithCny(warehouseRemainingUsd(item), warehouseRemainingCny(item))}`
              : ''}
          </p>
          <MoneyPairInputs
            label="Summa"
            limit={partyLimit}
            usd={amountUsd}
            cny={amountCny}
            onUsd={setAmountUsd}
            onCny={setAmountCny}
          />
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
        title="Mijoz nomidan omborga to'lov"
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
            </p>
            <p className="moliya-form-meta">
              Kompaniya mijoz balansidan omborga to&apos;laydi
              {clientBalance ? (
                <>
                  {' · '}balans{' '}
                  <strong>{formatMoneyWithCny(clientBalance.usd, clientBalance.cny)}</strong>
                </>
              ) : null}
            </p>
            <MoneyPairInputs
              label="Omborga"
              limit={clientPayLimit(clientPay)}
              usd={clientUsd}
              cny={clientCny}
              onUsd={setClientUsd}
              onCny={setClientCny}
            />
            <AdvanceUsageNote balance={clientBalance} pay={clientPayTotal} />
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

export default MoliyaOmborDetailPage
