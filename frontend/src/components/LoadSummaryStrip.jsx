import { formatCnyApproxMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'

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
    <div className="load-summary-strip">
      <div className="load-summary-strip__item">
        <span>Soni</span>
        <strong>{quantity || 0}</strong>
      </div>
      <div className="load-summary-strip__item">
        <span>Og&apos;irlik</span>
        <strong>{Number(weightKg || 0).toFixed(1)} kg</strong>
      </div>
      <div className="load-summary-strip__item">
        <span>Hajm</span>
        <strong>{Number(volumeM3 || 0).toFixed(2)} m³</strong>
      </div>
      {showAmount && (
        <>
          <div className="load-summary-strip__item">
            <span>Summa</span>
            <strong>
              {formatUsdMasked(amount, canViewMoney)}
              {canViewMoney && usdCnyRate > 0 ? (
                <span className="load-summary-strip__fx">
                  {' '}
                  {formatCnyApproxMasked(amount, usdCnyRate, true)}
                </span>
              ) : !canViewMoney ? (
                <span className="load-summary-strip__fx"> {MONEY_MASK}</span>
              ) : null}
            </strong>
          </div>
          <div className="load-summary-strip__item">
            <span>Yig&apos;indi</span>
            <strong>
              {formatUsdMasked(allocatedAmount, canViewMoney)}
              {canViewMoney && usdCnyRate > 0 ? (
                <span className="load-summary-strip__fx">
                  {' '}
                  {formatCnyApproxMasked(allocatedAmount, usdCnyRate, true)}
                </span>
              ) : !canViewMoney ? (
                <span className="load-summary-strip__fx"> {MONEY_MASK}</span>
              ) : null}
            </strong>
          </div>
          <div className="load-summary-strip__item">
            <span>Tekshiruv</span>
            <strong className={canViewMoney ? (amountMatches ? 'is-ok' : 'is-bad') : undefined}>
              {canViewMoney ? (amountMatches ? 'Mos' : 'Mos emas') : MONEY_MASK}
            </strong>
          </div>
        </>
      )}
    </div>
  )
}

export default LoadSummaryStrip
