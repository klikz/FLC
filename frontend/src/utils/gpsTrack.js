const EARTH_RADIUS_M = 6371000

export function haversineMeters(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function formatDistance(meters) {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(2)} km`
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h} soat ${m} daq`
  if (m > 0) return `${m} daq ${s} s`
  return `${s} s`
}

// Ketma-ket har ikki nuqta orasidagi masofa, vaqt va o'rtacha tezlik (km/soat).
export function buildSegments(points) {
  const segments = []
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1]
    const to = points[i]
    const meters = haversineMeters(from, to)
    const seconds = (new Date(to.recorded_at) - new Date(from.recorded_at)) / 1000
    const speedKmh = seconds > 0 ? meters / 1000 / (seconds / 3600) : 0
    segments.push({
      from,
      to,
      meters,
      seconds,
      speedKmh,
      mid: [(from.lat + to.lat) / 2, (from.lng + to.lng) / 2],
      label: `${formatDistance(meters)} · ${formatDuration(seconds)} · ${speedKmh.toFixed(1)} km/soat`,
    })
  }
  return segments
}
