/**
 * Virtual ro'yxat uchun ko'rinadigan qatorlar oralig'i.
 * Qaytaradi: { start, end } — [start, end) indekslar, overscan bilan kengaytirilgan.
 */
export function getVirtualRange({ scrollTop, height, rowHeight, count, overscan = 6 }) {
  if (count <= 0 || rowHeight <= 0) return { start: 0, end: 0 }
  const maxTop = Math.max(0, count * rowHeight - height)
  const top = Math.min(Math.max(0, scrollTop), maxTop)
  const first = Math.floor(top / rowHeight)
  const visible = Math.ceil(height / rowHeight) + 1
  const start = Math.max(0, first - overscan)
  const end = Math.min(count, first + visible + overscan)
  return { start, end: Math.max(start, end) }
}
