const DAY_MS = 24 * 60 * 60 * 1000

/** Holat → UI badge/progress rangi. */
export const ARRIVAL_TONE = {
  late: 'danger',
  today: 'success',
  soon: 'warn',
  transit: 'info',
  unknown: undefined,
}

function parseDay(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''))
  if (!match) return null
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function todayUtc(now) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

/**
 * Tracking yetib borish holati (ortilish va kutilgan yetib borish sanasi bo'yicha).
 * tone: 'late' | 'today' | 'soon' | 'transit' | 'unknown'
 * progress: 0..100 — yo'lning necha foizi o'tgani (sanalar bo'lmasa null).
 */
export function getArrivalStatus(loadingDate, expectedArrivalDate, now = new Date()) {
  const today = todayUtc(now)
  const start = parseDay(loadingDate)
  const end = parseDay(expectedArrivalDate)

  let progress = null
  if (start !== null && end !== null && end > start) {
    progress = Math.min(Math.max(((today - start) / (end - start)) * 100, 0), 100)
  } else if (start !== null && end !== null) {
    progress = today >= end ? 100 : 0
  }

  if (end === null) {
    return { tone: 'unknown', label: 'Sana belgilanmagan', daysLeft: null, progress }
  }
  const daysLeft = Math.round((end - today) / DAY_MS)
  if (daysLeft < 0) {
    return { tone: 'late', label: `${Math.abs(daysLeft)} kun kechikdi`, daysLeft, progress }
  }
  if (daysLeft === 0) {
    return { tone: 'today', label: 'Bugun yetib keladi', daysLeft, progress }
  }
  if (daysLeft <= 2) {
    return { tone: 'soon', label: `${daysLeft} kun qoldi`, daysLeft, progress }
  }
  return { tone: 'transit', label: `${daysLeft} kun qoldi`, daysLeft, progress }
}

/** Ortilish va yetib borish sanalari orasidagi kunlar (sanalardan biri yo'q bo'lsa null). */
export function tripDays(loadingDate, expectedArrivalDate) {
  const start = parseDay(loadingDate)
  const end = parseDay(expectedArrivalDate)
  if (start === null || end === null) return null
  return Math.round((end - start) / DAY_MS)
}
