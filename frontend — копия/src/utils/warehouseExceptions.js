export const EXCEPTION_CODES = [
  { value: 'short_shipment', label: 'Kam keldi' },
  { value: 'damaged', label: 'Defekt / shikastlangan' },
  { value: 'wrong_item', label: 'Noto\'g\'ri mahsulot' },
  { value: 'quality_hold', label: 'Vaqtincha ushlab turish' },
  { value: 'refused', label: 'Qabul qilinmadi' },
]

export const EXCEPTION_STATUSES = [
  { value: 'open', label: 'Ochiq' },
  { value: 'under_review', label: 'Ko\'rib chiqilmoqda' },
  { value: 'resolved', label: 'Yopilgan' },
]

export function getExceptionCodeLabel(code) {
  return EXCEPTION_CODES.find((item) => item.value === code)?.label || code || '-'
}

export function formatExceptionCodes(codes) {
  if (!codes) {
    return ''
  }
  return codes
    .split(',')
    .map((code) => getExceptionCodeLabel(code.trim()))
    .filter(Boolean)
    .join(', ')
}

export function getExceptionStatusLabel(status) {
  return EXCEPTION_STATUSES.find((item) => item.value === status)?.label || status || '-'
}

export function getLoadStatusLabel(status) {
  if (status === 'not_loaded') return 'Ortilmagan'
  if (status === 'partial') return 'Qisman ortilgan'
  if (status === 'loaded') return 'Ortilgan'
  return status || '-'
}

export function getKirimAcceptanceStatusLabel(item) {
  const shipped = Number(item?.shipped_quantity) || 0
  const accepted = Number(item?.accepted_quantity) || 0
  const rejected = Number(item?.rejected_quantity) || 0
  const received = accepted + rejected

  if (received <= 0) {
    return 'Qabul kutilmoqda'
  }
  if (item?.is_complete || (shipped > 0 && received >= shipped)) {
    return 'Yakunlangan'
  }
  return 'Qisman qabul qilingan'
}
