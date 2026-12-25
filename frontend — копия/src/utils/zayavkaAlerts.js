export const ALERT_FILTERS = {
  ALL: 'all',
  OVERDUE: 'overdue',
  EXCEPTIONS: 'exceptions',
}

export function shouldShowOverdueSection(filter) {
  return filter === ALERT_FILTERS.ALL || filter === ALERT_FILTERS.OVERDUE
}

export function shouldShowExceptionsSection(filter) {
  return filter === ALERT_FILTERS.ALL || filter === ALERT_FILTERS.EXCEPTIONS
}

export function getEmptyAlertMessage({ filter, summary, overdueCount, exceptionCount, loading }) {
  if (loading) {
    return null
  }
  if (filter === ALERT_FILTERS.OVERDUE && overdueCount === 0) {
    return 'Kechikkan muddatlar topilmadi'
  }
  if (filter === ALERT_FILTERS.EXCEPTIONS && exceptionCount === 0) {
    return 'Ochiq muammolar topilmadi'
  }
  if ((summary?.total || 0) === 0) {
    return "Hozircha alertlar yo'q — barcha yuklar vaqtida ortilgan va qabul qilingan"
  }
  return null
}

export function getExceptionWarehouseLink(warehouseType, options = {}) {
  const basePath = warehouseType === 'ichki' ? '/ombor/ichki/muammolar' : '/ombor/muammolar'
  const warehouseId = Number(options.warehouseId || options.warehouse_id) || 0
  const exceptionId = Number(options.exceptionId || options.exception_id) || 0
  const params = new URLSearchParams()
  if (warehouseId > 0) {
    params.set('warehouse_id', String(warehouseId))
  }
  if (exceptionId > 0) {
    params.set('exception_id', String(exceptionId))
  }
  const query = params.toString()
  return query ? `${basePath}?${query}` : basePath
}

export function getOverdueActionLink(item) {
  if (item?.type === 'overdue_loading') {
    return {
      href: `/zayavka/${item.zayavka_id || item.entity_id}`,
      label: 'Zayavka',
    }
  }
  if (item?.type === 'overdue_tracking') {
    return {
      href: `/tracking/${item.entity_id}`,
      label: 'Tracking',
    }
  }
  return {
    href: `/ombor/ichki/transfer/${item.entity_id}`,
    label: 'Transfer',
  }
}
