import { formatCny, formatUsd } from '../utils/money'

/**
 * USD va CNY summani convert qilmasdan ikki qatorda ko'rsatadi.
 * `signed` — farq uchun: manfiy qizil, musbat yashil.
 */
function Money2({ usd, cny, signed = false }) {
  const usdValue = Number(usd) || 0
  const cnyValue = Number(cny) || 0
  let tone = ''
  if (signed) {
    if (usdValue < -0.004 || cnyValue < -0.004) tone = 'ui-amount--neg'
    else if (usdValue > 0.004 || cnyValue > 0.004) tone = 'ui-amount--in'
  }
  return (
    <span className={`ui-money2 ${tone}`.trim()}>
      <span>{formatUsd(usdValue)}</span>
      <span className="ui-money2__cny">{formatCny(cnyValue)}</span>
    </span>
  )
}

export default Money2
