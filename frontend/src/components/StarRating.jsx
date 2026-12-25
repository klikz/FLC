const STARS = [1, 2, 3, 4, 5]

/**
 * 1–5 yulduzcha baho. onChange berilsa interaktiv: tanlangan yulduzni qayta bosish — bahoni tozalaydi.
 * showValue — o'rtacha qiymatni (masalan 4.3) yonida ko'rsatadi.
 */
function StarRating({ value, onChange, disabled = false, size, showValue = false, count, title }) {
  const numeric = Number(value) || 0
  const rounded = Math.round(numeric)
  const interactive = typeof onChange === 'function'
  const className = ['ui-stars', size === 'sm' && 'ui-stars--sm', interactive && 'ui-stars--interactive']
    .filter(Boolean)
    .join(' ')

  return (
    <span className={className} title={title} role={interactive ? 'radiogroup' : 'img'} aria-label={`Baho: ${numeric || 0} / 5`}>
      {STARS.map((star) =>
        interactive ? (
          <button
            key={star}
            type="button"
            className={`ui-stars__star${star <= rounded ? ' is-on' : ''}`}
            disabled={disabled}
            role="radio"
            aria-checked={star === rounded}
            aria-label={`${star} yulduz`}
            onClick={() => onChange(star === rounded ? 0 : star)}
          >
            ★
          </button>
        ) : (
          <span key={star} className={`ui-stars__star${star <= rounded ? ' is-on' : ''}`} aria-hidden="true">
            ★
          </span>
        ),
      )}
      {showValue && (
        <span className="ui-stars__value">
          {numeric > 0 ? numeric.toFixed(1) : '—'}
          {count != null && ` (${count})`}
        </span>
      )}
    </span>
  )
}

export default StarRating
