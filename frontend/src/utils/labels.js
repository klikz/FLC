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

/** Prefer "Dona (dona)" as the default measurement unit. */
export function defaultMeasurementUnitId(units = []) {
  const match = units.find((unit) => {
    const shortName = String(unit.short_name || '').trim().toLowerCase()
    const name = String(unit.name || '').trim().toLowerCase()
    return shortName === 'dona' || name === 'dona'
  })
  return match ? String(match.id) : ''
}
