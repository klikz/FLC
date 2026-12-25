import { formatCnyApproxMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'

function fx(amount, canViewMoney, usdCnyRate) {
  if (!canViewMoney) return <small> {MONEY_MASK}</small>
  if (usdCnyRate > 0) return <small> {formatCnyApproxMasked(amount, usdCnyRate, true)}</small>
  return null
}

function LoadSummaryStrip({
  quantity,
  weightKg,
  volumeM3,
  amount,
  allocatedAmount,
  amountMatches,
  showAmount = false,
  canViewMoney = true,
  usdCnyRate = 0,
}) {
  return (
    <div className="ui-stack">
      <div className="ui-load">
        <div className="ui-load__item">
          <span>Soni</span>
          <strong>{quantity || 0}</strong>
        </div>
        <div className="ui-load__item">
          <span>Og&apos;irlik</span>
          <strong>{Number(weightKg || 0).toFixed(1)} kg</strong>
        </div>
        <div className="ui-load__item">
          <span>Hajm</span>
          <strong>{Number(volumeM3 || 0).toFixed(2)} m³</strong>
        </div>
      </div>
      {showAmount && (
        <div className="ui-load">
          <div className="ui-load__item">
            <span>Summa</span>
            <strong>
              {formatUsdMasked(amount, canViewMoney)}
              {fx(amount, canViewMoney, usdCnyRate)}
            </strong>
          </div>
          <div className="ui-load__item">
            <span>Yig&apos;indi</span>
            <strong>
              {formatUsdMasked(allocatedAmount, canViewMoney)}
              {fx(allocatedAmount, canViewMoney, usdCnyRate)}
            </strong>
          </div>
          <div className={`ui-load__item${canViewMoney ? (amountMatches ? ' is-ok' : ' is-bad') : ''}`}>
            <span>Tekshiruv</span>
            <strong>{canViewMoney ? (amountMatches ? 'Mos' : 'Mos emas') : MONEY_MASK}</strong>
          </div>
        </div>
      )}
    </div>
  )
}

export default LoadSummaryStrip
