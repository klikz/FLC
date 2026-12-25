import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import { AgentAdvancePayModal } from '../components/moliya/AgentAdvance'
import {
  AdvanceUsageNote,
  MoliyaMovementsTable,
  MoneyPairInputs,
} from '../components/moliya/MoliyaShared'
import {
  createCashMovement,
  fetchCashPayableDetail,
  fetchCashReceiverUnpaid,
  fetchTracking,
  fetchWarehouseTransfer,
  payForReceiver,
  voidCashMovement,
} from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import { formatDateTime } from '../utils/formatters'
import {
  agentAdvancePayLimit,
  agentAdvancePositions,
  agentRemainingCny,
  agentRemainingUsd,
  CASH_KIND,
  hasAgentRemaining,
  hasMoney,
  buildReceiverPayPayload,
  moneyInputValue,
  newIdempotencyKey,
  parseMoneyInput,
  receiverPayPayloadHasAmount,
  roundMoney,
} from '../utils/moliya'
import {
  Banner,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  Fields,
  InfoGrid,
  Page,
  PageHeader,
  Plate,
  Skeleton,
  Stat,
  Stats,
} from '../ui'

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
  const agentIdParam = searchParams.get('agent_id') || ''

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
  const [advancePosition, setAdvancePosition] = useState(null)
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
      if (agentIdParam) params.agent_id = agentIdParam
      const response = await fetchCashPayableDetail(params)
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
  }, [kind, id, agentIdParam])

  const item = data?.item
  const advance = { usd: Number(data?.agent_advance_usd) || 0, cny: Number(data?.agent_advance_cny) || 0 }
  const advancePositions = item ? agentAdvancePositions([item]) : []
  const advancePositionFor = (row) =>
    advancePositions.find((position) => position.receiver_id === row.receiver_id) || null
  const sourceHref =
    kind === 'tracking'
      ? `/tracking/${id}`
      : `/ombor/xitoy-tranzit/${id}`
  const backHref = agentIdParam
    ? `/moliya/chiqim?agent_id=${agentIdParam}`
    : '/moliya/chiqim'

  function canPayClientRow(row) {
    if (!canPayClientSource(kind) || !row?.receiver_id) return false
    const limit = clientPayLimit(row)
    return limit.usd > 0.004 || limit.cny > 0.004
  }

  const partyLimit = {
    usd: roundMoney(agentRemainingUsd(item)),
    cny: roundMoney(agentRemainingCny(item)),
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

  // Mijoz nomidan: kompaniya mijoz balansidan agentga to'laydi (balans yetmasa — qarz).
  async function handleClientPay(event) {
    event.preventDefault()
    if (submittingRef.current || !clientPay?.receiver_id || !canPayClientSource(kind)) return
    const payload = buildReceiverPayPayload({
      receiverId: clientPay.receiver_id,
      source: { kind, id },
      agent: { usd: clientUsd, cny: clientCny },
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

  // Umumiy to'lov: mijozlarga FIFO (agent ulushi bo'yicha) taqsimlanadi.
  async function handlePay(event) {
    event.preventDefault()
    const partyId = data?.agent_id
    if (submittingRef.current || !partyId) return
    const usd = parseMoneyInput(amountUsd)
    const cny = parseMoneyInput(amountCny)
    if (!(usd > 0.004) && !(cny > 0.004)) return
    const payload = {
      kind: CASH_KIND.AGENT_PAYMENT_OUT,
      agent_id: Number(partyId),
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
      await createCashMovement(payload, 'chiqim')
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

  const sumBy = (field) => item?.clients?.reduce((sum, row) => sum + (Number(row[field]) || 0), 0) || 0

  return (
    <Page>
      <PageHeader
        back={{ to: backHref, label: 'Moliya — Kontragentlar (Chiqim)' }}
        title={`${kind === 'tracking' ? 'Tracking' : 'Transfer'} to'lovi #${id}`}
        badges={data?.car_number && <Plate>{data.car_number}</Plate>}
        subtitle={data?.agent_name ? `Agent: ${data.agent_name}` : 'Agent to‘lov detali'}
        actions={
          <>
            <ButtonLink to={sourceHref} variant="secondary">
              Manbaga o&apos;tish
            </ButtonLink>
            <Button variant="primary" disabled={!data?.agent_id || !hasAgentRemaining(item)} onClick={openPay}>
              − Agentga to&apos;lov
            </Button>
          </>
        }
      />

      {loading ? (
        <Skeleton rows={5} />
      ) : error || !item ? (
        <EmptyState>{error || "Ma'lumot yo'q"}</EmptyState>
      ) : (
        <>
          <Stats>
            <Stat label="Qarz" value={formatMoneyWithCny(item.charged_usd, item.charged_cny)} />
            <Stat label="To'langan" value={formatMoneyWithCny(item.paid_usd, item.paid_cny)} tone="success" />
            <Stat
              label="Qoldiq"
              value={formatMoneyWithCny(item.remaining_usd, item.remaining_cny)}
              tone={item.remaining_usd < 0 ? 'danger' : undefined}
            />
            <Stat
              label="Agent qoldiq"
              value={formatMoneyWithCny(agentRemainingUsd(item), agentRemainingCny(item))}
              tone={hasAgentRemaining(item) ? 'warn' : 'success'}
            />
            <Stat
              label="Agent avansi"
              value={formatMoneyWithCny(advance.usd, advance.cny)}
              tone={hasMoney(advance) ? 'success' : undefined}
            />
          </Stats>

          <div className="ui-row">
            <span className="ui-section-label">Zayavkalar{data.zayavkas?.length > 1 ? ' (aralash)' : ''}:</span>
            {!data.zayavkas?.length ? (
              <span className="ui-muted">
                {item.zayavka_id ? item.zayavka_name || `Zayavka #${item.zayavka_id}` : 'Zayavka biriktirilmagan'}
              </span>
            ) : (
              data.zayavkas.map((z) => (
                <Link key={z.id} to={`/zayavka/${z.id}`} className="ui-chip">
                  {z.name || `Zayavka #${z.id}`}
                </Link>
              ))
            )}
          </div>

          <div className="ui-cols-2">
            <Card title="Mijozlar" icon="👥" count={item.clients?.length || 0}>
              {!item.clients?.length ? (
                <EmptyState>Mijoz ulushi yo&apos;q</EmptyState>
              ) : (
                <div className="ui-table-wrap">
                  <table className="ui-table">
                    <thead>
                      <tr>
                        <th>Mijoz</th>
                        <th className="ui-num">Ulush</th>
                        <th className="ui-num">To&apos;lagan</th>
                        <th className="ui-num">Qolgan</th>
                        <th className="ui-col-actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {item.clients.map((row) => (
                        <tr key={row.receiver_id}>
                          <td>{row.receiver_name || `#${row.receiver_id}`}</td>
                          <td className="ui-num">{formatMoneyWithCny(row.charged_usd, row.charged_cny)}</td>
                          <td className="ui-num">{formatMoneyWithCny(row.paid_usd, row.paid_cny)}</td>
                          <td className="ui-num">{formatMoneyWithCny(row.remaining_usd, row.remaining_cny)}</td>
                          <td className="ui-col-actions">
                            <Button
                              variant="secondary"
                              size="sm"
                              title="Agent avansidan to'lash"
                              disabled={!hasMoney(agentAdvancePayLimit(advancePositionFor(row), advance))}
                              onClick={() => setAdvancePosition(advancePositionFor(row))}
                            >
                              Avansdan
                            </Button>{' '}
                            <Button
                              variant="secondary"
                              size="sm"
                              title="Mijoz to'lovi (agent)"
                              disabled={!canPayClientRow(row)}
                              onClick={() => openClientPay(row)}
                            >
                              💵
                            </Button>
                          </td>
                        </tr>
                      ))}
                      <tr className="ui-table__total">
                        <td>Jami</td>
                        <td className="ui-num">{formatMoneyWithCny(sumBy('charged_usd'), sumBy('charged_cny'))}</td>
                        <td className="ui-num">{formatMoneyWithCny(sumBy('paid_usd'), sumBy('paid_cny'))}</td>
                        <td className="ui-num">{formatMoneyWithCny(sumBy('remaining_usd'), sumBy('remaining_cny'))}</td>
                        <td />
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card title="Yuklar" icon="📦" count={cargoRows.length}>
              {cargoRows.length === 0 ? (
                <EmptyState>Yuk yo&apos;q</EmptyState>
              ) : (
                <div className="ui-table-wrap">
                  <table className="ui-table">
                    <thead>
                      <tr>
                        <th>Yuk</th>
                        <th>Mijoz</th>
                        <th>Zayavka</th>
                        <th className="ui-num">Miqdor</th>
                        <th className="ui-num">Ulush</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cargoRows.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <div className="ui-cell">
                              <strong>{row.name || '—'}</strong>
                              {row.model && <small>{row.model}</small>}
                            </div>
                          </td>
                          <td>{row.receiver_name || (row.receiver_id ? `#${row.receiver_id}` : '—')}</td>
                          <td>
                            {row.zayavka_id ? (
                              <Link to={`/zayavka/${row.zayavka_id}`} className="ui-link">
                                {row.zayavka_name || `#${row.zayavka_id}`}
                              </Link>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="ui-num">{row.quantity ?? '—'}</td>
                          <td className="ui-num">
                            {row.amount_usd != null || row.amount_cny != null ? formatMoneyWithCny(row.amount_usd, row.amount_cny) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          <Card title="Agent ledger" icon="📒" count={data.ledger_entries?.length || 0}>
            {!data.ledger_entries?.length ? (
              <EmptyState>Yozuv yo&apos;q</EmptyState>
            ) : (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Sana</th>
                      <th>Tur</th>
                      <th className="ui-num">Summa</th>
                      <th>Zayavka</th>
                      <th>Izoh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.ledger_entries.map((row) => (
                      <tr key={row.id}>
                        <td className="ui-muted">{formatDateTime(row.created_at)}</td>
                        <td>{ledgerTypeLabel(row.entry_type)}</td>
                        <td className={`ui-num ${row.direction === 'plus' ? 'ui-amount--out' : 'ui-amount--in'}`}>
                          {row.direction === 'plus' ? '+' : '−'} {formatMoneyWithCny(row.amount_usd, row.amount_cny)}
                        </td>
                        <td>
                          {row.zayavka_id ? (
                            <Link to={`/zayavka/${row.zayavka_id}`} className="ui-link">
                              {row.zayavka_name || `#${row.zayavka_id}`}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="ui-truncate ui-col-comment">{row.comment || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Pul harakatlari" icon="↔" count={data.movements?.length || 0}>
            {!data.movements?.length ? (
              <EmptyState>Harakat yo&apos;q</EmptyState>
            ) : (
              <MoliyaMovementsTable movements={data.movements} voidingId={voidingId} onVoid={handleVoid} />
            )}
          </Card>
        </>
      )}

      <Modal open={payOpen} title="Agentga to'lov" onClose={() => !saving && setPayOpen(false)} closeDisabled={saving}>
        <form className="ui-stack" onSubmit={handlePay}>
          <Banner tone="info">
            {item?.label || `#${id}`}
            {item ? ` · agent qoldiq ${formatMoneyWithCny(agentRemainingUsd(item), agentRemainingCny(item))}` : ''}
          </Banner>
          <Fields two>
            <MoneyPairInputs label="Summa" limit={partyLimit} usd={amountUsd} cny={amountCny} onUsd={setAmountUsd} onCny={setAmountCny} />
            <Field label="Izoh" wide>
              <textarea rows={2} className="ui-textarea" value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
          </Fields>
          <div className="ui-dialog__inline-actions">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(clientPay)} title="Mijoz nomidan agentga to'lov" onClose={() => !saving && setClientPay(null)} closeDisabled={saving}>
        {clientPay ? (
          <form className="ui-stack" onSubmit={handleClientPay}>
            <InfoGrid
              items={[
                { label: 'Mijoz', value: clientPay.receiver_name || `#${clientPay.receiver_id}` },
                { label: 'Ulush', value: formatMoneyWithCny(clientPay.charged_usd, clientPay.charged_cny) },
                { label: "To'lagan", value: formatMoneyWithCny(clientPay.paid_usd, clientPay.paid_cny) },
                { label: 'Qolgan', value: formatMoneyWithCny(clientPay.remaining_usd, clientPay.remaining_cny) },
                {
                  label: 'Mijoz balansi',
                  value: clientBalance ? formatMoneyWithCny(clientBalance.usd, clientBalance.cny) : '—',
                },
              ]}
            />
            <p className="ui-muted ui-text-sm">Kompaniya mijoz balansidan agentga to&apos;laydi</p>
            <Fields two>
              <MoneyPairInputs
                label="Agentga"
                limit={clientPayLimit(clientPay)}
                usd={clientUsd}
                cny={clientCny}
                onUsd={setClientUsd}
                onCny={setClientCny}
              />
              <Field label="Izoh" wide>
                <textarea rows={2} className="ui-textarea" value={clientComment} onChange={(e) => setClientComment(e.target.value)} />
              </Field>
            </Fields>
            <AdvanceUsageNote balance={clientBalance} pay={clientPayTotal} />
            <div className="ui-dialog__inline-actions">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <AgentAdvancePayModal
        open={Boolean(advancePosition)}
        agentId={data?.agent_id}
        positions={advancePositions}
        advance={advance}
        initialPosition={advancePosition}
        onClose={() => setAdvancePosition(null)}
        onSaved={async () => {
          setAdvancePosition(null)
          await load()
        }}
      />
    </Page>
  )
}

export default MoliyaChiqimDetailPage
