import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import Modal from '../components/Modal'
import useSignedUploadUrls from '../hooks/useSignedUploadUrls'
import {
  addTrackingExtraCost,
  deleteTrackingFile,
  fetchCashPayableDetail,
  fetchTracking,
  uploadTrackingFiles,
} from '../services/api'
import { formatDateTime, getRequestErrorState } from '../utils/formatters'
import { formatMoneyWithCny } from '../utils/agentReport'
import { getArrivalStatus } from '../utils/trackingArrival'
import { formatCnyMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'
import {
  agentRemainingCny,
  agentRemainingUsd,
  formatPayableClients,
  warehouseRemainingCny,
  warehouseRemainingUsd,
} from '../utils/moliya'
import {
  formatExceptionCodes,
  getKirimAcceptanceStatusLabel,
} from '../utils/warehouseExceptions'

const fileSections = [
  {
    key: 'car_photos',
    label: 'Mashina rasmlari',
    icon: '📷',
    accept: 'image/*',
    empty: "Mashina rasmlari hali yuklanmagan",
  },
  {
    key: 'extra_docs',
    label: "Qo'shimcha hujjatlar",
    icon: '📄',
    accept: 'image/*,.pdf,application/pdf',
    empty: "Qo'shimcha hujjat yo'q",
  },
]

function isImageFile(path) {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(path))
}

function getFileExtensionLabel(path) {
  const name = path.split('/').pop() || ''
  const dot = name.lastIndexOf('.')
  if (dot < 0) {
    return 'FILE'
  }
  return name.slice(dot + 1).toUpperCase()
}

function TrackingDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)
  const [previewFile, setPreviewFile] = useState(null)
  const [uploadingType, setUploadingType] = useState('')
  const [deletingPath, setDeletingPath] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [extraDialogOpen, setExtraDialogOpen] = useState(false)
  const [extraAmountUsd, setExtraAmountUsd] = useState('')
  const [extraAmountCny, setExtraAmountCny] = useState('')
  const [extraComment, setExtraComment] = useState('')
  const [savingExtra, setSavingExtra] = useState(false)
  const [payable, setPayable] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      setData(null)
      setPreviewFile(null)
      setLoadState(null)
      setExtraDialogOpen(false)
      setExtraAmountUsd('')
      setExtraAmountCny('')
      setExtraComment('')
      setPayable(null)
      setLoading(true)
      try {
        const response = await fetchTracking(id)
        if (active) {
          setData(response)
        }
        try {
          const pay = await fetchCashPayableDetail({ kind: 'tracking', id })
          if (active) setPayable(pay)
        } catch {
          if (active) setPayable(null)
        }
      } catch (error) {
        if (active) {
          setLoadState(getRequestErrorState(error))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  const tracking = data?.tracking
  const cargoItems = data?.cargo_items || []
  const unitCosts = data?.unit_costs || []
  const extraCostEntries = data?.extra_cost_entries || []
  const files = data?.files || {}
  const uploadPaths = useMemo(
    () => [...(data?.files?.car_photos || []), ...(data?.files?.extra_docs || [])],
    [data?.files],
  )
  const signedUrls = useSignedUploadUrls(uploadPaths)

  const totalCostUsd =
    Number(tracking?.amount_usd || 0) +
    Number(tracking?.agent_amount_usd || 0) +
    Number(tracking?.extra_costs_usd || 0)
  const totalCostCny =
    Number(tracking?.amount_cny || 0) +
    Number(tracking?.agent_amount_cny || 0) +
    Number(tracking?.extra_costs_cny || 0)
  const canViewMoney = data?.can_view_money !== false
  const extraCostsLocked = Boolean(tracking?.extra_costs_locked)
  const extraUsd = Number(extraAmountUsd) || 0
  const extraCny = Number(extraAmountCny) || 0
  const extraFormValid =
    (extraUsd > 0.004 || extraCny > 0.004) && String(extraComment || '').trim().length > 0

  function moneyLabel(usd, cny) {
    if (!canViewMoney) return MONEY_MASK
    return formatMoneyWithCny(usd, cny)
  }

  const closeExtraDialog = () => {
    if (savingExtra) return
    setExtraDialogOpen(false)
    setExtraAmountUsd('')
    setExtraAmountCny('')
    setExtraComment('')
  }

  const openExtraDialog = () => {
    if (!canViewMoney || extraCostsLocked) return
    setExtraAmountUsd('')
    setExtraAmountCny('')
    setExtraComment('')
    setExtraDialogOpen(true)
  }

  const handleUpload = async (fileType, event) => {
    const selected = Array.from(event.target.files || [])
    event.target.value = ''
    if (selected.length === 0) return
    setUploadingType(fileType)
    try {
      const response = await uploadTrackingFiles(id, fileType, selected)
      setData((current) => ({
        ...current,
        files: response.files || current?.files || {},
      }))
    } catch {
      // toast
    } finally {
      setUploadingType('')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget?.path) return
    const path = deleteTarget.path
    setDeletingPath(path)
    try {
      const response = await deleteTrackingFile(id, path)
      setData((current) => ({
        ...current,
        files: response.files || current?.files || {},
      }))
      if (previewFile?.path === path) setPreviewFile(null)
      setDeleteTarget(null)
    } catch {
      // toast
    } finally {
      setDeletingPath('')
    }
  }

  const handleAddExtraCost = async () => {
    if (!tracking || !extraFormValid) return
    setSavingExtra(true)
    try {
      const response = await addTrackingExtraCost(id, extraUsd, extraCny, extraComment)
      setData((current) => ({
        ...current,
        tracking: response.tracking || current?.tracking,
        cargo_items: response.cargo_items || current?.cargo_items,
        unit_costs: response.unit_costs || current?.unit_costs,
        extra_cost_entries: response.extra_cost_entries || current?.extra_cost_entries,
      }))
      try {
        setPayable(await fetchCashPayableDetail({ kind: 'tracking', id }))
      } catch {
        // keep
      }
      setExtraDialogOpen(false)
      setExtraAmountUsd('')
      setExtraAmountCny('')
      setExtraComment('')
    } catch {
      // toast
    } finally {
      setSavingExtra(false)
    }
  }

  const renderFileSection = (section) => {
    const list = files[section.key] || []
    const uploading = uploadingType === section.key
    return (
      <div key={section.key} className="zv-card">
        <div className="zv-card__head">
          <h2>
            {section.icon} {section.label} <span className="zv-count">{list.length}</span>
          </h2>
          <label className={`secondary-button tr-upload${uploading ? ' is-busy' : ''}`}>
            {uploading ? 'Yuklanmoqda...' : "＋ Fayl qo'shish"}
            <input
              type="file"
              multiple
              hidden
              accept={section.accept}
              disabled={uploading || Boolean(deletingPath)}
              onChange={(event) => void handleUpload(section.key, event)}
            />
          </label>
        </div>
        {list.length === 0 && <div className="zv-empty tr-files-empty">{section.empty}</div>}
        {list.length > 0 && (
          <div className="zayavka-files-grid">
            {list.map((path) => {
              const url = signedUrls[path]
              const kind = isImageFile(path) ? 'image' : 'file'
              const isDeleting = deletingPath === path
              return (
                <div key={path} className="zayavka-file-card-wrap">
                  <button
                    type="button"
                    className="zayavka-file-card"
                    onClick={() => url && setPreviewFile({ path, url, kind })}
                    disabled={!url || isDeleting}
                  >
                    {kind === 'image' && url ? (
                      <img src={url} alt={path} className="zayavka-file-card__thumb" />
                    ) : (
                      <div className="ram-file-preview ram-file-preview--pdf zayavka-file-card__pdf">
                        <span>{getFileExtensionLabel(path)}</span>
                        <small>{path.split('/').pop()}</small>
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    className="zayavka-file-card__delete"
                    aria-label="Faylni o'chirish"
                    disabled={Boolean(deletingPath)}
                    onClick={(event) => {
                      event.stopPropagation()
                      setDeleteTarget({ path, name: path.split('/').pop() })
                    }}
                  >
                    {isDeleting ? '...' : '×'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const arrival = tracking
    ? getArrivalStatus(tracking.loading_date, tracking.expected_arrival_date)
    : null
  const qtyTotals = cargoItems.reduce(
    (acc, item) => {
      acc.planned += Number(item.planned_quantity ?? item.quantity) || 0
      acc.shipped += Number(item.shipped_quantity ?? item.quantity) || 0
      acc.accepted += Number(item.accepted_quantity) || 0
      acc.rejected += Number(item.rejected_quantity) || 0
      return acc
    },
    { planned: 0, shipped: 0, accepted: 0, rejected: 0 },
  )
  const acceptedPct =
    qtyTotals.shipped > 0
      ? Math.min(((qtyTotals.accepted + qtyTotals.rejected) / qtyTotals.shipped) * 100, 100)
      : 0

  return (
    <section className="content-card content-card--fill tracking-detail-page zv-page tr-page">
      <Link to="/tracking/royhat" className="back-link">
        ← Tracking ro&apos;yxati
      </Link>

      {loading && (
        <div className="zv-skeleton" aria-label="Yuklanmoqda">
          <div className="zv-skeleton__bar zv-skeleton__bar--title" />
          <div className="zv-skeleton__row">
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
          </div>
          <div className="zv-skeleton__bar zv-skeleton__bar--block" />
        </div>
      )}
      {!loading && (loadState === 'not-found' || (!loadState && !tracking)) && (
        <div className="zv-empty">Tracking topilmadi</div>
      )}
      {!loading && loadState === 'error' && (
        <p className="zv-banner zv-banner--error" role="alert">
          Tracking ma&apos;lumotlarini yuklab bo&apos;lmadi
        </p>
      )}

      {!loading && tracking && (
        <>
          <div className="zv-hero tr-hero">
            <div className="zv-hero__title">
              <span className="zv-hero__id">TRACKING #{tracking.id}</span>
              <h1 className="tr-hero__plate">
                <span className="chiqim-plate">{tracking.car_number || '—'}</span>
              </h1>
              <div className="zv-hero__badges">
                <span className={`tr-badge tr-badge--${arrival.tone}`}>{arrival.label}</span>
                {tracking.zayavka_id > 0 && (
                  <Link to={`/zayavka/${tracking.zayavka_id}`} className="zv-chip tr-chip-link">
                    Zayavka #{tracking.zayavka_id} {tracking.zayavka_name || ''}
                  </Link>
                )}
                <span className="zv-muted">Yaratilgan: {formatDateTime(tracking.created_at)}</span>
              </div>
            </div>
            <div className="zv-hero__actions">
              <Link to={`/moliya/chiqim/tracking/${id}`} className="secondary-button">
                💵 To&apos;lov detali
              </Link>
              <button
                type="button"
                className="primary-button"
                onClick={openExtraDialog}
                disabled={!canViewMoney || extraCostsLocked}
                title={extraCostsLocked ? "Tracking uchun to'lov qilingan" : undefined}
              >
                ＋ Qo&apos;shimcha xarajat
              </button>
            </div>
          </div>

          {tracking.has_open_exception && (
            <p className="zv-banner zv-banner--error" role="status">
              <strong>Muammo:</strong> bu trackingda {tracking.open_exception_count || 1} ta yopilmagan
              kirim muammosi bor. Yuklar jadvalini ko&apos;ring yoki{' '}
              <Link to="/ombor/muammolar">muammolar sahifasiga</Link> o&apos;ting.
            </p>
          )}
          {!tracking.has_open_exception && tracking.resolved_exception_count > 0 && (
            <p className="zv-banner zv-banner--info" role="status">
              Bu trackingda {tracking.resolved_exception_count} ta yopilgan kirim muammosi bor.
            </p>
          )}

          <div className="zv-card tr-journey">
            <div className="tr-journey__point">
              <small>Ortildi</small>
              <strong>{tracking.loading_date || '—'}</strong>
              <span>{tracking.agent_name || 'Agent —'}</span>
            </div>
            <div className="tr-journey__track" aria-hidden="true">
              <div className="tr-journey__line">
                <span
                  className={`tr-journey__fill tr-journey__fill--${arrival.tone}`}
                  style={{ width: `${arrival.progress ?? 0}%` }}
                />
                <span
                  className="tr-journey__truck"
                  style={{ left: `${arrival.progress ?? 0}%` }}
                >
                  🚚
                </span>
              </div>
            </div>
            <div className="tr-journey__point tr-journey__point--end">
              <small>Yetib borishi</small>
              <strong>{tracking.expected_arrival_date || '—'}</strong>
              <span>{tracking.warehouse_name || 'Ombor —'}</span>
            </div>
          </div>

          <div className="zv-kpis">
            <div className="zv-kpi">
              <span>Yuk pozitsiyalari</span>
              <strong>{cargoItems.length}</strong>
            </div>
            <div className="zv-kpi">
              <span>Ortilgan</span>
              <strong>
                {qtyTotals.shipped}
                {qtyTotals.planned !== qtyTotals.shipped && <small> / {qtyTotals.planned} reja</small>}
              </strong>
            </div>
            <div className="zv-kpi">
              <span>Qabul qilingan</span>
              <strong>
                {qtyTotals.accepted}
                <small> · {Math.round(acceptedPct)}%</small>
              </strong>
              <div className="zv-wh__bar">
                <span
                  style={{ width: `${acceptedPct}%` }}
                  className={acceptedPct >= 100 ? 'is-full' : undefined}
                />
              </div>
            </div>
            <div className="zv-kpi">
              <span>Jami xarajat</span>
              <strong className="tr-kpi-money">{moneyLabel(totalCostUsd, totalCostCny)}</strong>
            </div>
          </div>

          <div className="zv-card">
            <div className="zv-card__head">
              <h2>
                Ortilgan yuklar <span className="zv-count">{cargoItems.length}</span>
              </h2>
            </div>
            {cargoItems.length === 0 && <div className="zv-empty">Yuklar yo&apos;q</div>}
            {cargoItems.length > 0 && (
              <div className="table-wrap">
                <table className="data-table zv-view-table">
                  <thead>
                    <tr>
                      <th>Yuk</th>
                      <th>Qabul qiluvchi</th>
                      <th>Qabul jarayoni</th>
                      <th className="zv-cargo-table__num">Ulush</th>
                      <th>Holat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargoItems.map((item) => {
                      const shipped = Number(item.shipped_quantity ?? item.quantity) || 0
                      const planned = Number(item.planned_quantity ?? item.quantity) || 0
                      const accepted = Number(item.accepted_quantity) || 0
                      const rejected = Number(item.rejected_quantity) || 0
                      const pct = shipped > 0 ? Math.min(((accepted + rejected) / shipped) * 100, 100) : 0
                      const statusLabel = getKirimAcceptanceStatusLabel(item)
                      const statusTone =
                        statusLabel === 'Yakunlangan'
                          ? 'done'
                          : statusLabel === 'Qabul kutilmoqda'
                            ? 'wait'
                            : 'partial'
                      return (
                        <tr key={item.id} className={item.has_open_exception ? 'is-issue' : undefined}>
                          <td>
                            <div className="zv-cell-stack">
                              <strong>{item.name}</strong>
                              {item.model && <small>{item.model}</small>}
                              {item.has_open_exception ? (
                                <span className="zayavka-issue-label">
                                  {formatExceptionCodes(item.open_exception_codes) || 'Muammo'}
                                </span>
                              ) : item.resolved_exception_count > 0 ? (
                                <span className="zayavka-issue-label zayavka-issue-label--resolved">
                                  Yopilgan muammo
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td>{item.receiver_name || <span className="zv-muted">—</span>}</td>
                          <td>
                            <div className="zv-wh tr-accept">
                              <div className="zv-wh__bar">
                                <span
                                  style={{ width: `${pct}%` }}
                                  className={pct >= 100 ? 'is-full' : undefined}
                                />
                              </div>
                              <small>
                                Qabul <b>{accepted}</b> / ortilgan <b>{shipped}</b>
                                {rejected > 0 && (
                                  <>
                                    {' · '}
                                    <span className="tr-rejected">rad {rejected}</span>
                                  </>
                                )}
                                {planned !== shipped && ` · reja ${planned}`}
                              </small>
                            </div>
                          </td>
                          <td className="zv-cargo-table__num">
                            {canViewMoney ? formatMoneyWithCny(item.amount_usd, item.amount_cny) : MONEY_MASK}
                          </td>
                          <td>
                            <span className={`tr-status tr-status--${statusTone}`}>{statusLabel}</span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="zv-card">
            <div className="zv-card__head">
              <h2>Xarajatlar</h2>
              {extraCostsLocked && <span className="zv-chip">🔒 To&apos;lov qilingan</span>}
            </div>
            <div className="tr-costs">
              <div className="tr-cost">
                <span>Ombor</span>
                <strong>{moneyLabel(tracking.amount_usd, tracking.amount_cny)}</strong>
              </div>
              <div className="tr-cost">
                <span>Agent</span>
                <strong>{moneyLabel(tracking.agent_amount_usd, tracking.agent_amount_cny)}</strong>
              </div>
              <div className="tr-cost">
                <span>Qo&apos;shimcha</span>
                <strong>{moneyLabel(tracking.extra_costs_usd, tracking.extra_costs_cny)}</strong>
              </div>
              <div className="tr-cost tr-cost--total">
                <span>Jami</span>
                <strong>{moneyLabel(totalCostUsd, totalCostCny)}</strong>
              </div>
            </div>

            {payable?.item ? (
              <div className="tr-payable">
                <div>
                  <small>Agent qoldiq</small>
                  <strong>
                    {canViewMoney
                      ? formatMoneyWithCny(
                          agentRemainingUsd(payable.item),
                          agentRemainingCny(payable.item),
                        )
                      : MONEY_MASK}
                  </strong>
                </div>
                <div>
                  <small>Ombor qoldiq</small>
                  <strong>
                    {canViewMoney
                      ? formatMoneyWithCny(
                          warehouseRemainingUsd(payable.item),
                          warehouseRemainingCny(payable.item),
                        )
                      : MONEY_MASK}
                  </strong>
                </div>
                {payable.item.clients?.length ? (
                  <div className="tr-payable__clients">
                    <small>Mijozlar</small>
                    <span>
                      {formatPayableClients(
                        payable.item.clients,
                        canViewMoney ? undefined : () => MONEY_MASK,
                      )}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {extraCostEntries.length > 0 && (
              <div className="tr-subsection">
                <h3>Qo&apos;shimcha xarajatlar tarixi</h3>
                <div className="table-wrap">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th>Sana</th>
                        <th className="zv-cargo-table__num">Summa ($)</th>
                        <th className="zv-cargo-table__num">Summa (¥)</th>
                        <th>Sabab</th>
                        <th>Kim</th>
                      </tr>
                    </thead>
                    <tbody>
                      {extraCostEntries.map((row) => (
                        <tr key={row.id}>
                          <td className="data-table__date">{formatDateTime(row.created_at)}</td>
                          <td className="zv-cargo-table__num">{formatUsdMasked(row.amount_usd, canViewMoney)}</td>
                          <td className="zv-cargo-table__num">{formatCnyMasked(row.amount_cny, canViewMoney)}</td>
                          <td>{row.comment || '—'}</td>
                          <td>{row.created_by_username || (row.created_by ? `#${row.created_by}` : '—')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {unitCosts.length > 0 && (
              <details className="tr-details">
                <summary>
                  Mahsulot bo&apos;yicha tan narx <span className="zv-count">{unitCosts.length}</span>
                </summary>
                <div className="table-wrap">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th>Mahsulot</th>
                        <th>Agent</th>
                        <th className="zv-cargo-table__num">Miqdor</th>
                        <th className="zv-cargo-table__num">Summa ($)</th>
                        <th className="zv-cargo-table__num">Summa (¥)</th>
                        <th className="zv-cargo-table__num">Donasi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unitCosts.map((row) => (
                        <tr key={row.id}>
                          <td>{row.cargo_name || `#${row.cargo_item_id}`}</td>
                          <td>{row.agent_name || '—'}</td>
                          <td className="zv-cargo-table__num">{row.shipped_quantity}</td>
                          <td className="zv-cargo-table__num">{formatUsdMasked(row.amount_usd, canViewMoney)}</td>
                          <td className="zv-cargo-table__num">{formatCnyMasked(row.amount_cny, canViewMoney)}</td>
                          <td className="zv-cargo-table__num">
                            {canViewMoney
                              ? `${formatUsdMasked(row.unit_cost, true)} / ${formatCnyMasked(row.unit_cost_cny, true)}`
                              : MONEY_MASK}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </div>

          <div className="tr-files">{fileSections.map((section) => renderFileSection(section))}</div>
        </>
      )}

      <Modal
        open={Boolean(previewFile)}
        title={previewFile?.path?.split('/').pop() || 'Fayl'}
        onClose={() => setPreviewFile(null)}
      >
        {previewFile?.kind === 'image' ? (
          <img
            src={previewFile.url}
            alt={previewFile.path}
            className="zayavka-preview-modal__image"
          />
        ) : (
          <div className="zayavka-preview-modal__download">
            <p>{previewFile?.path?.split('/').pop()}</p>
            <a href={previewFile?.url} download className="primary-button">
              Yuklab olish
            </a>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Faylni o'chirish"
        description={
          deleteTarget ? `"${deleteTarget.name}" faylini o'chirishni tasdiqlaysizmi?` : ''
        }
        confirmLabel="O'chirish"
        danger
        loading={Boolean(deletingPath)}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => {
          if (!deletingPath) setDeleteTarget(null)
        }}
      />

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
                  min="0"
                  step="0.01"
                  value={extraAmountUsd}
                  disabled={savingExtra}
                  onChange={(event) => setExtraAmountUsd(event.target.value)}
                  placeholder="USD"
                />
              </label>
              <label className="resolve-dialog__field">
                <span>Summa (¥)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={extraAmountCny}
                  disabled={savingExtra}
                  onChange={(event) => setExtraAmountCny(event.target.value)}
                  placeholder="CNY"
                />
                <span className="zayavka-form__hint zayavka-form__hint--fixed">
                  USD va ¥ birga mumkin — convert yo&apos;q. Tan narx va qoldiq qayta hisoblanadi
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

export default TrackingDetailPage
