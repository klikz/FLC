export function getAgentLedgerEntryTypeLabel(entryType) {
  switch (entryType) {
    case 'tracking_charge':
      return 'Yuk ortish'
    case 'transfer_charge':
      return 'Ichki yuklash'
    case 'warehouse_exception_charge':
      return 'Muammo'
    case 'agent_payment':
      return "To'lov"
    case 'agent_advance_settlement':
      return "Oldindan hisobga"
    default:
      return entryType || '-'
  }
}

export function getWarehouseLedgerEntryTypeLabel(entryType) {
  switch (entryType) {
    case 'warehouse_tracking_charge':
      return 'Ombor — yuk qabuli'
    case 'warehouse_transfer_charge':
      return 'Ombor — ichki yuklash'
    case 'warehouse_extra_charge':
      return 'Ombor — qo\'shimcha xarajat'
    case 'warehouse_payment':
      return "Ombor — to'lov"
    default:
      return entryType || '-'
  }
}

export function getAgentLedgerSourceLabel(entry) {
  if (entry.entry_type === 'tracking_charge' && entry.tracking_id) {
    return `Tracking #${entry.tracking_id}`
  }
  if (entry.entry_type === 'transfer_charge' && entry.warehouse_transfer_id) {
    return `Transfer #${entry.warehouse_transfer_id}`
  }
  if (entry.entry_type === 'warehouse_exception_charge' && entry.warehouse_exception_id) {
    return `Muammo #${entry.warehouse_exception_id}`
  }
  if (entry.entry_type === 'agent_payment') {
    if (entry.tracking_id) {
      return `Tracking #${entry.tracking_id}`
    }
    if (entry.warehouse_transfer_id) {
      return `Transfer #${entry.warehouse_transfer_id}`
    }
    return "Moliya to'lovi"
  }
  if (entry.warehouse_transfer_id) {
    return `Transfer #${entry.warehouse_transfer_id}`
  }
  return '-'
}

export function getAgentLedgerSourceHref(entry) {
  if (
    (entry.entry_type === 'tracking_charge' || entry.entry_type === 'agent_payment') &&
    entry.tracking_id
  ) {
    return `/tracking/${entry.tracking_id}`
  }
  if (
    entry.entry_type === 'warehouse_exception_charge' &&
    entry.warehouse_exception_id &&
    entry.warehouse_id
  ) {
    const basePath = entry.warehouse_transfer_id ? '/ombor/ichki/muammolar' : '/ombor/muammolar'
    return `${basePath}?warehouse_id=${entry.warehouse_id}&exception_id=${entry.warehouse_exception_id}`
  }
  if (entry.entry_type === 'warehouse_exception_charge' && entry.tracking_id) {
    return `/tracking/${entry.tracking_id}`
  }
  return ''
}

export function formatCnyAmount(value) {
  const amount = Number(value) || 0
  return `${amount.toLocaleString('uz-UZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ¥`
}

export function formatUsdAmount(value) {
  const amount = Number(value) || 0
  return `$${amount.toLocaleString('uz-UZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export function formatMoneyWithCny(usd, cny, rate) {
  const usdLabel = formatUsdAmount(usd)
  const cnyValue = cny != null && cny !== '' ? Number(cny) : null
  if (cnyValue != null && !Number.isNaN(cnyValue)) {
    return `${usdLabel} / ${formatCnyAmount(cnyValue)}`
  }
  if (Number(rate) > 0) {
    const approx = (Number(usd) || 0) * Number(rate)
    return `${usdLabel} / ${formatCnyAmount(approx)}`
  }
  return usdLabel
}

