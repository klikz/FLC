import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import KirimAcceptDialog from '../components/KirimAcceptDialog'
import { Badge, Button, Card, DescList, Dialog, EmptyState, InfoGrid, Page, PageHeader, Skeleton, StatusPill } from '../ui'
import { acceptWarehouseKirim, fetchChinaTruckSettings, fetchWarehouseZayavkaKirim } from '../services/api'
import {
  applyKirimField,
  buildKirimAcceptPayload,
  isKirimCommentRequired,
  validateKirimAcceptPayload,
} from '../utils/kirimAccept'

function KirimZayavkaDetailPage() {
  const { warehouseId, zayavkaId } = useParams()
  const navigate = useNavigate()
  const { canViewWarehouseCosts } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [acceptingId, setAcceptingId] = useState(null)
  const [showVolumeDialog, setShowVolumeDialog] = useState(false)
  const [acceptDialog, setAcceptDialog] = useState(null)
  const [acceptValidationError, setAcceptValidationError] = useState('')
  const [usdCnyRate, setUsdCnyRate] = useState(7.2)
  const loadRequestIdRef = useRef(0)
  const contextKeyRef = useRef('')
  const mountedRef = useRef(true)
  contextKeyRef.current = `${warehouseId}:${zayavkaId}`

  useEffect(() => {
    mountedRef.current = true
    fetchChinaTruckSettings()
      .then((settings) => {
        if (mountedRef.current && Number(settings?.usd_cny_rate) > 0) {
          setUsdCnyRate(Number(settings.usd_cny_rate))
        }
      })
      .catch(() => {})
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async () => {
    const requestId = ++loadRequestIdRef.current
    setData(null)
    setLoading(true)
    try {
      const response = await fetchWarehouseZayavkaKirim(warehouseId, zayavkaId)
      if (requestId === loadRequestIdRef.current) setData(response)
      return requestId === loadRequestIdRef.current ? response : null
    } catch {
      if (requestId === loadRequestIdRef.current) setData(null)
      return null
    } finally {
      if (requestId === loadRequestIdRef.current) setLoading(false)
    }
  }, [warehouseId, zayavkaId])

  useEffect(() => {
    load()
    return () => {
      loadRequestIdRef.current += 1
    }
  }, [load])

  const warehouse = data?.warehouse
  const zayavka = data?.zayavka
  const cargoItems = data?.cargo_items || []

  const openAcceptDialog = (item) => {
    const remaining = item.remaining_quantity ?? item.shipped_quantity ?? item.quantity
    setAcceptDialog({
      item,
      received_quantity: remaining,
      accepted_quantity: remaining,
      rejected_quantity: 0,
      amount_usd: '',
      usd_cny_rate: usdCnyRate,
      exception_code: 'damaged',
      comment: '',
    })
    setAcceptValidationError('')
  }

  const updateAcceptField = (field, value) => setAcceptDialog((current) => applyKirimField(current, field, value))

  const commentRequired = Boolean(
    acceptDialog && isKirimCommentRequired(acceptDialog.received_quantity, acceptDialog.item.remaining_quantity),
  )

  const handleAccept = async () => {
    if (!acceptDialog) {
      return
    }
    const { item } = acceptDialog
    const payload = buildKirimAcceptPayload(acceptDialog)
    if (!canViewWarehouseCosts) {
      payload.amount_usd = 0
    }
    let validationError = canViewWarehouseCosts ? validateKirimAcceptPayload(payload) : ''
    if (!validationError && commentRequired && !payload.comment.trim()) {
      validationError = 'Kelgan son kutilgandan farq qiladi — izoh yozing'
    }
    if (validationError) {
      setAcceptValidationError(validationError)
      return
    }
    setAcceptValidationError('')
    const contextKey = contextKeyRef.current
    setAcceptingId(item.id)
    try {
      await acceptWarehouseKirim(warehouseId, {
        cargo_item_id: item.id,
        ...payload,
      })
      if (!mountedRef.current || contextKey !== contextKeyRef.current) return
      setAcceptDialog(null)
      const response = await load()
      if (!response || !mountedRef.current || contextKey !== contextKeyRef.current) return
      const hasPending = (response.cargo_items || []).some((row) => !row.is_complete)
      if (!hasPending) {
        navigate(`/ombor/kirim-yaratish?warehouse_id=${warehouseId}`)
      }
    } catch {
      // toast interceptor shows backend error
    } finally {
      if (mountedRef.current && contextKey === contextKeyRef.current) setAcceptingId(null)
    }
  }

  const back = { to: `/ombor/kirim-yaratish?warehouse_id=${warehouseId}`, label: 'Kirim' }
  const pending = cargoItems.filter((item) => !item.is_complete).length

  return (
    <Page>
      <PageHeader
        back={back}
        title={zayavka ? `${zayavka.general_name || 'Zayavka'} · kirim` : 'Kirim — zayavka'}
        badges={
          zayavka && (
            <>
              <StatusPill color={zayavka.status_color}>{zayavka.status_name || zayavka.status || '—'}</StatusPill>
              <span className="ui-chip">#{zayavka.id}</span>
            </>
          )
        }
        subtitle={warehouse ? `${warehouse.name} · balansda ${warehouse.balance_item_count || 0} ta yuk` : undefined}
      />

      {loading && <Skeleton rows={4} />}
      {!loading && !zayavka && <EmptyState>Zayavka topilmadi</EmptyState>}

      {!loading && zayavka && (
        <>
          <InfoGrid
            items={[
              { label: 'Turi', value: zayavka.type },
              { label: "Yuk jo'natuvchi", value: zayavka.supplier_name || '—' },
              { label: 'Buyurtmachi mijoz', value: zayavka.receiver_name || '—' },
              { label: 'Region', value: zayavka.region_name || '—' },
              {
                label: 'Soni · og‘irlik',
                value: `${zayavka.quantity} · ${zayavka.weight} kg`,
              },
              {
                label: 'Hajm (m³)',
                value: (
                  <button type="button" className="ui-link ui-btn--reset" onClick={() => setShowVolumeDialog(true)}>
                    {zayavka.volume_m3?.toFixed?.(4) ?? zayavka.volume_m3}
                  </button>
                ),
              },
              {
                label: 'Ortish',
                value: `${zayavka.loading_started_at || '—'} → ${zayavka.loading_completed_at || '—'}`,
              },
            ]}
          />

          <Card title="Kirim qilinadigan yuklar" icon="📥" count={pending}>
            {cargoItems.length === 0 && <EmptyState>Yuk ma&apos;lumotlari yo&apos;q</EmptyState>}
            {cargoItems.length > 0 && (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Yuk</th>
                      <th className="ui-num">Reja</th>
                      <th className="ui-num">Ortilgan</th>
                      <th className="ui-num">Qabul</th>
                      <th className="ui-num">Rad</th>
                      <th className="ui-num">Qolgan</th>
                      <th>Tracking</th>
                      <th className="ui-col-actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {cargoItems.map((item) => (
                      <tr key={item.id} className={item.is_complete ? 'is-ok' : undefined}>
                        <td>
                          <div className="ui-cell">
                            <strong>{item.name}</strong>
                            <small>{item.measurement_unit || ''}</small>
                          </div>
                        </td>
                        <td className="ui-num">{item.planned_quantity ?? item.quantity}</td>
                        <td className="ui-num">{item.shipped_quantity ?? '—'}</td>
                        <td className="ui-num">{item.accepted_quantity ?? 0}</td>
                        <td className="ui-num">{item.rejected_quantity ?? 0}</td>
                        <td className="ui-num">
                          <strong>{item.remaining_quantity ?? '—'}</strong>
                        </td>
                        <td>
                          <Link to={`/tracking/${item.tracking_id}`} className="ui-link">
                            #{item.tracking_id}
                          </Link>
                        </td>
                        <td className="ui-col-actions">
                          {item.is_complete ? (
                            <Badge tone="success">Yakunlangan</Badge>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={acceptingId === item.id}
                              onClick={() => openAcceptDialog(item)}
                            >
                              Qabul qilish
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <KirimAcceptDialog
        open={Boolean(acceptDialog)}
        subtitle={acceptDialog && `${acceptDialog.item.name}${acceptDialog.item.model ? ` · ${acceptDialog.item.model}` : ''}`}
        chips={
          acceptDialog
            ? [
                `Tracking #${acceptDialog.item.tracking_id}`,
                acceptDialog.item.car_number,
                acceptDialog.item.batch && `Izoh: ${acceptDialog.item.batch}`,
                acceptDialog.item.measurement_unit,
              ]
            : []
        }
        stats={
          acceptDialog
            ? [
                { label: 'Reja', value: acceptDialog.item.planned_quantity ?? acceptDialog.item.quantity },
                { label: 'Ortilgan', value: acceptDialog.item.shipped_quantity ?? '—' },
                { label: 'Avval qabul', value: acceptDialog.item.accepted_quantity ?? 0 },
                { label: 'Qolgan', value: acceptDialog.item.remaining_quantity },
              ]
            : []
        }
        commentRequired={commentRequired}
        state={acceptDialog}
        onChange={updateAcceptField}
        onCancel={() => setAcceptDialog(null)}
        onConfirm={handleAccept}
        busy={acceptingId !== null}
        error={acceptValidationError}
        canViewMoney={canViewWarehouseCosts}
        usdCnyRate={usdCnyRate}
      />

      <Dialog open={showVolumeDialog && Boolean(zayavka)} title="To'liq hajm ma'lumotlari" onClose={() => setShowVolumeDialog(false)}>
        <DescList
          items={[
            { label: 'Uzunlik', value: zayavka?.volume_length },
            { label: 'Kenglik', value: zayavka?.volume_width },
            { label: 'Balandlik', value: zayavka?.volume_height },
            { label: 'Natija (m³)', value: zayavka?.volume_m3?.toFixed?.(4) ?? zayavka?.volume_m3 },
          ]}
        />
      </Dialog>
    </Page>
  )
}

export default KirimZayavkaDetailPage
