import { Link } from 'react-router-dom'

const cx = (...parts) => parts.filter(Boolean).join(' ')

export function Page({ className, children }) {
  return <section className={cx('ui-page', className)}>{children}</section>
}

export function PageHeader({ title, subtitle, back, badges, actions }) {
  return (
    <header className="ui-page__header">
      <div className="ui-page__heading">
        {back && (
          <Link to={back.to} className="ui-page__back">
            ← {back.label}
          </Link>
        )}
        <div className="ui-page__title-row">
          <h1 className="ui-page__title">{title}</h1>
          {badges}
        </div>
        {subtitle && <p className="ui-page__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ui-page__actions">{actions}</div>}
    </header>
  )
}

export function Card({ title, icon, count, actions, accent, flush, className, children, ...rest }) {
  return (
    <div className={cx('ui-card', accent && 'ui-card--accent', flush && 'ui-card--flush', className)} {...rest}>
      {(title || actions) && (
        <div className="ui-card__head">
          {title && (
            <h2 className="ui-card__title">
              {icon && <span aria-hidden="true">{icon}</span>}
              {title}
              {count !== undefined && <span className="ui-count">{count}</span>}
            </h2>
          )}
          {actions && <div className="ui-card__actions">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

export function Split({ aside, children }) {
  return (
    <div className="ui-split">
      <div className="ui-split__main">{children}</div>
      <aside className="ui-split__aside">{aside}</aside>
    </div>
  )
}

export function Fields({ two, className, children }) {
  return <div className={cx('ui-fields', two && 'ui-fields--2', className)}>{children}</div>
}

/** group=true — ichida tugmalar bo'lsa <label> o'rniga <div> (label bosilganda tugma bosilmasin). */
export function Field({ label, required, hint, hintTone, error, wide, group, className, children }) {
  const Tag = group ? 'div' : 'label'
  return (
    <Tag className={cx('ui-field', wide && 'ui-field--wide', className)} role={group ? 'group' : undefined}>
      {label && (
        <span className="ui-field__label">
          {label}
          {required && <em className="ui-req">*</em>}
        </span>
      )}
      {children}
      {error ? (
        <span className="ui-field__error">{error}</span>
      ) : hint ? (
        <span className={cx('ui-field__hint', hintTone === 'ok' && 'ui-field__hint--ok')}>{hint}</span>
      ) : null}
    </Tag>
  )
}

export function Button({ variant, size, block, className, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      className={cx(
        'ui-btn',
        variant && `ui-btn--${variant}`,
        size && `ui-btn--${size}`,
        block && 'ui-btn--block',
        className,
      )}
      {...rest}
    />
  )
}

export function ButtonLink({ variant, size, className, ...rest }) {
  return (
    <Link
      className={cx('ui-btn', variant && `ui-btn--${variant}`, size && `ui-btn--${size}`, className)}
      {...rest}
    />
  )
}

export function Badge({ tone, plain, className, children, ...rest }) {
  return (
    <span className={cx('ui-badge', tone && `ui-badge--${tone}`, plain && 'ui-badge--plain', className)} {...rest}>
      {children}
    </span>
  )
}

/** Ma'lumotlar bazasidagi rangli status (masalan, zayavka statusi). */
export function StatusPill({ color, children }) {
  return (
    <span className="ui-badge ui-status" style={{ '--tone': color || '#9a9a9a' }}>
      {children}
    </span>
  )
}

export function Count({ accent, children }) {
  return <span className={cx('ui-count', accent && 'ui-count--accent')}>{children}</span>
}

export function Plate({ large, to, children }) {
  const className = cx('ui-plate', large && 'ui-plate--lg')
  if (to) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    )
  }
  return <span className={className}>{children}</span>
}

export function Stats({ children }) {
  return <div className="ui-stats">{children}</div>
}

export function Stat({ label, value, unit, tone, children }) {
  return (
    <div className={cx('ui-stat', tone && `ui-stat--${tone}`)}>
      <span className="ui-stat__label">{label}</span>
      <strong className="ui-stat__value">
        {value}
        {unit && <small> {unit}</small>}
      </strong>
      {children}
    </div>
  )
}

export function Progress({ value, tone }) {
  const pct = Math.min(Math.max(Number(value) || 0, 0), 100)
  return (
    <div className={cx('ui-progress', tone && `ui-progress--${tone}`)} role="presentation">
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Banner({ tone = 'info', children, ...rest }) {
  return (
    <p className={`ui-banner ui-banner--${tone}`} {...rest}>
      {children}
    </p>
  )
}

export function EmptyState({ children }) {
  return <div className="ui-empty">{children}</div>
}

export function Skeleton({ rows = 3 }) {
  return (
    <div className="ui-skeleton" aria-label="Yuklanmoqda">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="ui-skeleton__bar" />
      ))}
    </div>
  )
}

export function SearchInput({ className, ...rest }) {
  return (
    <div className={cx('ui-search', className)}>
      <input type="search" className="ui-input" {...rest} />
    </div>
  )
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="ui-segmented" role="tablist" aria-label={label}>
      {options.map((option) => {
        const active = String(option.value) === String(value)
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={cx('ui-segmented__btn', active && 'is-active')}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.count !== undefined && <span className="ui-count">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Steps({ steps }) {
  return (
    <ol className="ui-steps" aria-label="Qadamlar">
      {steps.map((step, index) => (
        <li key={step.label} className={step.done ? 'is-done' : undefined}>
          <span className="ui-steps__dot">{step.done ? '✓' : index + 1}</span>
          {step.label}
        </li>
      ))}
    </ol>
  )
}

export function DescList({ items }) {
  return (
    <dl className="ui-dl">
      {items
        .filter((item) => !item.hidden)
        .map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value ?? '—'}</dd>
          </div>
        ))}
    </dl>
  )
}

/** Ixcham kalit–qiymat kartochkalari (detal sahifalar uchun). */
export function InfoGrid({ items }) {
  return (
    <div className="ui-kv">
      {items
        .filter((item) => !item.hidden)
        .map((item) => (
          <div key={item.label} className="ui-kv__item">
            <span className="ui-kv__label">{item.label}</span>
            <span className="ui-kv__value">{item.value ?? '—'}</span>
          </div>
        ))}
    </div>
  )
}

export function Checklist({ items }) {
  return (
    <ul className="ui-checklist">
      {items.map((item) => (
        <li key={item.label} className={item.done ? 'is-done' : undefined}>
          <span className="ui-checklist__mark" aria-hidden="true">
            {item.done ? '✓' : ''}
          </span>
          {item.label}
        </li>
      ))}
    </ul>
  )
}
