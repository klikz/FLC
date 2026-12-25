import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import { MoliyaMovementsTable, MoliyaSummary, ReceiverAccountPanel } from '../components/moliya/MoliyaShared'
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
  EMPTY_RECEIVER_ACCOUNT,
  currentMonthRange,
  newIdempotencyKey,
  parseMoneyInput,
  payableKey,
  receiverAccountFromResponse,
} from '../utils/moliya'
import { Button, Card, EmptyState, Field, Fields, Page, PageHeader, Skeleton } from '../ui'

const emptySummary = {
  balance_usd: 0,
  balance_cny: 0,
  receiver_advance_total_usd: 0,
  receiver_advance_total_cny: 0,
}

const month = currentMonthRange()

const emptyForm = { receiver_id: '', amount_usd: '', amount_cny: '', comment: '' }

// Bu sahifada faqat mijoz kirimi bekor qilinadi; agent/ombor to'lovlari o'z sahifasida.
const canVoidKirim = (item) => item.kind === CASH_KIND.RECEIVER_ADVANCE_IN

function PartyOwedCell({ name, usd, cny }) {
  const open = Number(usd) > 0.004 || Number(cny) > 0.004
  if (!name && !open) return '—'
  return (
    <div className="ui-cell ui-cell--end">
      <span className={open ? 'ui-amount--out' : undefined}>{formatMoneyWithCny(usd, cny)}</span>
      {name ? <small>{name}</small> : null}
    </div>
  )
}

