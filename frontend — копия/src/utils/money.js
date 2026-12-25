export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function toCny(usd, rate) {
  return roundMoney((Number(usd) || 0) * (Number(rate) || 0))
}

export function toUsd(cny, rate) {
  const fx = Number(rate) || 0
  if (fx <= 0) return 0
  return roundMoney((Number(cny) || 0) / fx)
}

export const MONEY_MASK = '*******'

export function formatUsd(value) {
  const amount = Number(value) || 0
  return `$${amount.toLocaleString('uz-UZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export function formatCny(value) {
  const amount = Number(value) || 0
  return `${amount.toLocaleString('uz-UZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ¥`
}

export function formatCnyApprox(usd, rate) {
  return `≈ ${formatCny(toCny(usd, rate))}`
}

export function formatUsdMasked(value, canView) {
  return canView ? formatUsd(value) : MONEY_MASK
}

export function formatCnyMasked(value, canView) {
  return canView ? formatCny(value) : MONEY_MASK
}

export function formatCnyApproxMasked(usd, rate, canView) {
  return canView ? formatCnyApprox(usd, rate) : MONEY_MASK
}

export function formatMoneyTextMasked(text, canView) {
  return canView ? text : MONEY_MASK
}
