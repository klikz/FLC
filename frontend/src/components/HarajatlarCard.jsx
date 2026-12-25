import { formatMoneyWithCny } from '../utils/agentReport'
import { Card } from '../ui'

const DEFAULT_TITLES = {
  warehouse: "Ombor to'lovi",
  agent: "Agent to'lovi",
  extra: "Qo'shimcha to'lovlar",
}

function buildRows(titles, extraRows, warehouseHint, agentHint, extraHint, hideWarehouse) {
  const t = { ...DEFAULT_TITLES, ...titles }
  return [
    ...(hideWarehouse ? [] : [{ title: t.warehouse, hint: warehouseHint, usd: 'amount_usd', cny: 'amount_cny' }]),
    { title: t.agent, hint: agentHint, usd: 'agent_amount_usd', cny: 'agent_amount_cny' },
    { title: t.extra, hint: extraHint, usd: 'extra_costs_usd', cny: 'extra_costs_cny' },
    ...extraRows,
  ]
}

/**
 * Ikki valyutali xarajatlar: Ombor / Agent / Qo'shimcha (+ ixtiyoriy qo'shimcha qatorlar).
 * USD va CNY birga kiritilishi mumkin (konvertatsiya yo'q).
 */
export default function HarajatlarCard({ values, onChange, canView = true, mask = '••••', titles, extraRows = [], warehouseHint = 'Ombor balansiga', agentHint = 'Agent qarziga', extraHint = 'Agent qarziga', hideWarehouse = false }) {
  const ROWS = buildRows(titles, extraRows, warehouseHint, agentHint, extraHint, hideWarehouse)
  function setField(key, value) {
    onChange({ ...values, [key]: value })
  }

  const sum = (key) => ROWS.reduce((acc, row) => acc + (Number(values[row[key]]) || 0), 0)

  return (
    <Card title="Xarajatlar" icon="💵">
      <div className="ui-costs" role="group" aria-label="Xarajatlar" title="USD va ¥ birga kiritilishi mumkin — konvertatsiya yo'q">
        {ROWS.map((row) => (
          <div key={row.usd} className="ui-costs__row">
            <div className="ui-costs__name">
              <strong>{row.title}</strong>
              <small>{row.hint}</small>
            </div>
            {[
              { key: row.usd, sign: '$', label: 'USD' },
              { key: row.cny, sign: '¥', label: 'CNY' },
            ].map((cell) => (
              <label key={cell.key} className="ui-costs__input">
                <span aria-hidden="true">{cell.sign}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="ui-input ui-input--num"
                  aria-label={`${row.title} ${cell.label}`}
                  placeholder={canView ? '0.00' : mask}
                  value={canView ? (values[cell.key] ?? '') : ''}
                  disabled={!canView}
                  onChange={(event) => setField(cell.key, event.target.value)}
                />
              </label>
            ))}
          </div>
        ))}
        <div className="ui-costs__total">
          <span className="ui-muted">Jami</span>
          <strong>{canView ? formatMoneyWithCny(sum('usd'), sum('cny')) : mask}</strong>
        </div>
      </div>
    </Card>
  )
}