function MoliyaKirimPage() {
  const [receivers, setReceivers] = useState([])
  const [movements, setMovements] = useState([])
  const [summary, setSummary] = useState(emptySummary)
  const [loading, setLoading] = useState(true)
  const [unpaid, setUnpaid] = useState([])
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
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [voidingId, setVoidingId] = useState(null)
  // Bitta modal = bitta idempotency kaliti: xatodan keyin qayta bosish ikki marta yozmaydi.
  const formKeyRef = useRef('')
  const submittingRef = useRef(false)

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
        if (active) {
          setUnpaid(data.items || [])
          setReceiverAccount(receiverAccountFromResponse(data))
        }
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

  const emptyMessage = useMemo(() => {
    if (loading || movements.length) return ''
    return "Hozircha harakat yo'q"
  }, [loading, movements.length])

  const showReceiverBalance = Boolean(filters.receiver_id)

  async function refreshAfterSave() {
    await load()
    const data = await fetchCashReceiverUnpaid(filters.receiver_id || undefined)
    setUnpaid(data.items || [])
    setReceiverAccount(receiverAccountFromResponse(data))
  }

  function openCreate() {
    formKeyRef.current = newIdempotencyKey()
    setForm({ ...emptyForm, receiver_id: filters.receiver_id || '' })
    setFormOpen(true)
  }

  // Mijozdan faqat oldindan pul olinadi — balansga tushadi, tracking/transferga bog'lanmaydi.
  async function handleCreate(event) {
    event.preventDefault()
    if (submittingRef.current || !form.receiver_id) return
    const usd = parseMoneyInput(form.amount_usd)
    const cny = parseMoneyInput(form.amount_cny)
    if (!(usd > 0.004) && !(cny > 0.004)) return
    submittingRef.current = true
    setSaving(true)
    try {
      await createCashMovement(
        {
          kind: CASH_KIND.RECEIVER_ADVANCE_IN,
          receiver_id: Number(form.receiver_id),
          amount_usd: usd,
          amount_cny: cny,
          comment: form.comment.trim(),
          idempotency_key: formKeyRef.current,
        },
        'kirim',
      )
      setFormOpen(false)
      await refreshAfterSave()
    } catch {
      // xato toast orqali ko'rsatiladi; forma va kalit saqlanadi
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  async function handleVoid(id) {
    if (!window.confirm('Bu kirimni bekor qilasizmi?')) return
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
    <Page>
      <PageHeader
        title="Moliya — Buyurtmachi mijozlar (Kirim)"
        subtitle="＋ Oldindan kirim — mijoz puli balansga tushadi. Agent va ombor to'lovlari o'z sahifalarida qilinadi"
        actions={
          <Button variant="primary" onClick={openCreate}>
            ＋ Oldindan kirim
          </Button>
        }
      />

      <MoliyaSummary summary={summary} />

      <Card>
        <Fields>
          <Field label="Tur">
            <select className="ui-select" value={filters.kind} onChange={(e) => setFilters((c) => ({ ...c, kind: e.target.value }))}>
              <option value="">Barcha tur</option>
              <option value={CASH_KIND.RECEIVER_TRACKING_IN}>Tracking uchun</option>
              <option value={CASH_KIND.RECEIVER_ADVANCE_IN}>Oldindan kirim</option>
              <option value={CASH_KIND.RECEIVER_ADVANCE_APPLY}>Oldindan hisobga</option>
              <option value={CASH_KIND.RECEIVER_CROSS_SETTLE}>Bog&apos;langan to&apos;lov</option>
              <option value={CASH_KIND.AGENT_PAYMENT_OUT}>Agent to&apos;lov</option>
              <option value={CASH_KIND.WAREHOUSE_PAYMENT_OUT}>Ombor to&apos;lov</option>
            </select>
          </Field>
          <Field label="Qabul qiluvchi">
            <select
              className="ui-select"
              value={filters.receiver_id}
              onChange={(e) => setFilters((c) => ({ ...c, receiver_id: e.target.value }))}
            >
              <option value="">Barchasi</option>
              {receivers.map((item) => (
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

      <Card title="Mijoz hisobi va to'lanmagan pozitsiyalar" icon="🧾" count={unpaid.length}>
        <ReceiverAccountPanel account={receiverAccount} single={showReceiverBalance} />
        {unpaidLoading ? (
          <Skeleton rows={3} />
        ) : unpaid.length === 0 ? (
          <EmptyState>To&apos;lanmagan yozuv yo&apos;q</EmptyState>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Manba</th>
                  {!showReceiverBalance ? <th>Qabul qiluvchi</th> : null}
                  <th>Zayavka</th>
                  <th className="ui-num">Hisoblangan</th>
                  <th className="ui-num">Agentga to&apos;lanmagan</th>
                  <th className="ui-num">Omborga to&apos;lanmagan</th>
                </tr>
              </thead>
              <tbody>
                {unpaid.map((item) => {
                  const isTracking = item.kind !== 'transfer'
                  const href = isTracking ? `/tracking/${item.id}` : `/moliya/chiqim/transfer/${item.id}`
                  return (
                    <tr key={payableKey(item)}>
                      <td>
                        <Link to={href} className="ui-link">
                          {item.kind === 'transfer' ? 'Transfer · ' : ''}
                          {item.label}
                        </Link>
                      </td>
                      {!showReceiverBalance ? <td>{item.receiver_name || '—'}</td> : null}
                      <td>{item.zayavka_name || (item.zayavka_id ? `#${item.zayavka_id}` : '—')}</td>
                      <td className="ui-num">{formatMoneyWithCny(item.charged_usd, item.charged_cny)}</td>
                      <td className="ui-num">
                        <PartyOwedCell name={item.agent_name} usd={item.receiver_agent_owed_usd} cny={item.receiver_agent_owed_cny} />
                      </td>
                      <td className="ui-num">
                        <PartyOwedCell
                          name={item.warehouse_name}
                          usd={item.receiver_warehouse_owed_usd}
                          cny={item.receiver_warehouse_owed_cny}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Qilingan to'lovlar" icon="↔" count={movements.length}>
        {loading ? (
          <Skeleton rows={4} />
        ) : emptyMessage ? (
          <EmptyState>{emptyMessage}</EmptyState>
        ) : (
          <MoliyaMovementsTable movements={movements} voidingId={voidingId} onVoid={handleVoid} canVoid={canVoidKirim} />
        )}
      </Card>

      <Modal open={formOpen} title="Oldindan kirim" onClose={() => !saving && setFormOpen(false)} closeDisabled={saving}>
        <form className="ui-stack" onSubmit={handleCreate}>
          <Fields two>
            <Field label="Qabul qiluvchi" required wide>
              <select
                className="ui-select"
                required
                value={form.receiver_id}
                onChange={(e) => setForm((c) => ({ ...c, receiver_id: e.target.value }))}
              >
                <option value="">Tanlang</option>
                {receivers.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Summa (USD)">
              <input
                type="number"
                min="0"
                step="0.01"
                className="ui-input ui-input--num"
                value={form.amount_usd}
                onChange={(e) => setForm((c) => ({ ...c, amount_usd: e.target.value }))}
              />
            </Field>
            <Field label="Summa (CNY)">
              <input
                type="number"
                min="0"
                step="0.01"
                className="ui-input ui-input--num"
                value={form.amount_cny}
                onChange={(e) => setForm((c) => ({ ...c, amount_cny: e.target.value }))}
              />
            </Field>
            <Field label="Izoh" wide>
              <textarea rows={2} className="ui-textarea" value={form.comment} onChange={(e) => setForm((c) => ({ ...c, comment: e.target.value }))} />
            </Field>
          </Fields>
          <div className="ui-dialog__inline-actions">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </div>
        </form>
      </Modal>
    </Page>
  )
}

export default MoliyaKirimPage
