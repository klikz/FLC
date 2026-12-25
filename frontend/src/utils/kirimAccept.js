export function isExceptionAmountRequired(rejectedQuantity) {

  return Number(rejectedQuantity) > 0

}



export function validateKirimAcceptPayload({

  rejected_quantity: rejectedQuantity,

  amount_usd: amountUSD,

}) {

  const rejected = Number(rejectedQuantity) || 0

  const amount = Number(amountUSD) || 0

  if (rejected > 0 && amount <= 0) {

    return 'Muammo summasini USD ($) da kiriting'

  }

  if (rejected === 0 && amount > 0) {

    return 'Rad etilgan miqdor bo\'lmaganda summa kiritilmaydi'

  }

  return ''

}



export function buildKirimAcceptPayload(dialog) {

  const rejectedQuantity = Number(dialog.rejected_quantity) || 0

  const payload = {

    received_quantity: Number(dialog.received_quantity),

    accepted_quantity: Number(dialog.accepted_quantity),

    rejected_quantity: rejectedQuantity,

    amount_usd: rejectedQuantity > 0 ? Number(dialog.amount_usd) || 0 : 0,

    exception_code: rejectedQuantity > 0 ? dialog.exception_code : '',

    comment: dialog.comment,

  }

  if (rejectedQuantity > 0 && Number(dialog.usd_cny_rate) > 0) {

    payload.usd_cny_rate = Number(dialog.usd_cny_rate)

  }

  return payload

}

/** Kelgan son kutilgan qoldiqdan farq qilsa izoh majburiy. */
export function isKirimCommentRequired(receivedQuantity, expectedQuantity) {
  return Math.abs((Number(receivedQuantity) || 0) - (Number(expectedQuantity) || 0)) > 1e-9
}

/** Kelgan/qabul/rad maydonlari bir-biriga bog'langan holda yangilanadi. */
export function applyKirimField(current, field, value) {
  if (!current) return current
  const next = { ...current, [field]: value }
  const received = Number(next.received_quantity) || 0
  if (field === 'accepted_quantity') {
    next.rejected_quantity = Math.max(received - (Number(value) || 0), 0)
  }
  // Kelgan son o'zgarsa (kam yoki ko'p) rad saqlanadi, qolgani qabulga o'tadi.
  if (field === 'received_quantity' || field === 'rejected_quantity') {
    next.accepted_quantity = Math.max(received - (Number(next.rejected_quantity) || 0), 0)
  }
  return next
}
