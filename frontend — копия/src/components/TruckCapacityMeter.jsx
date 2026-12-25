function formatNum(value, digits = 2) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(digits)
}

function TruckCapacityMeter({
  maxWeightKg = 0,
  maxVolumeM3 = 0,
  usedWeightKg = 0,
  usedVolumeM3 = 0,
  weightOver = false,
  volumeOver = false,
  /** When true: weight over Max is a hard error. When false: soft warn. */
  weightHardLimit = false,
  /** When true: volume over Max is a hard error. When false: soft warn. */
  volumeHardLimit = false,
}) {
  const weightPct = maxWeightKg > 0 ? Math.min((usedWeightKg / maxWeightKg) * 100, 140) : 0
  const volumePct = maxVolumeM3 > 0 ? Math.min((usedVolumeM3 / maxVolumeM3) * 100, 140) : 0
  const freeWeight = Math.max(maxWeightKg - usedWeightKg, 0)
  const freeVolume = Math.max(maxVolumeM3 - usedVolumeM3, 0)
  const weightTone = weightHardLimit ? 'is-error' : 'is-warn'
  const weightTextTone = weightHardLimit ? 'is-error-text' : 'is-warn-text'
  const volumeTone = volumeHardLimit ? 'is-error' : 'is-warn'
  const volumeTextTone = volumeHardLimit ? 'is-error-text' : 'is-warn-text'

  return (
    <div className="truck-capacity-meter">
      <div className="truck-capacity-meter__row">
        <div className="truck-capacity-meter__head">
          <span>Og&apos;irlik</span>
          <strong>
            {formatNum(usedWeightKg, 1)} / {formatNum(maxWeightKg, 1)} kg
          </strong>
        </div>
        <div className={`truck-capacity-meter__bar ${weightOver ? weightTone : ''}`}>
          <span style={{ width: `${Math.min(weightPct, 100)}%` }} />
        </div>
        <small className={weightOver ? weightTextTone : ''}>
          {weightOver
            ? weightHardLimit
              ? `Limitdan oshdi — yaratish mumkin emas (+${formatNum(usedWeightKg - maxWeightKg, 1)} kg)`
              : `Default dan yuqori (+${formatNum(usedWeightKg - maxWeightKg, 1)} kg)`
            : `Bo'sh: ${formatNum(freeWeight, 1)} kg`}
        </small>
      </div>

      <div className="truck-capacity-meter__row">
        <div className="truck-capacity-meter__head">
          <span>Hajm</span>
          <strong>
            {formatNum(usedVolumeM3, 2)} / {formatNum(maxVolumeM3, 2)} m³
          </strong>
        </div>
        <div className={`truck-capacity-meter__bar ${volumeOver ? volumeTone : ''}`}>
          <span style={{ width: `${Math.min(volumePct, 100)}%` }} />
        </div>
        <small className={volumeOver ? volumeTextTone : ''}>
          {volumeOver
            ? volumeHardLimit
              ? `Limitdan oshdi — yaratish mumkin emas (+${formatNum(usedVolumeM3 - maxVolumeM3, 2)} m³)`
              : `Default dan yuqori (+${formatNum(usedVolumeM3 - maxVolumeM3, 2)} m³)`
            : `Bo'sh: ${formatNum(freeVolume, 2)} m³`}
        </small>
      </div>
    </div>
  )
}

export default TruckCapacityMeter
