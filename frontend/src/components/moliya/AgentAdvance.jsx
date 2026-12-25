import { useMemo, useState } from 'react'
import Modal from '../Modal'
import { createCashMovement } from '../../services/api'
import { formatMoneyWithCny } from '../../utils/agentReport'
import {
  CASH_KIND,
  agentAdvancePayLimit,
  exceedsAgentAdvance,
  hasMoney,
  moneyInputValue,
  newIdempotencyKey,
  parseMoneyInput,
} from '../../utils/moliya'
import { Banner, Button, Field, Fields } from '../../ui'
import { MoneyPairInputs } from './MoliyaShared'

function GrantForm({ agents, initialAgentId, onSaved, saving, setSaving }) {
  const [agentId, setAgentId] = useState(initialAgentId ? String(initialAgentId) : '')
  const [usd, setUsd] = useState('')
  const [cny, setCny] = useState('')
  const [comment, setComment] = useState('')
  // Bitta modal = bitta idempotency kaliti: xatodan keyin qayta bosish ikki marta yozmaydi.
  const [idempotencyKey] = useState(newIdempotencyKey)

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving || !agentId) return
    const amountUsd = parseMoneyInput(usd)
    const amountCny = parseMoneyInput(cny)
    if (!(amountUsd > 0.004) && !(amountCny > 0.004)) return
    setSaving(true)
    try {
      await createCashMovement(
        {
          kind: CASH_KIND.AGENT_ADVANCE_GRANT,
          agent_id: Number(agentId),
          amount_usd: amountUsd,
          amount_cny: amountCny,
          comment: comment.trim(),
          idempotency_key: idempotencyKey,
        },
        'chiqim',
      )
      await onSaved()
    } catch {
      // xato toast orqali ko'rsatiladi; modal ochiq qoladi
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="ui-stack" onSubmit={handleSubmit}>
      <Fields two>
        <Field label="Agent" required wide>
          <select className="ui-select" required value={agentId} onChange={(e) => setAgentId(e.target.value)}>
            <option value="">Tanlang</option>
            {agents.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <MoneyPairInputs label="Summa" limit={{ usd: 1, cny: 1 }} usd={usd} cny={cny} onUsd={setUsd} onCny={setCny} noMax />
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
  )
}

