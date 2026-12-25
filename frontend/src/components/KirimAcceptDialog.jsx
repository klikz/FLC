import { formatCnyApproxMasked, MONEY_MASK } from '../utils/money'
import { EXCEPTION_CODES } from '../utils/warehouseExceptions'
import { Banner, Button, Dialog, Field, Fields, InfoGrid } from '../ui'

const QTY_FIELDS = [
  { key: 'received_quantity', label: 'Kelgan', tone: 'info' },
  { key: 'accepted_quantity', label: 'Qabul', tone: 'success' },
  { key: 'rejected_quantity', label: 'Rad', tone: 'danger' },
]

/**
 * Kirim qabul qilish dialogi (tashqi va ichki ombor).
 * state: { received_quantity, accepted_quantity, rejected_quantity, exception_code, amount_usd, usd_cny_rate, comment }
 */
function KirimAcceptDialog({
  open,
  title = 'Kirim qabul qilish',
  subtitle,
  chips = [],
  stats = [],
  maxReceived,
  state,
  onChange,
  onCancel,
  onConfirm,
  busy,
  error,
  canViewMoney,
  usdCnyRate,
  commentRequired = false,
}) {
  if (!state) return null
  const rejected = Number(state.rejected_quantity) > 0
  const rate = Number(state.usd_cny_rate || usdCnyRate)

  return (
    <Dialog
      open={open}
      title={
        <>
          {title}
          {subtitle && <span className="ui-muted"> · {subtitle}</span>}
        </>
      }
      size="wide"
      busy={busy}
      onClose={onCancel}
      actions={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Bekor qilish
          </Button>
          <Button variant="primary" onClick={onConfirm} disabled={busy}>
            {busy ? 'Saqlanmoqda...' : 'Qabul qilish'}
          </Button>
        </>
      }
    >
      {chips.filter(Boolean).length > 0 && (
        <div className="ui-row">
          {chips.filter(Boolean).map((chip) => (
            <span key={chip} className="ui-chip">
              {chip}
            </span>
          ))}
        </div>
      )}
      {stats.length > 0 && <InfoGrid items={stats} />}

      <div className="ui-stack">
        <span className="ui-section-label">Miqdorlar · kelgan = qabul + rad</span>
        <div className="ui-qty3">
          {QTY_FIELDS.map((field) => (
            <label key={field.key} className={`ui-qty3__field ui-qty3__field--${field.tone}`}>
              <span>{field.label}</span>
              <input
                type="number"
                min="0"
                step="any"
                className="ui-input ui-input--num"
                max={field.key === 'received_quantity' ? maxReceived : state.received_quantity}
                value={state[field.key]}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            </label>
          ))}
        </div>
      </div>

      {rejected && (
        <div className="ui-stack">
          <span className="ui-section-label">Muammo ma&apos;lumotlari</span>
          <Fields two>
            <Field label="Muammo turi">
              <select
                className="ui-select"
                value={state.exception_code}
                onChange={(event) => onChange('exception_code', event.target.value)}
              >
                {EXCEPTION_CODES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Summa ($)"
              required={canViewMoney}
              hint={
                !canViewMoney
                  ? MONEY_MASK
                  : state.amount_usd !== '' && rate > 0
                    ? formatCnyApproxMasked(state.amount_usd, rate, true)
                    : undefined
              }
            >
              <input
                type="number"
                min="0"
                step="any"
                className="ui-input ui-input--num"
                value={canViewMoney ? state.amount_usd : ''}
                onChange={(event) => onChange('amount_usd', event.target.value)}
                disabled={!canViewMoney}
                placeholder={canViewMoney ? '0.00' : MONEY_MASK}
              />
            </Field>
          </Fields>
        </div>
      )}
      <Field
        label="Izoh"
        required={commentRequired}
        hint={commentRequired ? 'Kelgan son kutilgandan farq qiladi — sababini yozing' : undefined}
      >
        <textarea
          rows={2}
          className="ui-textarea"
          placeholder="Qisqa izoh..."
          value={state.comment}
          onChange={(event) => onChange('comment', event.target.value)}
        />
      </Field>
      {error && <Banner tone="danger">{error}</Banner>}
    </Dialog>
  )
}

export default KirimAcceptDialog
