import { roundMoney } from './money'

export function scaleCargoLoad(item, shippedQuantity) {
  const planned = Number(item?.quantity) || 0
  const shipped = Number(shippedQuantity) || 0
  const ratio = planned > 0 ? shipped / planned : 0
  const weightKg = (Number(item?.weight) || 0) * ratio
  const volumeM3 = (Number(item?.volume_m3) || 0) * ratio
  return { weightKg, volumeM3, planned, shipped, ratio }
}

export function computeChargeableShares(items, maxWeightKg, maxVolumeM3) {
  const wMax = Number(maxWeightKg) || 0
  const vMax = Number(maxVolumeM3) || 0
  return items.map((item) => {
    const weightShare = wMax > 0 ? item.weightKg / wMax : 0
    const volumeShare = vMax > 0 ? item.volumeM3 / vMax : 0
    const cw = Math.max(weightShare, volumeShare)
    return { ...item, weightShare, volumeShare, cw }
  })
}

export function allocateAmountByCW(itemsWithCW, totalAmount) {
  const total = Number(totalAmount) || 0
  const sumCW = itemsWithCW.reduce((sum, item) => sum + (item.cw || 0), 0)
  if (itemsWithCW.length === 0) {
    return []
  }
  if (sumCW <= 0) {
    const even = total / itemsWithCW.length
    return itemsWithCW.map((item, index) => ({
      ...item,
      amount: index === itemsWithCW.length - 1
        ? roundMoney(total - even * (itemsWithCW.length - 1))
        : roundMoney(even),
    }))
  }

  let allocated = 0
  return itemsWithCW.map((item, index) => {
    if (index === itemsWithCW.length - 1) {
      return { ...item, amount: roundMoney(total - allocated) }
    }
    const amount = roundMoney(total * (item.cw / sumCW))
    allocated += amount
    return { ...item, amount }
  })
}

export function summarizeLoad(items, maxWeightKg, maxVolumeM3, totalAmount = 0) {
  const usedWeightKg = items.reduce((sum, item) => sum + (item.weightKg || 0), 0)
  const usedVolumeM3 = items.reduce((sum, item) => sum + (item.volumeM3 || 0), 0)
  const allocatedAmount = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const freeWeightKg = Math.max((Number(maxWeightKg) || 0) - usedWeightKg, 0)
  const freeVolumeM3 = Math.max((Number(maxVolumeM3) || 0) - usedVolumeM3, 0)
  return {
    usedWeightKg,
    usedVolumeM3,
    freeWeightKg,
    freeVolumeM3,
    weightOver: usedWeightKg > (Number(maxWeightKg) || 0) + 1e-6,
    volumeOver: usedVolumeM3 > (Number(maxVolumeM3) || 0) + 1e-6,
    allocatedAmount: roundMoney(allocatedAmount),
    amountMatches: Math.abs((Number(totalAmount) || 0) - allocatedAmount) < 0.01,
  }
}

export function buildPricedCargoLines({
  selectedItems,
  shippedQuantities,
  maxWeightKg,
  maxVolumeM3,
  totalAmount,
}) {
  const scaled = selectedItems.map((item) => {
    const load = scaleCargoLoad(item, shippedQuantities[item.id] ?? item.quantity)
    return {
      id: item.id,
      zayavka_id: item.zayavka_id,
      zayavka_name: item.zayavka_name,
      name: item.name,
      model: item.model,
      ...load,
    }
  }).filter((item) => item.shipped > 0)

  const withCW = computeChargeableShares(scaled, maxWeightKg, maxVolumeM3)
  const priced = allocateAmountByCW(withCW, totalAmount)
  const summary = summarizeLoad(priced, maxWeightKg, maxVolumeM3, totalAmount)
  return { lines: priced, summary }
}
