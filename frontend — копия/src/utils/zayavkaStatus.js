function formatStatusProgress(item) {
  const planned = Number(item?.planned_cargo_quantity) || 0
  if (planned <= 0) {
    return ''
  }

  let done = null
  switch (item.status) {
    case 'chala_ortildi':
      done = Number(item.shipped_cargo_quantity) || 0
      break
    case 'chala_omborda':
      done = Number(item.accepted_cargo_quantity) || 0
      break
    case 'chala_yolda_ichki':
      done =
        (Number(item.accepted_ichki_quantity) || 0) +
        (Number(item.in_transit_ichki_quantity) || 0)
      break
    case 'chala_ichki_omborda':
      done = Number(item.accepted_ichki_quantity) || 0
      break
    default:
      return ''
  }

  return `${planned}/${done}`
}

export { formatStatusProgress }
