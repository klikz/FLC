import { Progress } from '../ui'

function formatNum(value, digits = 2) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(digits)
}

function CapacityRow({ label, used, max, unit, digits, over, hardLimit }) {
  const pct = max > 0 ? (used / max) * 100 : 0
  const free = Math.max(max - used, 0)
  const tone = over ? (hardLimit ? 'danger' : 'warn') : pct >= 85 ? 'warn' : 'success'
  return (
    <div className={`ui-capacity__row${over ? ' is-over' : ''}`}>
      <div className="ui-capacity__label">
        <span>{label}</span>
        <strong>
          {formatNum(used, digits)} / {formatNum(max, digits)} {unit}
        </strong>
      </div>
      <Progress value={pct} tone={tone} />
      <span className={over ? 'ui-field__error' : 'ui-field__hint'}>
        {over
          ? hardLimit
            ? `Limitdan oshdi — +${formatNum(used - max, digits)} ${unit}`
            : `Default dan yuqori — +${formatNum(used - max, digits)} ${unit}`
          : `Bo'sh: ${formatNum(free, digits)} ${unit}`}
      </span>
    </div>
  )
}

function TruckCapacityMeter({
  maxWeightKg = 0,
  maxVolumeM3 = 0,
  usedWeightKg = 0,
  usedVolumeM3 = 0,
  weightOver = false,
  volumeOver = false,
  /** true: og'irlik limitdan oshishi xato; false: ogohlantirish. */
  weightHardLimit = false,
  /** true: hajm limitdan oshishi xato; false: ogohlantirish. */
  volumeHardLimit = false,
}) {
  return (
    <div className="ui-capacity">
      <CapacityRow
        label="Og'irlik"
        used={usedWeightKg}
        max={maxWeightKg}
        unit="kg"
        digits={1}
        over={weightOver}
        hardLimit={weightHardLimit}
      />
      <CapacityRow
        label="Hajm"
        used={usedVolumeM3}
        max={maxVolumeM3}
        unit="m³"
        digits={2}
        over={volumeOver}
        hardLimit={volumeHardLimit}
      />
    </div>
  )
}

export default TruckCapacityMeter
