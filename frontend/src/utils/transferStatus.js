/** Ombor transferi statusi (in_transit / partially_received / received) uchun matn. */
export function transferStatusLabel(status) {
  switch (status) {
    case 'in_transit':
      return "Yo'lda"
    case 'partially_received':
      return 'Qisman qabul'
    case 'received':
      return 'Qabul qilingan'
    default:
      return status || '—'
  }
}
