const CARGO_LOCATION_LABELS = {
  pending: 'Kutilmoqda',
  ortilgan: 'Ortilgan (yo‘lda)',
  tashqi_omborda: 'Tashqi omborda',
  yolda_ichki: 'Yo‘lda ichki-ombor',
  ichki_omborda: 'Ichki omborda',
}

export function formatDateTime(value, fallback = '-') {
  if (!value) return fallback
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('uz-UZ')
}

export function formatDate(value, fallback = '-') {
  if (!value) return fallback
  const raw = String(value)
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('uz-UZ')
}

export function getCargoLocationLabel(status) {
  return CARGO_LOCATION_LABELS[status] || status || '-'
}

export function getRequestErrorState(error) {
  return error?.response?.status === 404 ? 'not-found' : 'error'
}
