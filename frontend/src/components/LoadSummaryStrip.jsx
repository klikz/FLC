import { formatCnyApprox, formatUsd } from '../utils/money'

function LoadSummaryStrip({
  quantity,
  weightKg,
  volumeM3,
  amount,
  allocatedAmount,
  amountMatches,
  showAmount = false,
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
              {formatUsd(amount)}
              {usdCnyRate > 0 ? (
                <span className="load-summary-strip__fx"> {formatCnyApprox(amount, usdCnyRate)}</span>
              ) : null}
            </strong>
          </div>
          <div className="load-summary-strip__item">
            <span>Yig&apos;indi</span>
            <strong>
              {formatUsd(allocatedAmount)}
              {usdCnyRate > 0 ? (
                <span className="load-summary-strip__fx">
                  {' '}
                  {formatCnyApprox(allocatedAmount, usdCnyRate)}
                </span>
              ) : null}
            </strong>
          </div>
          <div className="load-summary-strip__item">
            <span>Tekshiruv</span>
            <strong className={amountMatches ? 'is-ok' : 'is-bad'}>
              {amountMatches ? 'Mos' : 'Mos emas'}
            </strong>
          </div>
        </>
      )}
    </div>
  )
}

export default LoadSummaryStrip
