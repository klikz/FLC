import './HarajatlarCard.css'

/**
 * Dual-currency cost card: Ombor / Agent / Qo'shimcha.
 * USD and CNY can both be filled (no convert, no sibling clear).
 */
export default function HarajatlarCard({
  values,
  onChange,
  canView = true,
  mask = '••••',
}) {
  function setField(key, value) {
    onChange({ ...values, [key]: value })
  }

  const rows = [
    {
      title: 'Ombor xarajati',
      hint: 'Ombor balansiga',
      usd: 'amount_usd',
      cny: 'amount_cny',
    },
    {
      title: 'Agent xarajati',
      hint: 'Agent qarziga',
      usd: 'agent_amount_usd',
      cny: 'agent_amount_cny',
    },
    {
      title: "Qo'shimcha harajatlar",
      hint: 'Agent qarziga',
      usd: 'extra_costs_usd',
      cny: 'extra_costs_cny',
    },
  ]

  return (
    <div className="harajatlar-card" role="group" aria-label="Harajatlar">
      <div className="harajatlar-card__header">
        <h2 className="harajatlar-card__title">Harajatlar</h2>
        <p className="harajatlar-card__subtitle">
          USD va ¥ birga mumkin — convert yo&apos;q
        </p>
      </div>
      <div className="harajatlar-card__body">
        {rows.map((row) => (
          <div key={row.usd} className="harajatlar-card__row">
            <div className="harajatlar-card__label">
              <span className="harajatlar-card__name">{row.title}</span>
              <span className="harajatlar-card__hint">{row.hint}</span>
            </div>
            <label className="harajatlar-card__field">
              <span className="harajatlar-card__prefix">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                aria-label={`${row.title} USD`}
                placeholder={canView ? 'USD' : mask}
                value={canView ? values[row.usd] ?? '' : ''}
                disabled={!canView}
                onChange={(e) => setField(row.usd, e.target.value)}
              />
            </label>
            <label className="harajatlar-card__field">
              <span className="harajatlar-card__prefix">¥</span>
              <input
                type="number"
                min="0"
                step="0.01"
                aria-label={`${row.title} CNY`}
                placeholder={canView ? 'CNY' : mask}
                value={canView ? values[row.cny] ?? '' : ''}
                disabled={!canView}
                onChange={(e) => setField(row.cny, e.target.value)}
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  )
}
