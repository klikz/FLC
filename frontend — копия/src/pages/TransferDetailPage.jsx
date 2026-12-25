import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Modal from '../components/Modal'
import useSignedUploadUrls from '../hooks/useSignedUploadUrls'
import { addWarehouseTransferExtraCost, fetchWarehouseTransfer } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { formatCnyMasked, formatCnyApproxMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'

function isImagePath(path) {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(path))
}

function TransferDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const fromTransit = location.pathname.startsWith('/ombor/xitoy-tranzit')
  const backTo = fromTransit ? '/ombor/xitoy-tranzit' : '/ombor/ichki/kirim'
  const backLabel = fromTransit ? '← Xitoy-tranzitga qaytish' : '← Ichki kirimga qaytish'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [preview, setPreview] = useState(null)
  const [extraDialogOpen, setExtraDialogOpen] = useState(false)
  const [extraAmount, setExtraAmount] = useState('')
  const [extraComment, setExtraComment] = useState('')
  const [savingExtra, setSavingExtra] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setData(null)
      setExtraDialogOpen(false)
      setExtraAmount('')
      setExtraComment('')
      setLoading(true)
      try {
        const response = await fetchWarehouseTransfer(id)
        if (active) setData(response)
      } catch {
        if (active) setData(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  const transfer = data?.transfer
  const unitCosts = data?.unit_costs || []
  const extraCostEntries = data?.extra_cost_entries || []
  const files = data?.files || {}
  const transportDocs = files.transport_docs || []
  const driverDocs = files.driver_docs || []
  const uploadPaths = [...transportDocs, ...driverDocs]
  const signedUrls = useSignedUploadUrls(uploadPaths)

  const totalCostUsd = Number(transfer?.amount_usd || 0) + Number(transfer?.extra_costs_usd || 0)
  const canViewMoney = data?.can_view_money !== false
  const extraCostsLocked = Boolean(transfer?.extra_costs_locked)
  const extraFormValid =
    Number(extraAmount) > 0 && String(extraComment || '').trim().length > 0

  const closeExtraDialog = () => {
    if (savingExtra) return
    setExtraDialogOpen(false)
    setExtraAmount('')
    setExtraComment('')
  }

  const openExtraDialog = () => {
    if (!canViewMoney || extraCostsLocked) return
    setExtraAmount('')
    setExtraComment('')
    setExtraDialogOpen(true)
  }

  const handleAddExtraCost = async () => {
    if (!transfer || !extraFormValid) return
    setSavingExtra(true)
    try {
      const response = await addWarehouseTransferExtraCost(id, extraAmount, extraComment)
      setData((current) => ({
        ...current,
        transfer: response.transfer || current?.transfer,
        unit_costs: response.unit_costs || current?.unit_costs,
        extra_cost_entries: response.extra_cost_entries || current?.extra_cost_entries,
      }))
      setExtraDialogOpen(false)
      setExtraAmount('')
      setExtraComment('')
    } catch {
      // toast
    } finally {
      setSavingExtra(false)
    }
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <Link to={backTo} className="back-link">
          {backLabel}
        </Link>
        <h1>Transfer #{id}</h1>
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && !transfer && <p className="content-message">Transfer topilmadi</p>}
      {!loading && transfer && (
        <div className="zayavka-detail">
          <div className="info-grid info-grid--transfer-meta">
            <article className="info-item">
              <span className="info-item__label">Qayerdan</span>
              <span className="info-item__value">{transfer.from_warehouse_name}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Qayerga</span>
              <span className="info-item__value">{transfer.to_warehouse_name}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Mashina</span>
              <span className="info-item__value">{transfer.car_number}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Agent</span>
              <span className="info-item__value">{transfer.agent_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Sana</span>
              <span className="info-item__value">{transfer.loading_date}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yetib borish sanasi</span>
              <span className="info-item__value">{transfer.expected_arrival_date || '—'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Status</span>
              <span className="info-item__value">{transfer.status}</span>
            </article>
          </div>

          <div className="zayavka-detail__section bid-section--costs">
            <h2>Xarajatlar</h2>
            <div className="bid-cost-summary">
              <div className="bid-cost-summary__item">
                <span>Summa</span>
                <strong>{formatUsdMasked(transfer.amount_usd, canViewMoney)}</strong>
                {canViewMoney && Number(transfer.usd_cny_rate) > 0 ? (
                  <small>{formatCnyApproxMasked(transfer.amount_usd, transfer.usd_cny_rate, true)}</small>
                ) : !canViewMoney ? (
                  <small>{MONEY_MASK}</small>
                ) : null}
              </div>
              <div className="bid-cost-summary__item">
                <span>Qo&apos;shimcha</span>
                <strong>{formatUsdMasked(transfer.extra_costs_usd, canViewMoney)}</strong>
                {canViewMoney && Number(transfer.usd_cny_rate) > 0 ? (
                  <small>{formatCnyApproxMasked(transfer.extra_costs_usd, transfer.usd_cny_rate, true)}</small>
                ) : !canViewMoney ? (
                  <small>{MONEY_MASK}</small>
                ) : null}
              </div>
              <div className="bid-cost-summary__item">
                <span>Jami</span>
                <strong>{formatUsdMasked(totalCostUsd, canViewMoney)}</strong>
                {canViewMoney && Number(transfer.usd_cny_rate) > 0 ? (
                  <small>{formatCnyApproxMasked(totalCostUsd, transfer.usd_cny_rate, true)}</small>
                ) : !canViewMoney ? (
                  <small>{MONEY_MASK}</small>
                ) : null}
              </div>
              <div className="bid-cost-summary__item">
                <span>Kurs</span>
                <strong>{canViewMoney ? transfer.usd_cny_rate || '—' : MONEY_MASK}</strong>
              </div>
            </div>

            <div className="tracking-extra-edit">
              <button
                type="button"
                className="primary-button"
                onClick={openExtraDialog}
                disabled={!canViewMoney || extraCostsLocked}
              >
                Qo&apos;shimcha xarajat qo&apos;shish
              </button>
              {extraCostsLocked ? (
                <p className="zayavka-form__hint">Transfer uchun to&apos;lov qilingan</p>
              ) : null}
            </div>

            {extraCostEntries.length > 0 && (
              <div className="table-wrap tracking-extra-entries">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Sana</th>
                      <th>Summa ($)</th>
                      <th>Summa (¥)</th>
                      <th>Sabab</th>
                      <th>Kim</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extraCostEntries.map((row) => (
                      <tr key={row.id}>
                        <td>{formatDateTime(row.created_at)}</td>
                        <td>{formatUsdMasked(row.amount_usd, canViewMoney)}</td>
                        <td>{formatCnyMasked(row.amount_cny, canViewMoney)}</td>
                        <td>{row.comment || '—'}</td>
                        <td>
                          {row.created_by_username || (row.created_by ? `#${row.created_by}` : '—')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {unitCosts.length > 0 && (
              <div className="table-wrap">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Mahsulot</th>
                      <th>Agent</th>
                      <th>Miqdor</th>
                      <th>Summa ($)</th>
                      <th>Summa (¥)</th>
                      <th>Donasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unitCosts.map((row) => (
                      <tr key={row.id}>
                        <td>{row.cargo_name || `#${row.cargo_item_id}`}</td>
                        <td>{row.agent_name || '—'}</td>
                        <td>{row.shipped_quantity}</td>
                        <td>{formatUsdMasked(row.amount_usd, canViewMoney)}</td>
                        <td>{formatCnyMasked(row.amount_cny, canViewMoney)}</td>
                        <td>
                          {canViewMoney
                            ? `${formatUsdMasked(row.unit_cost, true)} / ${formatCnyMasked(row.unit_cost_cny, true)}`
                            : MONEY_MASK}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="zayavka-detail__section">
            <h2>Transport hujjatlari</h2>
            {transportDocs.length === 0 && <p className="content-message">Hujjatlar yo&apos;q</p>}
            <div className="zayavka-files-grid">
              {transportDocs.map((path) => {
                const url = signedUrls[path]
                return (
                  <button
                    key={path}
                    type="button"
                    className="zayavka-file-card"
                    onClick={() => url && setPreview({ path, url, kind: isImagePath(path) ? 'image' : 'file' })}
                    disabled={!url}
                  >
                    {isImagePath(path) && url ? (
                      <img src={url} alt={path} className="zayavka-file-card__thumb" />
                    ) : (
                      <div className="ram-file-preview ram-file-preview--pdf zayavka-file-card__pdf">
                        <span>FILE</span>
                        <small>{path.split('/').pop()}</small>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="zayavka-detail__section">
            <h2>Haydovchi hujjatlari</h2>
            {driverDocs.length === 0 && <p className="content-message">Hujjatlar yo&apos;q</p>}
            <div className="zayavka-files-grid">
              {driverDocs.map((path) => {
                const url = signedUrls[path]
                return (
                  <button
                    key={path}
                    type="button"
                    className="zayavka-file-card"
                    onClick={() => url && setPreview({ path, url, kind: isImagePath(path) ? 'image' : 'file' })}
                    disabled={!url}
                  >
                    {isImagePath(path) && url ? (
                      <img src={url} alt={path} className="zayavka-file-card__thumb" />
                    ) : (
                      <div className="ram-file-preview ram-file-preview--pdf zayavka-file-card__pdf">
                        <span>FILE</span>
                        <small>{path.split('/').pop()}</small>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(preview)}
        title={preview?.path?.split('/').pop() || 'Fayl'}
        onClose={() => setPreview(null)}
      >
        {preview?.kind === 'image' ? (
          <img src={preview.url} alt={preview.path} className="zayavka-preview-modal__image" />
        ) : (
          <div className="zayavka-preview-modal__download">
            <p>{preview?.path?.split('/').pop()}</p>
            <a href={preview?.url} download className="primary-button">
              Yuklab olish
            </a>
          </div>
        )}
      </Modal>

      {extraDialogOpen && (
        <div className="dialog-overlay" onClick={closeExtraDialog}>
          <div className="dialog-card" onClick={(event) => event.stopPropagation()}>
            <div className="dialog-card__titlebar">
              <h2 className="dialog-card__title">Qo&apos;shimcha xarajat qo&apos;shish</h2>
            </div>
            <div className="dialog-card__body">
              <label className="resolve-dialog__field">
                <span>Summa ($)</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={extraAmount}
                  disabled={savingExtra}
                  onChange={(event) => setExtraAmount(event.target.value)}
                  placeholder="0.00"
                />
                <span className="zayavka-form__hint zayavka-form__hint--fixed">
                  {extraAmount !== '' && Number(transfer?.usd_cny_rate) > 0
                    ? formatCnyApproxMasked(extraAmount, transfer.usd_cny_rate, true)
                    : 'Mahsulot tan narxi qayta hisoblanadi'}
                </span>
              </label>
              <label className="resolve-dialog__field">
                <span>Sabab</span>
                <textarea
                  rows={3}
                  value={extraComment}
                  disabled={savingExtra}
                  onChange={(event) => setExtraComment(event.target.value)}
                  placeholder="Qo'shimcha xarajat sababi..."
                />
              </label>
              <div className="dialog-card__actions">
                <button
                  type="button"
                  className="ghost-button"
                  disabled={savingExtra}
                  onClick={closeExtraDialog}
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={!extraFormValid || savingExtra}
                  onClick={() => void handleAddExtraCost()}
                >
                  {savingExtra ? 'Saqlanmoqda...' : 'Tasdiqlash'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default TransferDetailPage
