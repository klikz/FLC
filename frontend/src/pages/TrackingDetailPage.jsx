import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import UploadedFilesCard from '../components/UploadedFilesCard'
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
import { ARRIVAL_TONE, getArrivalStatus } from '../utils/trackingArrival'
import { formatCnyMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'
import {
  agentRemainingCny,
  agentRemainingUsd,
  formatPayableClients,
  warehouseRemainingCny,
  warehouseRemainingUsd,
} from '../utils/moliya'
import { formatExceptionCodes, getKirimAcceptanceStatusLabel } from '../utils/warehouseExceptions'
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  Card,
  Dialog,
  EmptyState,
  Field,
  Fields,
  Page,
  PageHeader,
  Plate,
  Progress,
  Skeleton,
  Stat,
  Stats,
} from '../ui'

// Tracking fayllari bitta "Hujjatlar" bo'limida (istalgan format).
const FILE_SECTIONS = [{ key: 'car_photos', label: 'Hujjatlar', icon: '📎', accept: '', empty: 'Hujjatlar hali yuklanmagan' }]

const STATUS_TONE = { Yakunlangan: 'success', 'Qabul kutilmoqda': undefined }

function TrackingDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)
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
      setLoadState(null)
      setExtraDialogOpen(false)
      setPayable(null)
      setLoading(true)
      try {
        const response = await fetchTracking(id)
        if (active) setData(response)
        try {
          const pay = await fetchCashPayableDetail({ kind: 'tracking', id })
          if (active) setPayable(pay)
        } catch {
          if (active) setPayable(null)
        }
      } catch (error) {
        if (active) setLoadState(getRequestErrorState(error))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  const tracking = data?.tracking
  const cargoItems = useMemo(() => data?.cargo_items || [], [data?.cargo_items])
  const unitCosts = data?.unit_costs || []
  const extraCostEntries = data?.extra_cost_entries || []
  const files = data?.files || {}
  const uploadPaths = useMemo(
    () => [...(data?.files?.car_photos || []), ...(data?.files?.tender_docs || []), ...['photo', 'ci_pl', 'export_declaration', 'cmp', 'customs_additional'].flatMap((key) => data?.files?.[key] || []), ...(data?.files?.extra_docs || [])],
    [data?.files],
  )
  const signedUrls = useSignedUploadUrls(uploadPaths)

  const totalCostUsd =
    Number(tracking?.amount_usd || 0) + Number(tracking?.agent_amount_usd || 0) + Number(tracking?.extra_costs_usd || 0)
  const totalCostCny =
    Number(tracking?.amount_cny || 0) + Number(tracking?.agent_amount_cny || 0) + Number(tracking?.extra_costs_cny || 0)
  const canViewMoney = data?.can_view_money !== false
  // Ombor to'lovi tracking'dan olib tashlangan — faqat eski yozuvlarda bo'lsa ko'rsatiladi.
  const hasWarehouseCost = Number(tracking?.amount_usd || 0) > 0.004 || Number(tracking?.amount_cny || 0) > 0.004
  const extraCostsLocked = Boolean(tracking?.extra_costs_locked)
  const extraUsd = Number(extraAmountUsd) || 0
  const extraCny = Number(extraAmountCny) || 0
  const extraFormValid = (extraUsd > 0.004 || extraCny > 0.004) && String(extraComment || '').trim().length > 0

  const money = (usd, cny) => (canViewMoney ? formatMoneyWithCny(usd, cny) : MONEY_MASK)

  const qty = useMemo(
    () =>
      cargoItems.reduce(
        (acc, item) => {
          acc.planned += Number(item.planned_quantity ?? item.quantity) || 0
          acc.shipped += Number(item.shipped_quantity ?? item.quantity) || 0
          acc.received += (Number(item.accepted_quantity) || 0) + (Number(item.rejected_quantity) || 0)
          acc.accepted += Number(item.accepted_quantity) || 0
          return acc
        },
        { planned: 0, shipped: 0, received: 0, accepted: 0 },
      ),
    [cargoItems],
  )
  const receivedPct = qty.shipped > 0 ? Math.min((qty.received / qty.shipped) * 100, 100) : 0

  const resetExtra = () => {
    setExtraAmountUsd('')
    setExtraAmountCny('')
    setExtraComment('')
  }

  const closeExtraDialog = () => {
    if (savingExtra) return
    setExtraDialogOpen(false)
    resetExtra()
  }

  const openExtraDialog = () => {
    if (!canViewMoney || extraCostsLocked) return
    resetExtra()
    setExtraDialogOpen(true)
  }

  const handleUpload = async (fileType, selected) => {
    setUploadingType(fileType)
    try {
      const response = await uploadTrackingFiles(id, fileType, selected)
      setData((current) => ({ ...current, files: response.files || current?.files || {} }))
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
      setData((current) => ({ ...current, files: response.files || current?.files || {} }))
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
      resetExtra()
    } catch {
      // toast
    } finally {
      setSavingExtra(false)
    }
  }

  const arrival = tracking ? getArrivalStatus(tracking.loading_date, tracking.expected_arrival_date) : null
  const back = { to: '/tracking/royhat', label: "Tracking ro'yxati" }

  if (loading) {
    return (
      <Page>
        <PageHeader title="Tracking" back={back} />
        <Skeleton rows={5} />
      </Page>
    )
  }

  if (!tracking) {
    return (
      <Page>
        <PageHeader title="Tracking" back={back} />
        {loadState === 'error' ? (
          <Banner tone="danger" role="alert">
            Tracking ma&apos;lumotlarini yuklab bo&apos;lmadi
          </Banner>
        ) : (
          <EmptyState>Tracking topilmadi</EmptyState>
        )}
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        back={back}
        title={
          <>
            <Plate large>{tracking.car_number || '—'}</Plate> <span className="ui-muted">#{tracking.id}</span>
          </>
        }
        badges={
          <>
            <Badge tone={ARRIVAL_TONE[arrival.tone]}>{arrival.label}</Badge>
            {tracking.zayavka_id > 0 && (
              <Link to={`/zayavka/${tracking.zayavka_id}`} className="ui-chip">
                Zayavka #{tracking.zayavka_id} {tracking.zayavka_name || ''}
              </Link>
            )}
          </>
        }
        subtitle={`Yaratilgan: ${formatDateTime(tracking.created_at)}`}
        actions={
          <>
            {data?.can_edit && !data?.edit_locked && (
              <ButtonLink to={`/tracking/${id}/tahrir`} variant="secondary">
                ✏️ Tahrirlash
              </ButtonLink>
            )}
            <ButtonLink to={`/moliya/chiqim/tracking/${id}`} variant="secondary">
              💵 To&apos;lov detali
            </ButtonLink>
            <Button
              variant="primary"
              onClick={openExtraDialog}
              disabled={!canViewMoney || extraCostsLocked}
              title={extraCostsLocked ? "Tracking uchun to'lov qilingan" : undefined}
            >
              ＋ Qo&apos;shimcha xarajat
            </Button>
          </>
        }
      />

      {tracking.has_open_exception && (
        <Banner tone="danger" role="status">
          <strong>Muammo:</strong> {tracking.open_exception_count || 1} ta yopilmagan kirim muammosi bor —{' '}
          <Link to="/ombor/muammolar">muammolar sahifasi</Link>.
        </Banner>
      )}
      {!tracking.has_open_exception && tracking.resolved_exception_count > 0 && (
        <Banner tone="info" role="status">
          Bu trackingda {tracking.resolved_exception_count} ta yopilgan kirim muammosi bor.
        </Banner>
      )}

      <Card>
        <div className="ui-journey">
          <div className="ui-journey__point">
            <small>Ortildi</small>
            <strong>{tracking.loading_date || '—'}</strong>
            <span>{tracking.agent_name || 'Agent —'}</span>
          </div>
          <div className="ui-journey__line" aria-hidden="true">
            <span
              className="ui-journey__fill"
              style={{ width: `${arrival.progress ?? 0}%`, '--tone': `var(--c-${toneVar(arrival.tone)})` }}
            />
            <span className="ui-journey__truck" style={{ left: `${arrival.progress ?? 0}%` }}>
              🚚
            </span>
          </div>
          <div className="ui-journey__point ui-journey__point--end">
            <small>Yetib borishi</small>
            <strong>{tracking.expected_arrival_date || '—'}</strong>
            <span>{tracking.warehouse_name || 'Ombor —'}</span>
          </div>
        </div>
        <Stats>
          <Stat label="Yuk pozitsiyalari" value={cargoItems.length} />
          <Stat
            label="Ortilgan"
            value={qty.shipped}
            unit={qty.planned !== qty.shipped ? `/ ${qty.planned} reja` : undefined}
          />
          <Stat label="Qabul qilingan" value={qty.accepted} unit={`· ${Math.round(receivedPct)}%`}>
            <Progress value={receivedPct} tone={receivedPct >= 100 ? 'success' : 'warn'} />
          </Stat>
          <Stat label="Jami xarajat" value={<span className="ui-text-sm">{money(totalCostUsd, totalCostCny)}</span>} />
        </Stats>
      </Card>

      <Card title="Ortilgan yuklar" icon="📦" count={cargoItems.length}>
        {cargoItems.length === 0 ? (
          <EmptyState>Yuklar yo&apos;q</EmptyState>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Yuk</th>
                  <th>Qabul qiluvchi</th>
                  <th>Qabul jarayoni</th>
                  <th className="ui-num">Ulush</th>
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
                  const status = getKirimAcceptanceStatusLabel(item)
                  return (
                    <tr key={item.id} className={item.has_open_exception ? 'is-issue' : undefined}>
                      <td>
                        <div className="ui-cell">
                          <strong>{item.name}</strong>
                          {item.model && <small>{item.model}</small>}
                        </div>
                      </td>
                      <td>{item.receiver_name || <span className="ui-muted">—</span>}</td>
                      <td className="ui-col-trip">
                        <div className="ui-stack ui-stack--tight">
                          <Progress value={pct} tone={pct >= 100 ? 'success' : 'warn'} />
                          <span className="ui-muted ui-text-sm">
                            {accepted} / {shipped}
                            {rejected > 0 && <span className="ui-field__error"> · rad {rejected}</span>}
                            {planned !== shipped && ` · reja ${planned}`}
                          </span>
                        </div>
                      </td>
                      <td className="ui-num">{money(item.amount_usd, item.amount_cny)}</td>
                      <td>
                        <div className="ui-row">
                          <Badge tone={STATUS_TONE[status] ?? 'warn'}>{status}</Badge>
                          {item.has_open_exception ? (
                            <Badge tone="danger">{formatExceptionCodes(item.open_exception_codes) || 'Muammo'}</Badge>
                          ) : item.resolved_exception_count > 0 ? (
                            <Badge tone="info">Yopilgan muammo</Badge>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="ui-cols-2">
        <Card
          title="Xarajatlar"
          icon="💵"
          actions={extraCostsLocked && <Badge plain>🔒 To&apos;lov qilingan</Badge>}
        >
          <div className={hasWarehouseCost ? 'ui-load ui-load--4' : 'ui-load'}>
            {hasWarehouseCost && (
              <div className="ui-load__item">
                <span>Ombor</span>
                <strong>{money(tracking.amount_usd, tracking.amount_cny)}</strong>
              </div>
            )}
            <div className="ui-load__item">
              <span>Agent</span>
              <strong>{money(tracking.agent_amount_usd, tracking.agent_amount_cny)}</strong>
            </div>
            <div className="ui-load__item">
              <span>Qo&apos;shimcha</span>
              <strong>{money(tracking.extra_costs_usd, tracking.extra_costs_cny)}</strong>
            </div>
            <div className="ui-load__item is-ok">
              <span>Jami</span>
              <strong>{money(totalCostUsd, totalCostCny)}</strong>
            </div>
          </div>
          {extraCostEntries.length > 0 && (
            <div className="ui-table-wrap">
              <table className="ui-table">
                <thead>
                  <tr>
                    <th>Sana</th>
                    <th className="ui-num">$</th>
                    <th className="ui-num">¥</th>
                    <th>Sabab</th>
                    <th>Kim</th>
                  </tr>
                </thead>
                <tbody>
                  {extraCostEntries.map((row) => (
                    <tr key={row.id}>
                      <td className="ui-muted">{formatDateTime(row.created_at)}</td>
                      <td className="ui-num">{formatUsdMasked(row.amount_usd, canViewMoney)}</td>
                      <td className="ui-num">{formatCnyMasked(row.amount_cny, canViewMoney)}</td>
                      <td>{row.comment || '—'}</td>
                      <td>{row.created_by_username || (row.created_by ? `#${row.created_by}` : '—')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="To'lov holati" icon="🧾">
          {payable?.item ? (
            <>
              <div className={hasWarehouseCost ? 'ui-load ui-load--4' : 'ui-load'}>
                <div className="ui-load__item">
                  <span>Agent qoldiq</span>
                  <strong>
                    {canViewMoney
                      ? formatMoneyWithCny(agentRemainingUsd(payable.item), agentRemainingCny(payable.item))
                      : MONEY_MASK}
                  </strong>
                </div>
                {hasWarehouseCost && (
                  <div className="ui-load__item">
                    <span>Ombor qoldiq</span>
                    <strong>
                      {canViewMoney
                        ? formatMoneyWithCny(warehouseRemainingUsd(payable.item), warehouseRemainingCny(payable.item))
                        : MONEY_MASK}
                    </strong>
                  </div>
                )}
              </div>
              {payable.item.clients?.length ? (
                <p className="ui-muted ui-text-sm">
                  Mijozlar: {formatPayableClients(payable.item.clients, canViewMoney ? undefined : () => MONEY_MASK)}
                </p>
              ) : null}
            </>
          ) : (
            <EmptyState>To&apos;lov ma&apos;lumoti yo&apos;q</EmptyState>
          )}
          {unitCosts.length > 0 && (
            <details className="ui-stack">
              <summary className="ui-link">Mahsulot bo&apos;yicha tan narx ({unitCosts.length})</summary>
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Mahsulot</th>
                      <th>Agent</th>
                      <th className="ui-num">Miqdor</th>
                      <th className="ui-num">Summa</th>
                      <th className="ui-num">Donasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unitCosts.map((row) => (
                      <tr key={row.id}>
                        <td>{row.cargo_name || `#${row.cargo_item_id}`}</td>
                        <td>{row.agent_name || '—'}</td>
                        <td className="ui-num">{row.shipped_quantity}</td>
                        <td className="ui-num">{money(row.amount_usd, row.amount_cny)}</td>
                        <td className="ui-num">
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
        </Card>
      </div>

      <div className="ui-cols-2">
        {FILE_SECTIONS.map((section) => (
          <UploadedFilesCard
            key={section.key}
            title={section.label}
            icon={section.icon}
            accept={section.accept}
            paths={files[section.key] || []}
            signedUrls={signedUrls}
            uploading={uploadingType === section.key}
            deletingPath={deletingPath}
            emptyText={section.empty}
            onUpload={(selected) => void handleUpload(section.key, selected)}
            onDelete={(path) => setDeleteTarget({ path, name: path.split('/').pop() })}
          />
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Faylni o'chirish"
        description={deleteTarget ? `"${deleteTarget.name}" faylini o'chirishni tasdiqlaysizmi?` : ''}
        confirmLabel="O'chirish"
        danger
        loading={Boolean(deletingPath)}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => {
          if (!deletingPath) setDeleteTarget(null)
        }}
      />

      <Dialog
        open={extraDialogOpen}
        title="Qo'shimcha xarajat qo'shish"
        busy={savingExtra}
        onClose={closeExtraDialog}
        actions={
          <>
            <Button variant="ghost" onClick={closeExtraDialog} disabled={savingExtra}>
              Bekor qilish
            </Button>
            <Button variant="primary" onClick={() => void handleAddExtraCost()} disabled={!extraFormValid || savingExtra}>
              {savingExtra ? 'Saqlanmoqda...' : 'Tasdiqlash'}
            </Button>
          </>
        }
      >
        <Fields two>
          <Field label="Summa ($)">
            <input
              type="number"
              min="0"
              step="0.01"
              className="ui-input ui-input--num"
              value={extraAmountUsd}
              disabled={savingExtra}
              onChange={(event) => setExtraAmountUsd(event.target.value)}
              placeholder="USD"
            />
          </Field>
          <Field label="Summa (¥)">
            <input
              type="number"
              min="0"
              step="0.01"
              className="ui-input ui-input--num"
              value={extraAmountCny}
              disabled={savingExtra}
              onChange={(event) => setExtraAmountCny(event.target.value)}
              placeholder="CNY"
            />
          </Field>
          <Field label="Sabab" required wide hint="USD va ¥ birga mumkin. Tan narx va qoldiq qayta hisoblanadi.">
            <textarea
              rows={3}
              className="ui-textarea"
              value={extraComment}
              disabled={savingExtra}
              onChange={(event) => setExtraComment(event.target.value)}
              placeholder="Qo'shimcha xarajat sababi..."
            />
          </Field>
        </Fields>
      </Dialog>
    </Page>
  )
}

function toneVar(tone) {
  return { late: 'accent', today: 'success', soon: 'warn' }[tone] || 'info'
}

export default TrackingDetailPage