/** Agentga oldindan pul berish (kassa chiqimi). */
export function AgentAdvanceGrantModal({ open, agents, initialAgentId, onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  return (
    <Modal open={open} title="Agentga oldindan berish" onClose={() => !saving && onClose()} closeDisabled={saving}>
      {open ? (
        <GrantForm agents={agents} initialAgentId={initialAgentId} onSaved={onSaved} saving={saving} setSaving={setSaving} />
      ) : null}
    </Modal>
  )
}

function PayForm({ agentId, positions, advance, initialPosition, onSaved, saving, setSaving }) {
  const [receiverId, setReceiverId] = useState(initialPosition ? String(initialPosition.receiver_id) : '')
  const [positionKey, setPositionKey] = useState(initialPosition?.key || '')
  const initialLimit = agentAdvancePayLimit(initialPosition, advance)
  const [usd, setUsd] = useState(moneyInputValue(initialLimit.usd))
  const [cny, setCny] = useState(moneyInputValue(initialLimit.cny))
  const [comment, setComment] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey)

  const receivers = useMemo(() => {
    const byId = new Map()
    for (const row of positions) {
      if (!byId.has(row.receiver_id)) byId.set(row.receiver_id, row.receiver_name || `#${row.receiver_id}`)
    }
    return [...byId.entries()].map(([id, name]) => ({ id, name }))
  }, [positions])

  const receiverPositions = positions.filter((row) => String(row.receiver_id) === receiverId)
  const position = positions.find((row) => row.key === positionKey) || null
  const limit = agentAdvancePayLimit(position, advance)
  const pay = { usd: parseMoneyInput(usd), cny: parseMoneyInput(cny) }
  const advanceShort = Boolean(position) && (!hasMoney(limit) || exceedsAgentAdvance(pay, advance))

  function selectPosition(key, list) {
    const next = list.find((row) => row.key === key) || null
    const nextLimit = agentAdvancePayLimit(next, advance)
    setPositionKey(key)
    setUsd(moneyInputValue(nextLimit.usd))
    setCny(moneyInputValue(nextLimit.cny))
    setIdempotencyKey(newIdempotencyKey())
  }

  function selectReceiver(id) {
    const list = positions.filter((row) => String(row.receiver_id) === id)
    setReceiverId(id)
    selectPosition(list.length === 1 ? list[0].key : '', list)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving || !position || advanceShort) return
    const amountUsd = pay.usd
    const amountCny = pay.cny
    if (!(amountUsd > 0.004) && !(amountCny > 0.004)) return
    const payload = {
      kind: CASH_KIND.AGENT_ADVANCE_APPLY,
      agent_id: Number(agentId),
      receiver_id: Number(position.receiver_id),
      amount_usd: amountUsd,
      amount_cny: amountCny,
      comment: comment.trim(),
      idempotency_key: idempotencyKey,
    }
    if (position.kind === 'transfer') payload.warehouse_transfer_id = Number(position.id)
    else payload.tracking_id = Number(position.id)
    setSaving(true)
    try {
      await createCashMovement(payload, 'chiqim')
      await onSaved()
    } catch {
      // xato toast orqali ko'rsatiladi; modal ochiq qoladi
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="ui-stack" onSubmit={handleSubmit}>
      <Banner tone="info">Avans qoldig&apos;i: {formatMoneyWithCny(advance?.usd, advance?.cny)}</Banner>
      <p className="ui-muted ui-text-sm">Mijoz balansi o&apos;zgarmaydi, summa agent avansidan yechiladi</p>
      <Fields two>
        <Field label="Mijoz" required>
          <select className="ui-select" required value={receiverId} onChange={(e) => selectReceiver(e.target.value)}>
            <option value="">Tanlang</option>
            {receivers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Pozitsiya" required>
          <select
            className="ui-select"
            required
            value={positionKey}
            disabled={!receiverId}
            onChange={(e) => selectPosition(e.target.value, receiverPositions)}
          >
            <option value="">Tanlang</option>
            {receiverPositions.map((row) => (
              <option key={row.key} value={row.key}>
                {row.kind === 'transfer' ? 'Transfer · ' : ''}
                {row.label} · {formatMoneyWithCny(row.owed.usd, row.owed.cny)}
              </option>
            ))}
          </select>
        </Field>
        {position ? (
          <MoneyPairInputs label="Summa" limit={limit} usd={usd} cny={cny} onUsd={setUsd} onCny={setCny} />
        ) : null}
        <Field label="Izoh" wide>
          <textarea rows={2} className="ui-textarea" value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
      </Fields>
      {advanceShort ? <Banner tone="danger">Agent avansi yetarli emas</Banner> : null}
      <div className="ui-dialog__inline-actions">
        <Button type="submit" variant="primary" disabled={saving || !position || advanceShort}>
          {saving ? 'Saqlanmoqda...' : "To'lash"}
        </Button>
      </div>
    </form>
  )
}

/** Agent avansidan tanlangan mijoz pozitsiyasiga to'lov. */
export function AgentAdvancePayModal({ open, agentId, positions, advance, initialPosition, onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  return (
    <Modal open={open} title="Agent avansidan to'lov" onClose={() => !saving && onClose()} closeDisabled={saving}>
      {open ? (
        <PayForm
          agentId={agentId}
          positions={positions}
          advance={advance}
          initialPosition={initialPosition}
          onSaved={onSaved}
          saving={saving}
          setSaving={setSaving}
        />
      ) : null}
    </Modal>
  )
}
