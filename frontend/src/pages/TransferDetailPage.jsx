import { useEffect, useMemo, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import UploadedFilesCard from '../components/UploadedFilesCard'
import useSignedUploadUrls from '../hooks/useSignedUploadUrls'
import { addWarehouseTransferExtraCost, addWarehouseTransferFuraCost, fetchWarehouseTransfer } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { formatCnyMasked, formatCnyApproxMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'
import { transferStatusLabel } from '../utils/transferStatus'
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Fields,
  InfoGrid,
  Page,
  PageHeader,
  Plate,
  Skeleton,
} from '../ui'

function TransferDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const fromTransit = location.pathname.startsWith('/ombor/xitoy-tranzit')
  const back = fromTransit
    ? { to: '/ombor/xitoy-tranzit', label: 'Xitoy-tranzit' }
    : { to: '/ombor/ichki/kirim', label: 'Ichki kirim' }
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [extraDialogOpen, setExtraDialogOpen] = useState(false)
  const [extraMode, setExtraMode] = useState('declarant')
  const [extraAmount, setExtraAmount] = useState('')
  const [extraAmountCny, setExtraAmountCny] = useState('')
  const [extraComment, setExtraComment] = useState('')
  const [savingExtra, setSavingExtra] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setData(null)
      setExtraDialogOpen(false)
      setExtraAmount('')
    setExtraAmountCny('')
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
  const transportDocs = useMemo(() => data?.files?.transport_docs || [], [data?.files])
  const driverDocs = useMemo(() => data?.files?.driver_docs || [], [data?.files])
  const uploadPaths = useMemo(() => [...transportDocs, ...driverDocs], [transportDocs, driverDocs])
  const signedUrls = useSignedUploadUrls(uploadPaths)

  const totalCostUsd = Number(transfer?.amount_usd || 0) + Number(transfer?.extra_costs_usd || 0)
  const canViewMoney = data?.can_view_money !== false
  const extraCostsLocked = Boolean(transfer?.extra_costs_locked)
  const extraFormValid = (Number(extraAmount) > 0 || Number(extraAmountCny) > 0) && String(extraComment || '').trim().length > 0
  const rate = Number(transfer?.usd_cny_rate) || 0

  const usdWithCny = (amount) => (
    <>
      {formatUsdMasked(amount, canViewMoney)}
      {canViewMoney && rate > 0 ? (
        <small className="ui-muted"> {formatCnyApproxMasked(amount, rate, true)}</small>
      ) : !canViewMoney ? (
        <small className="ui-muted"> {MONEY_MASK}</small>
      ) : null}
    </>
  )

  const closeExtraDialog = () => {
    if (savingExtra) return
    setExtraDialogOpen(false)
    setExtraAmount('')
    setExtraAmountCny('')
    setExtraComment('')
  }

  const openExtraDialog = (mode = 'declarant') => {
    if (!canViewMoney || extraCostsLocked) return
    setExtraMode(mode)
    setExtraAmount('')
    setExtraAmountCny('')
    setExtraComment('')
    setExtraDialogOpen(true)
  }

  const handleAddExtraCost = async () => {
    if (!transfer || !extraFormValid) return
    setSavingExtra(true)
    try {
      const add = extraMode === 'fura' ? addWarehouseTransferFuraCost : addWarehouseTransferExtraCost
      const response = await add(id, extraAmount, extraComment, extraAmountCny)
      setData((current) => ({
        ...current,
        transfer: response.transfer || current?.transfer,
        unit_costs: response.unit_costs || current?.unit_costs,
        extra_cost_entries: response.extra_cost_entries || current?.extra_cost_entries,
      }))
      setExtraDialogOpen(false)
      setExtraAmount('')
    setExtraAmountCny('')
      setExtraComment('')
    } catch {
      // toast
    } finally {
      setSavingExtra(false)
    }
  }

  return (
    <Page>
      <PageHeader
        back={back}
        title={
          <>
            Transfer #{id} {transfer?.car_number && <Plate large>{transfer.car_number}</Plate>}
          </>
        }
        badges={transfer && <Badge tone={transfer.status === 'received' ? 'success' : 'info'}>{transferStatusLabel(transfer.status)}</Badge>}
        actions={
          transfer && (
            <>
            <Button variant="primary" onClick={() => openExtraDialog('fura')} disabled={!canViewMoney || extraCostsLocked}>
              ＋ Fura uchun qo&apos;shimcha to&apos;lov
            </Button>
            <Button
              variant="primary"
              onClick={() => openExtraDialog('declarant')}
              disabled={!canViewMoney || extraCostsLocked || !transfer.declarant_agent_id}
              title={
                extraCostsLocked
                  ? "Transfer uchun to'lov qilingan"
                  : !transfer.declarant_agent_id
                    ? "Transferda deklarant yo'q"
                    : undefined
              }
            >
              ＋ Deklarant qo&apos;shimcha to&apos;lovi
            </Button>
            </>
          )
        }
      />

      {loading && <Skeleton rows={4} />}
      {!loading && !transfer && <EmptyState>Transfer topilmadi</EmptyState>}
      {!loading && transfer && (
        <>
          <InfoGrid
            items={[
              {
                label: "Yo'nalish",
                value: (
                  <>
                    {transfer.from_warehouse_name} <span className="ui-arrow">→</span> {transfer.to_warehouse_name}
                  </>
                ),
              },
                            ...(transfer.declarant_agent_name
                ? [{ label: 'Tamojenniy deklarant', value: <>{transfer.declarant_agent_name} — {usdWithCny(transfer.declarant_amount_usd)}</> }]
                : []),
              { label: 'Ortilish', value: transfer.loading_date },
              { label: 'Yetib borish', value: transfer.expected_arrival_date || '—' },
              { label: 'Summa', value: usdWithCny(transfer.amount_usd) },
              { label: "Qo'shimcha", value: usdWithCny(transfer.extra_costs_usd) },
              { label: 'Jami', value: usdWithCny(totalCostUsd) },
              { label: 'Kurs', value: canViewMoney ? transfer.usd_cny_rate || '—' : MONEY_MASK },
            ]}
          />
          {extraCostsLocked && <Badge plain>🔒 Transfer uchun to&apos;lov qilingan</Badge>}

          {(extraCostEntries.length > 0 || unitCosts.length > 0) && (
            <div className="ui-cols-2">
              <Card title="Qo'shimcha xarajatlar tarixi" icon="💵" count={extraCostEntries.length}>
                {extraCostEntries.length === 0 ? (
                  <EmptyState>Qo&apos;shimcha xarajat yo&apos;q</EmptyState>
                ) : (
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
              <Card title="Mahsulot bo'yicha tan narx" icon="🧾" count={unitCosts.length}>
                {unitCosts.length === 0 ? (
                  <EmptyState>Ma&apos;lumot yo&apos;q</EmptyState>
                ) : (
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
                            <td className="ui-num">
                              {formatUsdMasked(row.amount_usd, canViewMoney)} / {formatCnyMasked(row.amount_cny, canViewMoney)}
                            </td>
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
                )}
              </Card>
            </div>
          )}

          <div className="ui-cols-2">
            <UploadedFilesCard
              title="Hujjatlar to'plami"
              icon="📄"
              paths={transportDocs}
              signedUrls={signedUrls}
              emptyText="Hujjatlar yo'q"
            />
            <UploadedFilesCard
              title="Haydovchi hujjatlari"
              icon="🪪"
              paths={driverDocs}
              signedUrls={signedUrls}
              emptyText="Hujjatlar yo'q"
            />
          </div>
        </>
      )}

      <Dialog
        open={extraDialogOpen}
        title={extraMode === 'fura' ? "Fura uchun qo'shimcha to'lov" : "Deklarant qo'shimcha to'lovi"}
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
          <Field
            label="Summa ($)"
            hint={
              extraAmount !== '' && rate > 0
                ? formatCnyApproxMasked(extraAmount, rate, true)
                : extraMode === 'fura'
                  ? "Mijozlar balansidan yuk ulushi bo'yicha yechiladi, tannarxga qo'shiladi"
                  : 'Deklarant agent balansiga yoziladi'
            }
          >
            <input
              type="number"
              min="0.01"
              step="0.01"
              className="ui-input ui-input--num"
              value={extraAmount}
              disabled={savingExtra}
              onChange={(event) => setExtraAmount(event.target.value)}
              placeholder="0.00"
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
              placeholder="0.00"
            />
          </Field>
          <Field label="Sabab" required wide>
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

export default TransferDetailPage
