export const roleLabels = {
  admin: 'Administrator',
  user: 'Foydalanuvchi',
}

export const roleOptions = [
  { value: 'user', label: 'Foydalanuvchi' },
  { value: 'admin', label: 'Administrator' },
]

export const zayavkaTypeOptions = [
  { value: 'tayyor_maxsulot', label: 'Tayyor maxsulot' },
  { value: 'xom_ashyo', label: 'Xom ashyo yoki ehtiyor qismlari' },
  { value: 'uskuna', label: 'Uskuna (oborudonanie)' },
]

export const zayavkaTypeLabels = Object.fromEntries(
  zayavkaTypeOptions.map((option) => [option.value, option.label]),
)

export function emptyCargoItem(measurementUnitId = '') {
  return {
    name: '',
    model: '',
    quantity: '',
    weight: '',
    volume_m3: '',
    measurement_unit_id:
      measurementUnitId === '' || measurementUnitId == null ? '' : String(measurementUnitId),
    batch: '',
  }
}

/** Qatorda kamida bitta maydon to'ldirilganmi. */
export function isFilledCargoRow(item) {
  return Boolean(
    item.name.trim() ||
      item.model.trim() ||
      item.quantity !== '' ||
      item.weight !== '' ||
      item.volume_m3 !== '' ||
      item.batch.trim(),
  )
}

/** To'ldirilgan, lekin majburiy maydonlari to'liq bo'lmagan qator. */
export function isInvalidCargoRow(item) {
  if (!isFilledCargoRow(item)) return false
  return (
    !item.name.trim() ||
    item.quantity === '' ||
    Number(item.quantity) <= 0 ||
    item.weight === '' ||
    Number(item.weight) < 0 ||
    item.volume_m3 === '' ||
    Number(item.volume_m3) < 0 ||
    item.measurement_unit_id === '' ||
    Number(item.measurement_unit_id) <= 0
  )
}

/** Prefer "Dona (dona)" as the default measurement unit. */
export function defaultMeasurementUnitId(units = []) {
  const match = units.find((unit) => {
    const shortName = String(unit.short_name || '').trim().toLowerCase()
    const name = String(unit.name || '').trim().toLowerCase()
    return shortName === 'dona' || name === 'dona'
  })
  return match ? String(match.id) : ''
}
